import type { SyntaxNode } from "../parse/treesitter.js";
import type { AnalysisWarning, Finding, RuleId } from "../types/finding.js";
import { commentSuppressesRule } from "./comments.js";
import { textMatchesRuleIntent } from "./patterns.js";
import { codeSignalSuppresses } from "./code-signals.js";

export interface FileIntentContext {
  source: string;
  filePath: string;
  commitMessages: string[];
  root?: SyntaxNode;
}

export interface SuppressionResult {
  finding: Finding;
  reason: string;
}

function commitMessageSuppresses(
  messages: string[],
  ruleId: RuleId,
): string | null {
  const blob = messages.join("\n");
  if (!blob.trim()) return null;
  if (textMatchesRuleIntent(blob, ruleId)) {
    return "commit message describes intentional behavior";
  }
  return null;
}

export function getSuppressionReason(
  finding: Finding,
  ctx: FileIntentContext,
): string | null {
  const fromComment = commentSuppressesRule(
    ctx.source,
    finding.startLine,
    finding.ruleId,
  );
  if (fromComment) return fromComment;

  const fromCommit = commitMessageSuppresses(
    ctx.commitMessages,
    finding.ruleId,
  );
  if (fromCommit) return fromCommit;

  if (ctx.root) {
    const fromCode = codeSignalSuppresses(
      finding.ruleId,
      finding.startLine,
      ctx.root,
    );
    if (fromCode) return fromCode;
  }

  return null;
}

export function suppressFindings(
  findings: Finding[],
  ctx: FileIntentContext,
  warnings: AnalysisWarning[],
  opts?: { logSuppressions?: boolean },
): Finding[] {
  const kept: Finding[] = [];

  for (const finding of findings) {
    const reason = getSuppressionReason(finding, ctx);
    if (reason) {
      if (opts?.logSuppressions) {
        warnings.push({
          kind: "info",
          filePath: finding.filePath,
          message: `suppressed [${finding.ruleId}] at line ${finding.startLine}: ${reason}`,
        });
      }
      continue;
    }
    kept.push(finding);
  }

  return kept;
}
