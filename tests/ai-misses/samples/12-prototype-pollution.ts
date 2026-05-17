/**
 * AI miss #12 — Prototype pollution via dynamic merge (R10).
 */
export function applyPluginConfig(
  target: Record<string, unknown>,
  patch: Record<string, unknown>,
): void {
  for (const key of Object.keys(patch)) {
    const val = patch[key];
    if (val && typeof val === "object" && !Array.isArray(val)) {
      (target as Record<string, unknown>)[key] = {
        ...(target[key] as object),
        ...(val as object),
      };
    } else {
      (target as Record<string, unknown>)[key] = val;
    }
  }
  // BUG: R10 — no __proto__/constructor guard on keys
}
