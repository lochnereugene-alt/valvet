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
  const environment = Deno.env.get("PAYPAL_ENVIRONMENT");
  if (environment !== "sandbox") return json(503, { error: "sandbox_only_until_production_approval" });
  const base = "https://api-m.sandbox.paypal.com";
  const auth = req.headers.get("authorization");

  if (!url || !service || !anon || !id || !secret || !amount || !currency || !auth) {
    return json(503, { error: "checkout_not_configured" });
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

    const orderResponse = await fetch(url + "/rest/v1/coin_orders", {
      method: "POST",
      headers: {
        apikey: service,
        authorization: "Bearer " + service,
        "content-type": "application/json",
        prefer: "return=representation",
      },
      body: JSON.stringify({
        user_id: user.id,
        package_code: "coins_100",
        status: "pending",
      }),
    });
    if (!orderResponse.ok) return json(500, { error: "could_not_create_order" });
    const [row] = await orderResponse.json();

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

    const returnUrl = url + "/functions/v1/paypal-coin-return?order_id=" +
      encodeURIComponent(row.id);
    const paypalResponse = await fetch(base + "/v2/checkout/orders", {
      method: "POST",
      headers: {
        authorization: "Bearer " + access,
        "content-type": "application/json",
        "paypal-request-id": "valvet-" + row.id,
      },
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [{
          reference_id: "valvet-coins-100",
          custom_id: row.id,
          invoice_id: "VL-" + row.id,
          description: "VALVET 100 coin pack",
          amount: { currency_code: currency, value: amount },
        }],
        application_context: {
          brand_name: "VALVET",
          user_action: "PAY_NOW",
          return_url: returnUrl,
          cancel_url: returnUrl + "&cancelled=true",
        },
      }),
    });
    if (!paypalResponse.ok) return json(502, { error: "paypal_order_creation_failed" });
    const paypal = await paypalResponse.json();
    const approvalUrl = paypal.links?.find((link: any) => link.rel === "approve")?.href;
    if (!approvalUrl || !paypal.id) {
      return json(502, { error: "paypal_approval_link_missing" });
    }

    const saveResponse = await fetch(
      url + "/rest/v1/coin_orders?id=eq." + row.id,
      {
        method: "PATCH",
        headers: {
          apikey: service,
          authorization: "Bearer " + service,
          "content-type": "application/json",
        },
        body: JSON.stringify({ paypal_order_id: paypal.id }),
      },
    );
    if (!saveResponse.ok) return json(500, { error: "could_not_save_paypal_order" });

    return json(200, { order_id: row.id, approval_url: approvalUrl, coins: 100 });
  } catch {
    return json(500, { error: "checkout_creation_failed" });
  }
});
