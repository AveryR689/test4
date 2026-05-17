import { describe, expect, it } from "vitest";
import { mkdtemp } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  addAnnotation,
  filterNoiseFindings,
  loadAnnotations,
  noiseFindingIds,
} from "../src/annotate/store.js";
import { createFinding } from "../src/types/finding.js";

describe("annotate store", () => {
  it("persists noise annotations and filters findings", async () => {
    const dir = await mkdtemp(join(tmpdir(), "fs-annot-"));
    const finding = createFinding({
      ruleId: "R2",
      message: "literal branch",
      filePath: "x.ts",
      startLine: 1,
      startColumn: 1,
      endLine: 1,
      endColumn: 1,
    });

    await addAnnotation(dir, { findingId: finding.id, label: "noise" });
    const loaded = await loadAnnotations(dir);
    const noise = noiseFindingIds(loaded);

    expect(noise.has(finding.id)).toBe(true);
    expect(filterNoiseFindings([finding], noise)).toHaveLength(0);
  });
});
