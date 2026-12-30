const orderUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function normalizePayPalOrderReference(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim().replace(/^VL-/i, "");
  return orderUuid.test(normalized) ? normalized : null;
}
