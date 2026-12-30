const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "content-type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" });

  const url = Deno.env.get("SUPABASE_URL");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  const id = Deno.env.get("PAYPAL_CLIENT_ID");
  const secret = Deno.env.get("PAYPAL_CLIENT_SECRET");
  const amount = Deno.env.get("VALVET_100_COIN_AMOUNT");
  const currency = Deno.env.get("VALVET_100_COIN_CURRENCY");
  const auth = req.headers.get("authorization");

  if (!url || !service || !anon || !id || !secret || !amount || !currency || !auth) {
    return json(503, { error: "capture_not_configured" });
  }
  if (amount !== "5.00" || currency !== "USD") {
    return json(503, { error: "coin_pack_configuration_mismatch" });
  }

  try {
    const userResponse = await fetch(url + "/auth/v1/user", {
      headers: { apikey: anon, authorization: auth },
    });
    if (!userResponse.ok) return json(401, { error: "sign_in_required" });
    const user = await userResponse.json();

    const body = await req.json();
    const orderId = body.order_id;
    if (typeof orderId !== "string") return json(400, { error: "order_id_required" });

    const orderResponse = await fetch(
      url + "/rest/v1/coin_orders?id=eq." + encodeURIComponent(orderId) +
        "&user_id=eq." + encodeURIComponent(user.id) +
        "&select=id,status,package_code,paypal_order_id",
      { headers: { apikey: service, authorization: "Bearer " + service } },
    );
    if (!orderResponse.ok) return json(500, { error: "order_lookup_failed" });
    const rows = await orderResponse.json();
    const order = rows[0];
    if (!order || order.package_code !== "coins_100" || !order.paypal_order_id) {
      return json(404, { error: "order_not_found" });
    }
    if (order.status === "paid") {
      return json(200, { credited: true, already_credited: true, coins: 100 });
    }

    const environment = Deno.env.get("PAYPAL_ENVIRONMENT");
    if (environment !== "sandbox") return json(503, { error: "sandbox_only_until_production_approval" });
    const base = "https://api-m.sandbox.paypal.com";
    const tokenResponse = await fetch(base + "/v1/oauth2/token", {
      method: "POST",
      headers: {
        authorization: "Basic " + btoa(id + ":" + secret),
        "content-type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    });
    if (!tokenResponse.ok) return json(502, { error: "paypal_auth_failed" });
    const access = (await tokenResponse.json()).access_token;

    const captureResponse = await fetch(
      base + "/v2/checkout/orders/" + encodeURIComponent(order.paypal_order_id) + "/capture",
      {
        method: "POST",
        headers: { authorization: "Bearer " + access, "content-type": "application/json" },
      },
    );
    if (!captureResponse.ok) return json(502, { error: "paypal_capture_failed" });
    const captured = await captureResponse.json();
    const purchaseUnit = captured.purchase_units?.[0];
    const capture = purchaseUnit?.payments?.captures?.[0];

    if (
      captured.status !== "COMPLETED" ||
      capture?.status !== "COMPLETED" ||
      purchaseUnit?.custom_id !== order.id ||
      String(capture.amount?.value) !== amount ||
      String(capture.amount?.currency_code) !== currency
    ) {
      return json(409, { error: "captured_payment_did_not_match_order" });
    }

    const rpcResponse = await fetch(url + "/rest/v1/rpc/credit_valvet_paypal_coin_order", {
      method: "POST",
      headers: {
        apikey: service,
        authorization: "Bearer " + service,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        p_order_id: order.id,
        p_paypal_capture_id: capture.id,
        p_paypal_event_id: "capture-api:" + capture.id,
      }),
    });
    if (!rpcResponse.ok) return json(409, { error: "coin_credit_rejected" });
    return json(200, { credited: true, coins: 100, result: await rpcResponse.json() });
  } catch {
    return json(500, { error: "capture_processing_failed" });
  }
});
