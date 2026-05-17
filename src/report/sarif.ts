import type { AnalysisResult, Finding } from "../types/finding.js";

function findingToResult(f: Finding) {
  return {
    ruleId: f.ruleId,
    level: "warning",
    message: { text: f.message },
    locations: [
      {
        physicalLocation: {
          artifactLocation: { uri: f.filePath },
          region: {
            startLine: f.startLine,
            startColumn: f.startColumn,
            endLine: f.endLine,
            endColumn: f.endColumn,
          },
        },
      },
    ],
    partialFingerprints: {
      primaryLocationLineHash: f.id,
    },
  };
}

export function toSarif(result: AnalysisResult): string {
  const rules = new Map<string, { id: string; name: string; shortDescription: { text: string } }>();

  for (const f of result.findings) {
    if (!rules.has(f.ruleId)) {
      const names: Record<string, string> = {
        R1: "Unreachable code",
        R2: "Literal branch condition",
        R3: "Dynamic eval",
        R4: "Hardcoded secret",
        R5: "Blocking call in async",
        R6: "Empty catch block",
        R7: "SQL string concatenation",
        R8: "Floating promise",
        R9: "Unsafe HTML sink",
        R10: "Prototype pollution",
        R11: "TOCTOU race",
        PY1: "Python async blocking I/O",
        PY2: "Python trust boundary",
        CPP1: "Unsafe C/C++ copy",
        L1: "Fix loop churn",
      };
      rules.set(f.ruleId, {
        id: f.ruleId,
        name: names[f.ruleId] ?? f.ruleId,
        shortDescription: { text: names[f.ruleId] ?? f.ruleId },
      });
    }
  }

  const sarif = {
    $schema:
      "https://raw.githubusercontent.com/oasis-tcs/sarif-spec/master/Schemata/sarif-schema-2.1.0.json",
    version: "2.1.0",
    runs: [
      {
        tool: {
          driver: {
            name: "flow-sentinel",
            version: "0.5.0",
            informationUri: "https://github.com/flow-sentinel/flow-sentinel",
            rules: [...rules.values()],
          },
        },
        results: result.findings.map(findingToResult),
      },
    ],
  };

  return JSON.stringify(sarif, null, 2);
}

export function printSarifReport(result: AnalysisResult): void {
  console.log(toSarif(result));
}
