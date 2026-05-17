#!/usr/bin/env npx tsx
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { analyzeFileAtRepoRoot } from "../tests/helpers/analyze-file.js";

const repoRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));

interface ManifestEntry {
  id: string;
  file: string;
  title: string;
  ruleId: string | null;
  analyzableByFlowSentinel?: boolean;
  expectedRules?: string[];
  language?: string;
}

const manifest = JSON.parse(
  await readFile(resolve(repoRoot, "tests/ai-misses/manifest.json"), "utf8"),
) as ManifestEntry[];

console.log("# flow-sentinel detection report (v0.3.0)\n");

let caught = 0;
let missed = 0;
let pending = 0;
let skipped = 0;

for (const entry of manifest) {
  const rel = `tests/ai-misses/${entry.file}`;
  const isJsTs = /\.(tsx?|jsx?)$/i.test(entry.file);

  if (!isJsTs) {
    skipped++;
    continue;
  }

  const findings = await analyzeFileAtRepoRoot(repoRoot, rel);
  const detected = [...new Set(findings.map((f) => f.ruleId))];

  console.log(`## ${entry.id} — ${entry.title}`);
  console.log(`File: \`${entry.file}\``);
  console.log(`Expected rule: ${entry.ruleId ?? "(none yet)"}\n`);

  if (findings.length === 0) {
    console.log("_No findings._\n");
    if (entry.ruleId) missed++;
    else pending++;
    continue;
  }

  for (const f of findings) {
    console.log(`- **${f.ruleId}** line ${f.startLine}: ${f.message}`);
    if (f.evidence) console.log(`  - evidence: \`${f.evidence}\``);
  }
  console.log("");

  if (entry.ruleId) {
    if (detected.includes(entry.ruleId)) caught++;
    else missed++;
  } else if ((entry.expectedRules?.length ?? 0) === 0) {
    pending++;
  }
}

console.log("---\n## Summary\n");
console.log(`| Metric | Count |`);
console.log(`|--------|-------|`);
console.log(`| Caught (expected rule fired) | ${caught} |`);
console.log(`| Missed (expected rule absent) | ${missed} |`);
console.log(`| Pending / no rule yet | ${pending} |`);
console.log(`| Non-TS/JS (skipped) | ${skipped} |`);
