import { createFinding, type Finding } from "../types/finding.js";
import type { ResolvedConfig } from "../config.js";
import { touchesChangedLine } from "./line-utils.js";
/** Sync calls that block the asyncio event loop inside async def */
const PY_BLOCKING_CALL =
  /\b(?:requests\.(?:get|post|put|patch|delete|head)|urllib\.request\.urlopen|time\.sleep|subprocess\.(?:call|run|check_output)|os\.system)\s*\(/;

const PY_BLOCKING_OPEN = /\bopen\s*\([^)]*\)(?!\s*as)/;

const SENSITIVE_FIELDS = [
  "is_admin",
  "is_staff",
  "is_superuser",
  "is_root",
  "role",
  "permissions",
  "privilege",
  "access_level",
];

interface PyScope {
  kind: "async" | "sync";
  startLine: number;
  indent: number;
}

function getIndent(line: string): number {
  const m = /^(\s*)/.exec(line);
  return m ? m[1]!.length : 0;
}

function buildScopes(lines: string[]): PyScope[] {
  const scopes: PyScope[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const m = /^(\s*)(?:async\s+)?def\s+\w+/.exec(line);
    if (!m) continue;
    const indent = m[1]!.length;
    const kind = /\basync\s+def\b/.test(line) ? "async" : "sync";
    scopes.push({ kind, startLine: i + 1, indent });
  }
  return scopes;
}

function scopeAtLine(scopes: PyScope[], lineNum: number, lines: string[]): PyScope | null {
  const line = lines[lineNum - 1] ?? "";
  const indent = getIndent(line);
  let best: PyScope | null = null;
  for (const s of scopes) {
    if (lineNum >= s.startLine && s.indent <= indent) {
      if (!best || s.indent >= best.indent) best = s;
    }
  }
  return best;
}

function runPy1AsyncBlock(
  source: string,
  filePath: string,
  changedLines: Set<number>,
): Finding[] {
  const findings: Finding[] = [];
  const lines = source.split("\n");
  const scopes = buildScopes(lines);

  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1;
    const line = lines[i]!;
    if (line.trim().startsWith("#")) continue;

    const scope = scopeAtLine(scopes, lineNum, lines);
    if (!scope || scope.kind !== "async") continue;
    if (!PY_BLOCKING_CALL.test(line) && !PY_BLOCKING_OPEN.test(line)) continue;
    if (!touchesChangedLine(lineNum, changedLines)) continue;

    findings.push(
      createFinding({
        ruleId: "PY1",
        message:
          "Blocking synchronous call inside async def — stalls the asyncio event loop",
        filePath,
        startLine: lineNum,
        startColumn: 1,
        endLine: lineNum,
        endColumn: line.length + 1,
        evidence: line.trim().slice(0, 80),
      }),
    );
  }

  return findings;
}

function runPy2TrustBoundary(
  source: string,
  filePath: string,
  changedLines: Set<number>,
): Finding[] {
  const findings: Finding[] = [];
  const lines = source.split("\n");

  for (const field of SENSITIVE_FIELDS) {
    const assignRe = new RegExp(
      `\\[[\"']?${field}[\"']?\\]\\s*=\\s*(?:data|body|payload|request|update|profile|input|form)\\.`,
      "i",
    );
    const attrAssignRe = new RegExp(
      `\\.${field}\\s*=\\s*(?:data|body|payload|request|update|profile|input|form)\\.${field}`,
      "i",
    );

    for (let i = 0; i < lines.length; i++) {
      const lineNum = i + 1;
      const line = lines[i]!;
      if (line.trim().startsWith("#")) continue;
      if (!assignRe.test(line) && !attrAssignRe.test(line)) continue;
      if (/Depends\s*\(|@requires_|current_user|get_current_user/i.test(line)) {
        continue;
      }
      if (!touchesChangedLine(lineNum, changedLines)) continue;

      findings.push(
        createFinding({
          ruleId: "PY2",
          message: `Client-controlled "${field}" written to server state — derive privileges from auth, not request body`,
          filePath,
          startLine: lineNum,
          startColumn: 1,
          endLine: lineNum,
          endColumn: line.length + 1,
          evidence: line.trim().slice(0, 80),
        }),
      );
    }
  }

  return findings;
}

/** Reuse R4 secret patterns on Python string literals via line scan */
function runPySecrets(
  source: string,
  filePath: string,
  changedLines: Set<number>,
): Finding[] {
  const SECRET =
    /(?:sk_live_[0-9a-zA-Z._-]{4,}|AKIA[0-9A-Z]{16}|ghp_[0-9a-zA-Z]{20,})/;
  const findings: Finding[] = [];
  const lines = source.split("\n");

  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1;
    const line = lines[i]!;
    if (!SECRET.test(line)) continue;
    if (!touchesChangedLine(lineNum, changedLines)) continue;
    findings.push(
      createFinding({
        ruleId: "R4",
        message: "Possible hardcoded secret in Python source",
        filePath,
        startLine: lineNum,
        startColumn: 1,
        endLine: lineNum,
        endColumn: line.length + 1,
        evidence: line.trim().slice(0, 60),
      }),
    );
  }
  return findings;
}

export function runPythonAnalysis(
  source: string,
  filePath: string,
  changedLines: Set<number>,
  config: ResolvedConfig,
): Finding[] {
  const findings: Finding[] = [];

  if (config.rules.PY1 !== false) {
    findings.push(...runPy1AsyncBlock(source, filePath, changedLines));
  }
  if (config.rules.PY2 !== false) {
    findings.push(...runPy2TrustBoundary(source, filePath, changedLines));
  }
  if (config.rules.R4 !== false) {
    findings.push(...runPySecrets(source, filePath, changedLines));
  }

  return findings;
}
