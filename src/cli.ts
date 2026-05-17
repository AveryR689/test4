#!/usr/bin/env node
import { Command } from "commander";
import { handleDiffError, runDiffCommand } from "./commands/diff.js";
import { runAnnotateCommand } from "./commands/annotate.js";
import { FlowSentinelError } from "./errors.js";

const program = new Command();

program
  .name("flow-sentinel")
  .description(
    "Diff-scoped checker for TS/JS, Python, and C/C++ flow and security issues",
  )
  .version("0.5.0");

program
  .command("diff")
  .description("Analyze git diff against a base ref for flow/logic issues")
  .argument("[base]", "git ref to compare against (default: HEAD)")
  .option("--staged", "diff staged changes only (index vs HEAD)")
  .option(
    "--format <format>",
    "output format: human or sarif",
    "human",
  )
  .option("--explain", "include ASCII control-flow explanation per finding")
  .option("--json-log", "emit structured analysis events on stderr")
  .option(
    "--show-suppressed",
    "log intent-based suppressions as info warnings",
  )
  .action(
    async (
      base: string | undefined,
      opts: {
        staged?: boolean;
        format?: string;
        explain?: boolean;
        jsonLog?: boolean;
        showSuppressed?: boolean;
      },
    ) => {
      try {
        const format =
          opts.format === "sarif" ? "sarif" : ("human" as const);
        const code = await runDiffCommand({
          cwd: process.cwd(),
          base: opts.staged ? undefined : base,
          staged: opts.staged,
          format,
          explain: opts.explain,
          jsonLog: opts.jsonLog,
          showSuppressed: opts.showSuppressed,
        });
        process.exitCode = code;
      } catch (err) {
        process.exitCode = handleDiffError(err);
      }
    },
  );

program
  .command("annotate")
  .description("Mark a finding as noise (filtered from future runs)")
  .argument("<id>", "16-char finding id from diff output")
  .argument("<label>", "annotation label (noise)")
  .option("--note <text>", "optional note")
  .action(async (id: string, label: string, opts: { note?: string }) => {
    try {
      const code = await runAnnotateCommand({
        cwd: process.cwd(),
        findingId: id,
        label,
        note: opts.note,
      });
      process.exitCode = code;
    } catch (err) {
      if (err instanceof FlowSentinelError) {
        console.error(`error: ${err.message}`);
        process.exitCode = 2;
      } else {
        throw err;
      }
    }
  });

program.parseAsync(process.argv).catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(2);
});
