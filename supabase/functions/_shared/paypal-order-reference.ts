const orderUuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function extractOrderId(resource: Record<string, unknown>): string | null {
  const customId = resource.custom_id;
  const invoiceId = resource.invoice_id;
  const candidate = typeof customId === "string" && customId.trim()
    ? customId.trim()
    : typeof invoiceId === "string"
    ? invoiceId.trim()
    : "";
  // Checkout creates invoice_id as "VL-" + the UUID.
  const normalized = candidate.startsWith("VL-") ? candidate.slice(3) : candidate;
  return orderUuid.test(normalized) ? normalized : null;
}
