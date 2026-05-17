import { execa } from "execa";

export async function getCommitMessagesForFile(
  cwd: string,
  filePath: string,
  opts: { base?: string; staged?: boolean },
): Promise<string[]> {
  try {
    if (opts.staged) {
      const subject = await execa(
        "git",
        ["log", "-1", "--format=%s%n%b"],
        { cwd, reject: false },
      );
      if (subject.exitCode === 0 && subject.stdout.trim()) {
        return [subject.stdout.trim()];
      }
      return [];
    }

    const ref = opts.base ?? "HEAD";
    const result = await execa(
      "git",
      [
        "log",
        `${ref}..HEAD`,
        "--format=%s%n%b%n---END---",
        "--",
        filePath,
      ],
      { cwd, reject: false },
    );

    if (result.exitCode !== 0 || !result.stdout.trim()) {
      const head = await execa(
        "git",
        ["log", "-1", "--format=%s%n%b", "--", filePath],
        { cwd, reject: false },
      );
      if (head.exitCode === 0 && head.stdout.trim()) {
        return [head.stdout.trim()];
      }
      return [];
    }

    return result.stdout
      .split("---END---")
      .map((s) => s.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

export async function getWorkingTreeNote(cwd: string): Promise<string | null> {
  try {
    const r = await execa(
      "git",
      ["log", "-1", "--format=%B"],
      { cwd, reject: false },
    );
    return r.exitCode === 0 && r.stdout.trim() ? r.stdout.trim() : null;
  } catch {
    return null;
  }
}
