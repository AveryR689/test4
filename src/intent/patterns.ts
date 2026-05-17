import type { RuleId } from "../types/finding.js";

/** Matches explicit ignore directives in comments */
/** R1, L1, PY1, CPP1, etc. */
export const IGNORE_DIRECTIVE =
  /flow-sentinel:\s*ignore(?:\s+((?:R\d+|L1|PY\d+|CPP\d+)(?:\s*,\s*(?:R\d+|L1|PY\d+|CPP\d+))*))?/i;

/** Shared intent phrases (comment or commit message) */
const SHARED_INTENT = [
  /on\s+purpose/i,
  /intentional(?:ly)?/i,
  /deliberate(?:ly)?/i,
  /by\s+design/i,
  /known\s+issue/i,
  /accepted\s+risk/i,
];

const RULE_INTENT: Partial<Record<RuleId, RegExp[]>> = {
  R5: [
    ...SHARED_INTENT,
    /sequential(?:ly)?/i,
    /one\s+at\s+a\s+time/i,
    /sync\s+(?:read|write|io|file|ok)/i,
    /blocking\s+(?:is\s+)?(?:ok|fine|intentional)/i,
    /readfilesync\s+ok/i,
  ],
  R8: [
    ...SHARED_INTENT,
    /fire[- ]?and[- ]?forget/i,
    /do\s+not\s+await/i,
    /without\s+await(?:ing)?/i,
    /void\s+fetch/i,
    /parallel\s+(?:fetch|request)/i,
    /background\s+(?:fetch|request|sync)/i,
    /analytics?\s+beacon/i,
  ],
  R11: [
    ...SHARED_INTENT,
    /toctou\s+(?:ok|acceptable)/i,
    /race\s+(?:ok|acceptable|expected)/i,
    /best[- ]effort/i,
    /eventual\s+consistency/i,
  ],
  R9: [...SHARED_INTENT, /trusted\s+html/i, /saniti[sz]ed\s+html/i],
  R10: [...SHARED_INTENT, /trusted\s+config/i, /internal\s+merge/i],
  PY1: [
    ...SHARED_INTENT,
    /sequential(?:ly)?/i,
    /one\s+at\s+a\s+time/i,
    /asyncio\.to_thread/i,
    /aiohttp|httpx/i,
    /blocking\s+(?:ok|intentional)/i,
  ],
  PY2: [
    ...SHARED_INTENT,
    /server[- ]side\s+only/i,
    /derived\s+from\s+(?:auth|session|jwt)/i,
    /admin\s+only\s+via/i,
  ],
  CPP1: [
    ...SHARED_INTENT,
    /bounds[- ]checked/i,
    /known[- ]safe\s+length/i,
    /fixed[- ]size\s+input/i,
  ],
};

export function textMatchesRuleIntent(text: string, ruleId: RuleId): boolean {
  const patterns = RULE_INTENT[ruleId];
  if (!patterns) return SHARED_INTENT.some((p) => p.test(text));
  return patterns.some((p) => p.test(text));
}

export function parseIgnoreRulesFromComment(comment: string): RuleId[] | "all" {
  const m = IGNORE_DIRECTIVE.exec(comment);
  if (!m) return [];
  if (!m[1]?.trim()) return "all";
  return m[1].split(/\s*,\s*/).map((s) => s.trim().toUpperCase()) as RuleId[];
}
