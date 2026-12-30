const html = (status: number, title: string, message: string) =>
  new Response(
    "<!doctype html><html><head><meta name='viewport' content='width=device-width,initial-scale=1'><title>" +
      title +
      "</title></head><body style='font:16px system-ui;background:#171321;color:white;padding:40px;text-align:center'><h1>" +
      title +
      "</h1><p>" +
      message +
      "</p><p>You may return to VALVET and refresh your wallet.</p></body></html>",
    { status, headers: { "content-type": "text/html; charset=utf-8" } },
  );

Deno.serve(async (req: Request) => {
  if (req.method !== "GET") {
    return html(405, "Method not allowed", "Please return to VALVET.");
  }

  const url = Deno.env.get("SUPABASE_URL");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const clientId = Deno.env.get("PAYPAL_CLIENT_ID");
  const clientSecret = Deno.env.get("PAYPAL_CLIENT_SECRET");
  const amount = Deno.env.get("VALVET_100_COIN_AMOUNT");
  const currency = Deno.env.get("VALVET_100_COIN_CURRENCY");
  if (!url || !service || !clientId || !clientSecret || !amount || !currency) {
    return html(503, "Payment setup incomplete", "The payment service is not configured yet. No coins were added.");
  }
  if (amount !== "5.00" || currency !== "USD") {
    return html(503, "Payment setup mismatch", "The 100-coin test package is not configured for US$5.00 USD. No coins were added.");
  }

  const query = new URL(req.url).searchParams;
  const orderId = query.get("order_id");
  const paypalOrderId = query.get("token");
  if (query.get("cancelled") === "true") {
    return html(200, "Payment cancelled", "No coins were added.");
  }
  if (!orderId || !paypalOrderId) {
    return html(400, "Missing payment reference", "No coins were added.");
  }

  try {
    const headers = { apikey: service, authorization: "Bearer " + service };
    const orderResponse = await fetch(
      url + "/rest/v1/coin_orders?id=eq." + encodeURIComponent(orderId) +
        "&paypal_order_id=eq." + encodeURIComponent(paypalOrderId) +
        "&select=id,status,package_code,paypal_order_id",
      { headers },
    );
    if (!orderResponse.ok) {
      return html(500, "Could not verify order", "Please contact VALVET support.");
    }
    const rows = await orderResponse.json();
    const order = rows[0];
    if (!order || order.package_code !== "coins_100") {
      return html(404, "Order not found", "No coins were added.");
    }
    if (order.status === "paid") {
      return html(200, "Payment confirmed", "Your 100 coins have already been credited.");
    }

    const environment = Deno.env.get("PAYPAL_ENVIRONMENT");
    if (environment !== "sandbox") {
      return html(503, "Sandbox-only payment test", "Live payments are not enabled for VALVET.");
    }
    const base = "https://api-m.sandbox.paypal.com";
    const tokenResponse = await fetch(base + "/v1/oauth2/token", {
      method: "POST",
      headers: {
        authorization: "Basic " + btoa(clientId + ":" + clientSecret),
        "content-type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    });
    if (!tokenResponse.ok) {
      return html(502, "Payment verification failed", "Please contact VALVET support.");
    }
    const access = (await tokenResponse.json()).access_token;
    const captureResponse = await fetch(
      base + "/v2/checkout/orders/" + encodeURIComponent(paypalOrderId) + "/capture",
      {
        method: "POST",
        headers: { authorization: "Bearer " + access, "content-type": "application/json" },
      },
    );
    if (!captureResponse.ok) {
      return html(502, "Payment capture pending", "Please return to VALVET and contact support if your wallet does not update.");
    }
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
      return html(409, "Payment needs review", "The payment did not match the VALVET coin pack. No coins were released.");
    }

    const rpcResponse = await fetch(
      url + "/rest/v1/rpc/credit_valvet_paypal_coin_order",
      {
        method: "POST",
        headers: { ...headers, "content-type": "application/json" },
        body: JSON.stringify({
          p_order_id: order.id,
          p_paypal_capture_id: capture.id,
          p_paypal_event_id: "return-capture:" + capture.id,
        }),
      },
    );
    if (!rpcResponse.ok) {
      return html(409, "Payment received — credit pending", "Please contact VALVET support with order reference " + order.id + ".");
    }
    return html(200, "100 coins credited", "Your payment has been verified and 100 coins have been added to your VALVET wallet.");
  } catch {
    return html(500, "Payment verification pending", "Please return to VALVET and contact support if your wallet does not update.");
  }
});
