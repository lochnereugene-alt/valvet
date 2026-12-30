import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

async function paypalToken(base: string, clientId: string, clientSecret: string) {
  const response = await fetch(base + "/v1/oauth2/token", {
    method: "POST",
    headers: {
      authorization: "Basic " + btoa(clientId + ":" + clientSecret),
      "content-type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  if (!response.ok) throw new Error("paypal_auth_failed");
  return (await response.json()).access_token as string;
}

const orderUuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function extractOrderId(resource: Record<string, any>): string | null {
  const customId = resource.custom_id;
  const invoiceId = resource.invoice_id;
  const candidate = typeof customId === "string" && customId.trim()
    ? customId.trim()
    : typeof invoiceId === "string"
    ? invoiceId.trim()
    : "";
  // Checkout creates invoice_id as "VL-" + the UUID. Normalize this fallback
  // before validating; otherwise a valid invoice-only webhook is ignored.
  const normalized = candidate.startsWith("VL-") ? candidate.slice(3) : candidate;
  return orderUuid.test(normalized) ? normalized : null;
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" });

  const clientId = Deno.env.get("PAYPAL_CLIENT_ID");
  const clientSecret = Deno.env.get("PAYPAL_CLIENT_SECRET");
  const webhookId = Deno.env.get("PAYPAL_WEBHOOK_ID");
  const url = Deno.env.get("SUPABASE_URL");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const amount = Deno.env.get("VALVET_100_COIN_AMOUNT");
  const currency = Deno.env.get("VALVET_100_COIN_CURRENCY");
  const environment = Deno.env.get("PAYPAL_ENVIRONMENT");
  if (environment !== "sandbox") return json(503, { error: "sandbox_only_until_production_approval" });
  const base = "https://api-m.sandbox.paypal.com";

  if (!clientId || !clientSecret || !webhookId || !url || !service || !amount || !currency) {
    return json(503, { error: "webhook_not_configured" });
  }

  let event: any;
  try {
    event = await req.json();
  } catch {
    return json(400, { error: "invalid_json" });
  }

  const headers = req.headers;
  const verificationPayload = {
    auth_algo: headers.get("paypal-auth-algo"),
    cert_url: headers.get("paypal-cert-url"),
    transmission_id: headers.get("paypal-transmission-id"),
    transmission_sig: headers.get("paypal-transmission-sig"),
    transmission_time: headers.get("paypal-transmission-time"),
    webhook_id: webhookId,
    webhook_event: event,
  };
  if (Object.values(verificationPayload).some((value) => !value)) {
    return json(400, { error: "missing_signature_headers" });
  }

  try {
    const access = await paypalToken(base, clientId, clientSecret);
    const verifyResponse = await fetch(base + "/v1/notifications/verify-webhook-signature", {
      method: "POST",
      headers: { authorization: "Bearer " + access, "content-type": "application/json" },
      body: JSON.stringify(verificationPayload),
    });
    if (!verifyResponse.ok) return json(502, { error: "verification_unavailable" });
    const verification = await verifyResponse.json();
    if (verification.verification_status !== "SUCCESS") {
      return json(401, { error: "signature_not_verified" });
    }

    if (event.event_type !== "PAYMENT.CAPTURE.COMPLETED") {
      return json(200, { received: true, ignored: true });
    }

    const capture = event.resource ?? {};
    const orderId = extractOrderId(capture);
    const captureAmount = capture.amount ?? {};
    if (!orderId || typeof capture.id !== "string") {
      return json(202, { received: true, credited: false, reason: "missing_order_reference" });
    }
    if (
      capture.status !== "COMPLETED" ||
      String(captureAmount.value) !== amount ||
      String(captureAmount.currency_code) !== currency
    ) {
      return json(202, {
        received: true,
        credited: false,
        reason: "amount_currency_or_status_mismatch",
      });
    }

    const rpcResponse = await fetch(
      url + "/rest/v1/rpc/credit_valvet_paypal_coin_order",
      {
        method: "POST",
        headers: {
          apikey: service,
          authorization: "Bearer " + service,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          p_order_id: orderId,
          p_paypal_capture_id: capture.id,
          p_paypal_event_id: String(event.id ?? capture.id),
        }),
      },
    );
    if (!rpcResponse.ok) return json(409, { error: "coin_credit_rejected" });
    return json(200, { received: true, result: await rpcResponse.json() });
  } catch {
    return json(502, { error: "webhook_processing_failed" });
  }
});
