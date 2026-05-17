import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { RuleId } from "../../src/types/finding.js";
import { analyzeFileAtRepoRoot } from "../helpers/analyze-file.js";

const corpusRoot = resolve(fileURLToPath(new URL(".", import.meta.url)));
const repoRoot = resolve(corpusRoot, "../..");

interface ManifestEntry {
  id: string;
  file: string;
  language: string;
  title: string;
  bugClass: string;
  ruleId: RuleId | null;
  analyzableByFlowSentinel: boolean;
  expectedRules?: RuleId[];
  notes?: string;
}

async function loadManifest(): Promise<ManifestEntry[]> {
  const raw = await readFile(join(corpusRoot, "manifest.json"), "utf8");
  return JSON.parse(raw) as ManifestEntry[];
}

describe("AI review misses corpus", () => {
  it("loads all calibration samples", async () => {
    const manifest = await loadManifest();
    expect(manifest.length).toBeGreaterThanOrEqual(12);
    for (const entry of manifest) {
      const body = await readFile(join(corpusRoot, entry.file), "utf8");
      expect(body.length).toBeGreaterThan(20);
    }
  });

  it.each([
    ["01", "PY1", "samples/01-async-blocking-requests.py"],
    ["03", "CPP1", "samples/03-buffer-overflow-strcpy.cpp"],
    ["04", "PY2", "samples/04-missing-auth-gate.py"],
    ["02", "R4", "samples/02-hardcoded-credentials.js"],
    ["05", "R3", "samples/05-eval-json-config.ts"],
    ["06", "R5", "samples/06-async-readfilesync.ts"],
    ["07", "R6", "samples/07-empty-catch.ts"],
    ["08", "R7", "samples/08-sql-concat.ts"],
    ["09", "R8", "samples/09-floating-promise.ts"],
    ["10", "R9", "samples/10-unsafe-innerhtml.ts"],
    ["11", "R11", "samples/11-race-double-check.ts"],
    ["12", "R10", "samples/12-prototype-pollution.ts"],
  ] as const)(
    "%s detects rule %s",
    async (_id, ruleId, file) => {
      const rel = `tests/ai-misses/${file}`;
      const findings = await analyzeFileAtRepoRoot(repoRoot, rel);
      expect(findings.some((f) => f.ruleId === ruleId)).toBe(true);
    },
  );

  it("all JS/TS manifest entries declare a detecting rule", async () => {
    const manifest = await loadManifest();
    const jsTs = manifest.filter(
      (e) =>
        e.analyzableByFlowSentinel &&
        /\.(tsx?|jsx?|py|cpp|cc|c|hpp?)$/i.test(e.file),
    );
    for (const entry of jsTs) {
      expect(entry.ruleId, entry.id).toBeTruthy();
    }
  });
});
