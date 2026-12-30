import { assertEquals } from "jsr:@std/assert@1";
import { extractOrderId } from "../_shared/paypal-order-reference.ts";

const orderId = "123e4567-e89b-42d3-a456-426614174000";

Deno.test("uses the bare custom_id when PayPal provides it", () => {
  assertEquals(extractOrderId({ custom_id: orderId, invoice_id: "VL-" + orderId }), orderId);
});

Deno.test("normalizes the VALVET invoice_id fallback", () => {
  assertEquals(extractOrderId({ invoice_id: "VL-" + orderId }), orderId);
});

Deno.test("rejects malformed or absent references", () => {
  assertEquals(extractOrderId({ invoice_id: "VL-not-a-uuid" }), null);
  assertEquals(extractOrderId({}), null);
});

Deno.test("does not silently replace an invalid custom_id with invoice_id", () => {
  assertEquals(extractOrderId({ custom_id: "invalid", invoice_id: "VL-" + orderId }), null);
});
