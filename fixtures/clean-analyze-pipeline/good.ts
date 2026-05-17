/**
 * Rule toggles from .flow-sentinel.json (correct control flow).
 */
export function enabledRuleIds(config: {
  rules?: { R1?: boolean; R2?: boolean };
}): string[] {
  const out: string[] = [];
  const rules = config.rules ?? {};

  if (rules.R1 !== false) {
    out.push("R1");
  }

  if (rules.R2 !== false) {
    out.push("R2");
  }

  return out;
}
