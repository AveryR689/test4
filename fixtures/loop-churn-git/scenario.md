# Loop churn (L1)

Models an AI-assisted fix loop: the same lines in `src/handler.ts` are edited across three commits within a week without test changes. flow-sentinel flags overlapping churn via git history (L1), not AST rules.

Used by integration tests that build a real mini-repo with `git log`.
