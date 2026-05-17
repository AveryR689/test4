import { describe, expect, it } from "vitest";
import { mkdtemp, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execa } from "execa";
import { fileURLToPath } from "node:url";

const cliEntry = fileURLToPath(new URL("../dist/cli.js", import.meta.url));

async function initRepo(dir: string): Promise<void> {
  await execa("git", ["init"], { cwd: dir });
  await execa("git", ["config", "user.email", "test@test.com"], { cwd: dir });
  await execa("git", ["config", "user.name", "Test"], { cwd: dir });
}

describe("flow-sentinel diff CLI", () => {
  it("exit 0 when no changes", async () => {
    const dir = await mkdtemp(join(tmpdir(), "fs-empty-"));
    await initRepo(dir);
    await writeFile(join(dir, "a.ts"), "export const x = 1;\n");
    await execa("git", ["add", "a.ts"], { cwd: dir });
    await execa("git", ["commit", "-m", "init"], { cwd: dir });

    const { exitCode } = await execa(
      "node",
      [cliEntry, "diff", "HEAD"],
      { cwd: dir, reject: false },
    );
    expect(exitCode).toBe(0);
  });

  it("exit 1 when R1 finding in diff", async () => {
    const dir = await mkdtemp(join(tmpdir(), "fs-r1-"));
    await initRepo(dir);
    await mkdir(join(dir, "src"), { recursive: true });

    const v1 = `export function f() {\n  return 1;\n}\n`;
    await writeFile(join(dir, "src/f.ts"), v1);
    await execa("git", ["add", "."], { cwd: dir });
    await execa("git", ["commit", "-m", "v1"], { cwd: dir });

    const v2 = `export function f() {\n  return 1;\n  console.log("dead");\n}\n`;
    await writeFile(join(dir, "src/f.ts"), v2);

    const { exitCode, stdout } = await execa(
      "node",
      [cliEntry, "diff", "HEAD"],
      { cwd: dir, reject: false },
    );
    expect(exitCode).toBe(1);
    expect(stdout).toContain("[R1]");
  });

  it("emits SARIF with --format sarif", async () => {
    const dir = await mkdtemp(join(tmpdir(), "fs-sarif-"));
    await initRepo(dir);
    await mkdir(join(dir, "src"), { recursive: true });

    const v1 = `export function f() {\n  return 1;\n}\n`;
    await writeFile(join(dir, "src/f.ts"), v1);
    await execa("git", ["add", "."], { cwd: dir });
    await execa("git", ["commit", "-m", "v1"], { cwd: dir });

    const v2 = `export function f() {\n  return 1;\n  console.log("dead");\n}\n`;
    await writeFile(join(dir, "src/f.ts"), v2);

    const { exitCode, stdout } = await execa(
      "node",
      [cliEntry, "diff", "HEAD", "--format", "sarif"],
      { cwd: dir, reject: false },
    );
    expect(exitCode).toBe(1);
    const sarif = JSON.parse(stdout);
    expect(sarif.version).toBe("2.1.0");
    expect(sarif.runs[0].results.length).toBeGreaterThan(0);
  });

  it("exit 2 outside git repo", async () => {
    const dir = await mkdtemp(join(tmpdir(), "fs-nogit-"));
    const { exitCode, stderr } = await execa(
      "node",
      [cliEntry, "diff", "HEAD"],
      { cwd: dir, reject: false },
    );
    expect(exitCode).toBe(2);
    expect(stderr).toMatch(/not a git repository/i);
  });
});
