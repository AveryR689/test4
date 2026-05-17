# analyze-diff-dead-log

**Inspired by:** `src/git/run-diff.ts` — empty diff / no analyzable files path.

**AI review story:** Chat agreed the early return for `fileCount === 0` was correct and missed the logging line added *below* the final return (looks like observability).

**Rule:** R1 — unreachable code after `return`.
