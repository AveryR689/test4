import type { RuleId } from "../types/finding.js";
import {
  parseIgnoreRulesFromComment,
  textMatchesRuleIntent,
} from "./patterns.js";

export function nearbyCommentText(
  source: string,
  line: number,
  window = 2,
): string {
  const lines = source.split("\n");
  const parts: string[] = [];
  const start = Math.max(0, line - 1 - window);
  const end = Math.min(lines.length, line - 1 + window);
  for (let i = start; i < end; i++) {
    parts.push(lines[i] ?? "");
  }
  return parts.join("\n");
}

export function extractCommentsFromText(text: string): string[] {
  const comments: string[] = [];
  const lineComments = text.match(/\/\/[^\n]*/g) ?? [];
  comments.push(...lineComments);
  const blockComments = text.match(/\/\*[\s\S]*?\*\//g) ?? [];
  comments.push(...blockComments);
  return comments;
}

export interface LineIntent {
  ignoreRules: RuleId[] | "all";
  declaredIntent: boolean;
  snippets: string[];
}

export function intentNearLine(source: string, line: number): LineIntent {
  const nearby = nearbyCommentText(source, line);
  const snippets = extractCommentsFromText(nearby);
  let ignoreRules: RuleId[] | "all" = [];
  let declaredIntent = false;

  for (const c of snippets) {
    const ignored = parseIgnoreRulesFromComment(c);
    if (ignored === "all") ignoreRules = "all";
    else if (ignored.length > 0) {
      ignoreRules = [
        ...(ignoreRules === "all" ? [] : ignoreRules),
        ...ignored,
      ];
    }
    if (
      /intentional|on purpose|fire-and-forget|sequential|one at a time|flow-sentinel/i.test(
        c,
      )
    ) {
      declaredIntent = true;
    }
  }

  return { ignoreRules, declaredIntent, snippets };
}

export function commentSuppressesRule(
  source: string,
  line: number,
  ruleId: RuleId,
): string | null {
  const intent = intentNearLine(source, line);
  if (intent.ignoreRules === "all") {
    return "flow-sentinel:ignore (all rules)";
  }
  if (intent.ignoreRules.includes(ruleId)) {
    return `flow-sentinel:ignore ${ruleId}`;
  }
  const nearby = intent.snippets.join(" ");
  if (intent.declaredIntent && textMatchesRuleIntent(nearby, ruleId)) {
    return `comment declares intentional ${ruleId}`;
  }
  return null;
}
