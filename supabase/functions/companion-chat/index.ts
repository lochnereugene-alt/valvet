import {
  extractResponseText,
  isUuid,
  isKnownCompanion,
  moderationAllows,
} from "../_shared/companion-chat.ts";

const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
  "access-control-allow-methods": "POST, OPTIONS",
};
const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "content-type": "application/json" },
  });

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (request.method !== "POST") return json(405, { error: "method_not_allowed" });

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const openAiKey = Deno.env.get("OPENAI_API_KEY");
  const model = Deno.env.get("VALVET_OPENAI_MODEL") || "gpt-6.3-astra";
  const authorization = request.headers.get("authorization");
  if (!supabaseUrl || !anonKey || !serviceKey || !openAiKey) {
    return json(503, { error: "companion_ai_not_configured" });
  }
  if (!authorization?.startsWith("Bearer ")) {
    return json(401, { error: "sign_in_required" });
  }

  let body: { conversation_id?: unknown; message?: unknown };
  try {
    body = await request.json();
  } catch {
    return json(400, { error: "invalid_json" });
  }
  const conversationId = body.conversation_id;
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!isUuid(conversationId)) return json(400, { error: "invalid_conversation_id" });
  if (!message || message.length > 8000) {
    return json(400, { error: "message_must_be_between_1_and_8000_characters" });
  }

  try {
    const userResponse = await fetch(supabaseUrl + "/auth/v1/user", {
      headers: { apikey: anonKey, authorization },
    });
    if (!userResponse.ok) return json(401, { error: "sign_in_required" });
    const user = await userResponse.json();
    if (typeof user.id !== "string") return json(401, { error: "sign_in_required" });

    const serviceHeaders = {
      apikey: serviceKey,
      authorization: "Bearer " + serviceKey,
    };
    const conversationResponse = await fetch(
      supabaseUrl + "/rest/v1/conversations?id=eq." +
        encodeURIComponent(conversationId) + "&user_id=eq." +
        encodeURIComponent(user.id) + "&select=id,companion_key",
      { headers: serviceHeaders },
    );
    if (!conversationResponse.ok) return json(503, { error: "conversation_lookup_failed" });
    const conversations = await conversationResponse.json();
    const conversation = conversations[0];
    if (!conversation) return json(404, { error: "conversation_not_found" });
    const companionName = conversation.companion_key;
    if (!isKnownCompanion(companionName)) {
      return json(400, { error: "unknown_companion" });
    }

    const moderationResponse = await fetch("https://api.openai.com/v1/moderations", {
      method: "POST",
      headers: {
        authorization: "Bearer " + openAiKey,
        "content-type": "application/json",
      },
      body: JSON.stringify({ model: "omni-moderation-latest", input: message }),
    });
    if (!moderationResponse.ok) return json(503, { error: "input_moderation_unavailable" });
    const moderation = await moderationResponse.json();
    if (moderation.results?.[0]?.flagged !== false) {
      return json(422, { error: "message_needs_review" });
    }

    const historyResponse = await fetch(
      supabaseUrl + "/rest/v1/messages?conversation_id=eq." +
        encodeURIComponent(conversationId) + "&user_id=eq." +
        encodeURIComponent(user.id) + "&select=role,content&order=created_at.desc&limit=20",
      { headers: serviceHeaders },
    );
    if (!historyResponse.ok) return json(503, { error: "conversation_history_unavailable" });
    const history = await historyResponse.json();
    if (!Array.isArray(history)) return json(503, { error: "conversation_history_unavailable" });

    const insertUser = await fetch(supabaseUrl + "/rest/v1/messages", {
      method: "POST",
      headers: {
        apikey: anonKey,
        authorization,
        "content-type": "application/json",
        prefer: "return=minimal",
      },
      body: JSON.stringify({
        conversation_id: conversationId,
        user_id: user.id,
        role: "user",
        content: message,
      }),
    });
    if (!insertUser.ok) return json(403, { error: "message_save_failed" });

    const input = [
      ...history.reverse().map((item: { role: string; content: string }) => ({
        role: item.role,
        content: item.content,
      })),
      { role: "user", content: message },
    ];
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        authorization: "Bearer " + openAiKey,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model,
        store: false,
        max_output_tokens: 400,
        instructions:
          "You are " + companionName +
          ", a clearly fictional adult AI companion in VALVET. Be warm, conversational, and respectful. " +
          "Never claim to be a real human or professional. Keep interactions non-graphic and consensual. " +
          "Never sexualize minors or ambiguous-age characters, facilitate exploitation, coercion, abuse, " +
          "self-harm, violence, or illegal activity. Do not provide medical, legal, financial, or emergency advice. " +
          "If the user appears to be in immediate danger, encourage contacting local emergency services or a trusted person.",
        input,
        moderation: { model: "omni-moderation-latest" },
      }),
    });
    if (!response.ok) return json(502, { error: "ai_response_unavailable" });
    const generated = await response.json();
    if (!moderationAllows(generated.moderation?.input) ||
        !moderationAllows(generated.moderation?.output)) {
      return json(422, { error: "response_needs_review" });
    }
    const assistantText = extractResponseText(generated);
    if (!assistantText || assistantText.length > 12000) {
      return json(502, { error: "empty_ai_response" });
    }

    const insertAssistant = await fetch(supabaseUrl + "/rest/v1/messages", {
      method: "POST",
      headers: {
        ...serviceHeaders,
        "content-type": "application/json",
        prefer: "return=minimal",
      },
      body: JSON.stringify({
        conversation_id: conversationId,
        user_id: user.id,
        role: "assistant",
        content: assistantText,
      }),
    });
    if (!insertAssistant.ok) return json(503, { error: "assistant_message_save_failed" });

    await fetch(
      supabaseUrl + "/rest/v1/conversations?id=eq." +
        encodeURIComponent(conversationId) + "&user_id=eq." + encodeURIComponent(user.id),
      {
        method: "PATCH",
        headers: { ...serviceHeaders, "content-type": "application/json" },
        body: JSON.stringify({ updated_at: new Date().toISOString() }),
      },
    );
    return json(200, { reply: assistantText });
  } catch {
    return json(500, { error: "companion_chat_failed" });
  }
});
