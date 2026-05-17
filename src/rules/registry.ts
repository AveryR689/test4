import type { SyntaxNode } from "../parse/treesitter.js";
import type { Finding } from "../types/finding.js";
import type { ResolvedConfig } from "../config.js";
import type { AstRuleId } from "../config.js";
import { runR1Unreachable } from "./r1-unreachable.js";
import { runR2LiteralBranch } from "./r2-literal-branch.js";
import { runR3NoEval } from "./r3-no-eval.js";
import { runR4SecretHardcode } from "./r4-secret-hardcode.js";
import { runR5AsyncBlock } from "./r5-async-block.js";
import { runR6EmptyCatch } from "./r6-empty-catch.js";
import { runR7SqlConcat } from "./r7-sql-concat.js";
import { runR8FloatingPromise } from "./r8-floating-promise.js";
import { runR9UnsafeHtml } from "./r9-unsafe-html.js";
import { runR10ProtoPollution } from "./r10-proto-pollution.js";
import { runR11ToctouRace } from "./r11-toctou-race.js";

type RuleRunner = (
  root: SyntaxNode,
  filePath: string,
  changedLines: Set<number>,
) => Finding[];

const RUNNERS: Record<AstRuleId, RuleRunner> = {
  R1: runR1Unreachable,
  R2: runR2LiteralBranch,
  R3: runR3NoEval,
  R4: runR4SecretHardcode,
  R5: runR5AsyncBlock,
  R6: runR6EmptyCatch,
  R7: runR7SqlConcat,
  R8: runR8FloatingPromise,
  R9: runR9UnsafeHtml,
  R10: runR10ProtoPollution,
  R11: runR11ToctouRace,
};

export function runRules(
  root: SyntaxNode,
  filePath: string,
  changedLines: Set<number>,
  config: ResolvedConfig,
): Finding[] {
  const findings: Finding[] = [];

  for (const ruleId of Object.keys(RUNNERS) as AstRuleId[]) {
    if (config.rules[ruleId] === false) continue;
    findings.push(...RUNNERS[ruleId](root, filePath, changedLines));
  }

  return findings;
}
