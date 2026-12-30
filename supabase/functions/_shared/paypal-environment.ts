/**
 * VALVET currently supports Sandbox checkout only.
 * Return null for missing, misspelled, or live configuration so callers fail closed.
 */
export function paypalApiBaseUrl(environment: string | undefined): string | null {
  if (environment !== "sandbox") return null;
  return "https://api-m.sandbox.paypal.com";
}
