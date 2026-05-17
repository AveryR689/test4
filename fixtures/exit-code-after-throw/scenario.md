# exit-code-after-throw

**Inspired by:** `src/commands/diff.ts` — mapping findings to exit codes 0/1/2.

**AI review story:** Review praised throwing on fatal errors but missed a second `return` after `throw` (unreachable, suggests confused exit semantics).

**Rule:** R1 — unreachable code after `throw`.
