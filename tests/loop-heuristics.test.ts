import { describe, expect, it } from "vitest";
import { mkdtemp, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execa } from "execa";
import { runLoopHeuristics } from "../src/git/loop-heuristics.js";

async function initRepo(dir: string): Promise<void> {
  await execa("git", ["init"], { cwd: dir });
  await execa("git", ["config", "user.email", "test@test.com"], { cwd: dir });
  await execa("git", ["config", "user.name", "Test"], { cwd: dir });
}

async function commitAll(dir: string, message: string): Promise<void> {
  await execa("git", ["add", "-A"], { cwd: dir });
  await execa("git", ["commit", "-m", message, "--date", "2026-05-15T12:00:00"], {
    cwd: dir,
  });
}

describe("loop heuristics (L1)", () => {
  it("flags overlapping churn across 3 commits", async () => {
    const dir = await mkdtemp(join(tmpdir(), "fs-loop-"));
    await initRepo(dir);
    await mkdir(join(dir, "src"), { recursive: true });

    const base = `export function handle(id: string) {\n  const x = 1;\n  return id + x;\n}\n`;
    await writeFile(join(dir, "src/handler.ts"), base);
    await commitAll(dir, "v1");

    const v2 = `export function handle(id: string) {\n  const x = 2;\n  return id + x;\n}\n`;
    await writeFile(join(dir, "src/handler.ts"), v2);
    await commitAll(dir, "v2");

    const v3 = `export function handle(id: string) {\n  const x = 3;\n  return id + x;\n}\n`;
    await writeFile(join(dir, "src/handler.ts"), v3);
    await commitAll(dir, "v3");

    const v4 = `export function handle(id: string) {\n  const x = 4;\n  return id + x;\n}\n`;
    await writeFile(join(dir, "src/handler.ts"), v4);
    await commitAll(dir, "v4");

    const { findings } = await runLoopHeuristics(
      dir,
      ["src/handler.ts"],
      {
        enabled: true,
        minCommits: 3,
        windowDays: 30,
        overlapThreshold: 0.3,
        skipIfTestsChanged: true,
      },
    );

    expect(findings.some((f) => f.ruleId === "L1")).toBe(true);
  });

  it("skips when fewer than minCommits", async () => {
    const dir = await mkdtemp(join(tmpdir(), "fs-loop-short-"));
    await initRepo(dir);
    await writeFile(join(dir, "a.ts"), "export const a = 1;\n");
    await commitAll(dir, "only");

    const { findings } = await runLoopHeuristics(dir, ["a.ts"], {
      enabled: true,
      minCommits: 3,
      windowDays: 7,
      overlapThreshold: 0.5,
      skipIfTestsChanged: true,
    });

    expect(findings).toHaveLength(0);
  });
});
