import { paypalApiBaseUrl } from "./paypal-environment.ts";

Deno.test("allows only the explicitly configured PayPal Sandbox", () => {
  if (paypalApiBaseUrl("sandbox") !== "https://api-m.sandbox.paypal.com") {
    throw new Error("Sandbox must resolve to the PayPal Sandbox API");
  }
});

Deno.test("rejects missing, live, and misspelled PayPal environments", () => {
  for (const environment of [undefined, "", "live", "production", "Sandbox", "sandobox"]) {
    if (paypalApiBaseUrl(environment) !== null) {
      throw new Error(`Expected environment ${String(environment)} to be rejected`);
    }
  }
});
