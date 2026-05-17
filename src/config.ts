import { readFile } from "node:fs/promises";
import { join } from "node:path";
export interface LoopConfig {
  enabled?: boolean;
  minCommits?: number;
  windowDays?: number;
  overlapThreshold?: number;
  skipIfTestsChanged?: boolean;
}

const AST_RULES = [
  "R1",
  "R2",
  "R3",
  "R4",
  "R5",
  "R6",
  "R7",
  "R8",
  "R9",
  "R10",
  "R11",
] as const;
export type AstRuleId = (typeof AST_RULES)[number];

const LANG_RULES = ["PY1", "PY2", "CPP1"] as const;
export type LangRuleId = (typeof LANG_RULES)[number];

export type EnabledRuleId = AstRuleId | LangRuleId | "L1";

export interface IntentConfig {
  /** Use comments, commit messages, and code signals to reduce false positives */
  enabled?: boolean;
  /** Read git commit messages for changed files (default true) */
  useCommitMessages?: boolean;
  /** Emit info warnings when findings are suppressed (default false) */
  logSuppressions?: boolean;
}

export interface FlowSentinelConfig {
  ignore?: string[];
  rules?: Partial<Record<EnabledRuleId, boolean>>;
  loop?: LoopConfig;
  intent?: IntentConfig;
}

const DEFAULT_IGNORE = [
  "**/node_modules/**",
  "**/dist/**",
  "**/build/**",
  "**/.git/**",
];

const DEFAULT_INTENT: Required<IntentConfig> = {
  enabled: true,
  useCommitMessages: true,
  logSuppressions: false,
};

const DEFAULT_LOOP: Required<LoopConfig> = {
  enabled: true,
  minCommits: 3,
  windowDays: 7,
  overlapThreshold: 0.5,
  skipIfTestsChanged: true,
};

function defaultRules(): Record<EnabledRuleId, boolean> {
  return {
    R1: true,
    R2: true,
    R3: true,
    R4: true,
    R5: true,
    R6: true,
    R7: true,
    R8: true,
    R9: true,
    R10: true,
    R11: true,
    PY1: true,
    PY2: true,
    CPP1: true,
    L1: true,
  };
}

export interface ResolvedConfig {
  ignore: string[];
  rules: Record<EnabledRuleId, boolean>;
  loop: Required<LoopConfig>;
  intent: Required<IntentConfig>;
}

export async function loadConfig(cwd: string): Promise<ResolvedConfig> {
  const path = join(cwd, ".flow-sentinel.json");
  try {
    const raw = await readFile(path, "utf8");
    const parsed = JSON.parse(raw) as FlowSentinelConfig;
    return {
      ignore: parsed.ignore ?? DEFAULT_IGNORE,
      rules: { ...defaultRules(), ...parsed.rules },
      loop: { ...DEFAULT_LOOP, ...parsed.loop },
      intent: { ...DEFAULT_INTENT, ...parsed.intent },
    };
  } catch {
    return {
      ignore: DEFAULT_IGNORE,
      rules: defaultRules(),
      loop: DEFAULT_LOOP,
      intent: DEFAULT_INTENT,
    };
  }
}

export function shouldIgnoreFile(filePath: string, patterns: string[]): boolean {
  const normalized = filePath.replace(/\\/g, "/");
  for (const pattern of patterns) {
    const glob = pattern
      .replace(/\*\*/g, "§")
      .replace(/\*/g, "[^/]*")
      .replace(/§/g, ".*");
    if (new RegExp(`^${glob}$`).test(normalized)) return true;
  }
  if (normalized.includes("/node_modules/")) return true;
  if (normalized.includes("/dist/")) return true;
  return false;
}

export function isTestFile(filePath: string): boolean {
  const n = filePath.replace(/\\/g, "/");
  return (
    /(?:^|\/)(?:__tests__|tests?)(?:\/|$)/i.test(n) ||
    /\.(test|spec)\.[jt]sx?$/i.test(n)
  );
}
