export function isUuid(value: unknown): value is string {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function extractResponseText(response: unknown): string {
  if (!response || typeof response !== "object") return "";
  const output = (response as { output?: unknown }).output;
  if (!Array.isArray(output)) return "";
  return output
    .filter((item) => item && typeof item === "object" &&
      (item as { type?: unknown }).type === "message" &&
      (item as { role?: unknown }).role === "assistant")
    .flatMap((item) => {
      const content = (item as { content?: unknown }).content;
      return Array.isArray(content) ? content : [];
    })
    .filter((item) => item && typeof item === "object" &&
      (item as { type?: unknown }).type === "output_text" &&
      typeof (item as { text?: unknown }).text === "string")
    .map((item) => (item as { text: string }).text)
    .join("\n")
    .trim();
}

export function moderationAllows(result: unknown): boolean {
  if (!result || typeof result !== "object") return false;
  const value = result as { type?: unknown; flagged?: unknown };
  return value.type !== "error" && value.flagged === false;
}

const knownCompanions = new Set([
  "Nova", "Mila", "Aria", "Skye", "Luca", "Noah", "Kai", "Ethan",
]);

export function isKnownCompanion(value: unknown): value is string {
  return typeof value === "string" && knownCompanions.has(value);
}
