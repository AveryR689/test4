import { execa } from "execa";
import parseDiff from "parse-diff";
import { readFile } from "node:fs/promises";
import { relative, resolve, sep } from "node:path";
import {
  GitNotFoundError,
  InvalidRefError,
  NotGitRepoError,
} from "../errors.js";
import { extractChangedLines, type ChangedLineRange } from "../parse/diff-map.js";
import { parseSource } from "../parse/treesitter.js";
import { canAnalyzeFile } from "../analyze/dispatch.js";
import { isPython } from "../analyze/languages.js";
import { runPythonAnalysis } from "../analyze/python.js";
import { runCppAnalysis } from "../analyze/cpp.js";
import { isCpp } from "../analyze/languages.js";
import { isTypeScriptOrJavaScript } from "../analyze/languages.js";
import { shouldIgnoreFile, type ResolvedConfig } from "../config.js";
import { runRules } from "../rules/registry.js";
import type { AnalysisResult } from "../types/finding.js";
import { ParseError } from "../errors.js";
import { runLoopHeuristics } from "./loop-heuristics.js";
import {
  filterNoiseFindings,
  loadAnnotations,
  noiseFindingIds,
} from "../annotate/store.js";
import { getCommitMessagesForFile } from "./commit-intent.js";
import { suppressFindings } from "../intent/suppress.js";

export interface DiffOptions {
  cwd: string;
  base?: string;
  staged?: boolean;
  config: ResolvedConfig;
}

async function runGit(args: string[], cwd: string): Promise<string> {
  try {
    const result = await execa("git", args, { cwd, reject: false });
    if (result.exitCode !== 0) {
      const stderr = result.stderr?.trim() ?? "";
      if (/not a git repository/i.test(stderr)) {
        throw new NotGitRepoError();
      }
      if (args[0] === "rev-parse") {
        throw new InvalidRefError(args[args.length - 1] ?? "ref", stderr);
      }
      throw new InvalidRefError("git", stderr || `exit ${result.exitCode}`);
    }
    return result.stdout;
  } catch (err: unknown) {
    if (err instanceof NotGitRepoError || err instanceof InvalidRefError) {
      throw err;
    }
    const message = err instanceof Error ? err.message : String(err);
    if (/ENOENT|not found/i.test(message)) {
      throw new GitNotFoundError();
    }
    throw err;
  }
}

export async function getDiffPatch(options: DiffOptions): Promise<string> {
  const { cwd, base, staged } = options;

  if (staged) {
    return runGit(["diff", "--cached", "-U0"], cwd);
  }

  const ref = base ?? "HEAD";
  await runGit(["rev-parse", "--verify", ref], cwd);
  return runGit(["diff", ref, "-U0"], cwd);
}

export async function analyzeDiff(options: DiffOptions): Promise<AnalysisResult> {
  const patch = await getDiffPatch(options);
  const files = parseDiff(patch);
  const findings: AnalysisResult["findings"] = [];
  const warnings: AnalysisResult["warnings"] = [];

  if (files.length === 0) {
    return { findings, warnings };
  }

  const changedByFile = new Map<string, ChangedLineRange>();

  for (const file of files) {
    const range = extractChangedLines(file);
    if (!range || !canAnalyzeFile(range.filePath)) continue;
    if (shouldIgnoreFile(range.filePath, options.config.ignore)) continue;
    changedByFile.set(range.filePath, range);
  }

  if (changedByFile.size === 0) {
    return { findings, warnings };
  }

  for (const [filePath, { changedLines }] of changedByFile) {
    const absPath = resolve(options.cwd, filePath);
    const repoRoot = resolve(options.cwd);
    const relToRoot = relative(repoRoot, absPath);
    if (relToRoot.startsWith(`..${sep}`) || relToRoot === "..") {
      warnings.push({
        kind: "parse_skip",
        filePath,
        message: `path escapes repository root: ${filePath}`,
      });
      continue;
    }
    let source: string;
    try {
      source = await readFile(absPath, "utf8");
    } catch {
      warnings.push({
        kind: "parse_skip",
        filePath,
        message: `could not read file: ${filePath}`,
      });
      continue;
    }

    try {
      let rawFindings: import("../types/finding.js").Finding[] = [];
      let root: import("../parse/treesitter.js").SyntaxNode | undefined;

      if (isTypeScriptOrJavaScript(filePath)) {
        root = parseSource(source, filePath);
        rawFindings = runRules(
          root,
          filePath,
          changedLines,
          options.config,
        );
      } else if (isPython(filePath)) {
        rawFindings = runPythonAnalysis(
          source,
          filePath,
          changedLines,
          options.config,
        );
      } else if (isCpp(filePath)) {
        rawFindings = runCppAnalysis(
          source,
          filePath,
          changedLines,
          options.config,
        );
      }

      let fileFindings = rawFindings;
      if (options.config.intent.enabled) {
        const commitMessages = options.config.intent.useCommitMessages
          ? await getCommitMessagesForFile(options.cwd, filePath, {
              base: options.base,
              staged: options.staged,
            })
          : [];

        fileFindings = suppressFindings(
          rawFindings,
          { source, filePath, commitMessages, root },
          warnings,
          { logSuppressions: options.config.intent.logSuppressions },
        );
      }

      findings.push(...fileFindings);
    } catch (err) {
      if (err instanceof ParseError && isTypeScriptOrJavaScript(filePath)) {
        warnings.push({
          kind: "parse_skip",
          filePath,
          message: err.message,
        });
        continue;
      }
      throw err;
    }
  }

  if (options.config.rules.L1 !== false && options.config.loop.enabled) {
    const loopResult = await runLoopHeuristics(
      options.cwd,
      [...changedByFile.keys()],
      options.config.loop,
    );
    findings.push(...loopResult.findings);
    warnings.push(...loopResult.warnings);
  }

  const annotations = await loadAnnotations(options.cwd);
  const noise = noiseFindingIds(annotations);
  const filtered = filterNoiseFindings(findings, noise);

  return { findings: filtered, warnings };
}
