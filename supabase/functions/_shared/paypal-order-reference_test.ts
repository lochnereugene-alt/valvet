import { normalizePayPalOrderReference } from "./paypal-order-reference.ts";

Deno.test("normalizes VALVET invoice references and accepts UUID custom ids", () => {
  const id = "b8b6b6a0-5f4c-4a8b-9c34-2f0a7d7a3a11";
  if (normalizePayPalOrderReference("VL-" + id) !== id) {
    throw new Error("VALVET invoice reference was not normalized");
  }
  if (normalizePayPalOrderReference(id) !== id) {
    throw new Error("UUID custom id was not accepted");
  }
});

Deno.test("rejects malformed PayPal order references", () => {
  for (const value of [null, undefined, "", "VL-not-a-uuid", "../profiles"]) {
    if (normalizePayPalOrderReference(value) !== null) {
      throw new Error("invalid PayPal order reference was accepted");
    }
  }
});
