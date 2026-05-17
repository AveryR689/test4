# flow-sentinel vs ESLint

Both tools run on TypeScript/JavaScript, but they answer different questions.

| Dimension | flow-sentinel | ESLint |
|-----------|-----------------|--------|
| **Primary goal** | Control-flow and diff-scoped logic blunders | Style, best practices, plugin ecosystem |
| **Scope** | Changed lines in a git diff | Whole files / project |
| **R1 unreachable** | Yes (CFG, post-terminator) | Partial (`no-unreachable` — different heuristics) |
| **R2 literal `if (true)`** | Yes | No built-in equivalent |
| **L1 fix-loop churn** | Yes (git history) | No |
| **LLM in the loop** | Never | Never |
| **CI SARIF** | Yes | Via third-party formatters |

## When to use both

- **ESLint** on every commit for consistency and community rules.
- **flow-sentinel** on PR diffs for flow mistakes that ESLint does not model.

## Reproduce the comparison table

```bash
npm run build
node scripts/eslint-compare.js
```

The script runs ESLint (if installed) and flow-sentinel on each fixture and prints a markdown table to stdout.
