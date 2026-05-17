export class FlowSentinelError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "FlowSentinelError";
    this.code = code;
  }
}

export class GitNotFoundError extends FlowSentinelError {
  constructor() {
    super("GIT_NOT_FOUND", "git is not installed or not on PATH");
    this.name = "GitNotFoundError";
  }
}

export class InvalidRefError extends FlowSentinelError {
  constructor(ref: string, detail?: string) {
    super(
      "INVALID_REF",
      detail ? `unknown git ref "${ref}": ${detail}` : `unknown git ref "${ref}"`,
    );
    this.name = "InvalidRefError";
  }
}

export class NotGitRepoError extends FlowSentinelError {
  constructor() {
    super("NOT_GIT_REPO", "not a git repository");
    this.name = "NotGitRepoError";
  }
}

export class InsufficientHistoryError extends FlowSentinelError {
  constructor() {
    super(
      "INSUFFICIENT_HISTORY",
      "insufficient git history for loop heuristics",
    );
    this.name = "InsufficientHistoryError";
  }
}

export class ParseError extends FlowSentinelError {
  readonly filePath: string;

  constructor(filePath: string, detail: string) {
    super("PARSE_ERROR", `parse failed for ${filePath}: ${detail}`);
    this.name = "ParseError";
    this.filePath = filePath;
  }
}
