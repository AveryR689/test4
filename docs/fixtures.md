# Fixture gallery

Golden fixtures live in `fixtures/`. Each directory models a bug that passed informal AI review but fails deterministic control-flow checks.

## Layout

```
fixtures/<name>/
  scenario.md    # what happened and why it matters
  bad.ts         # offending source (or good.ts for negatives)
  expected.json  # { "minFindings": N, "rules": ["R1", ...] }
```

## Catalog

| Fixture | Rule | Scenario |
|---------|------|----------|
| `analyze-diff-dead-log` | R1 | Unreachable logging after `return` in diff analysis path |
| `loop-heuristic-always-on` | R2 | `if (true)` gate that never turns off a loop |
| `exit-code-after-throw` | R1 | Unreachable exit-code assignment after `throw` |
| `clean-analyze-pipeline` | — | Negative: valid pipeline with no findings |
| `loop-churn-git` | L1 | Synthetic git history with overlapping churn (integration tests) |

## Running fixtures

```bash
npm test
```

Vitest loads each `expected.json` and analyzes `bad.ts` (or `good.ts`) via `tests/helpers/fixtures.ts`.

## Contributing a fixture

1. Copy an existing fixture directory.
2. Write `scenario.md` describing the real miss (link PR/issue if possible).
3. Set `expected.json` with the rules you expect.
4. Run `npm test` until green.

Replace synthetic fixtures with your own three real AI-review misses when you have them — that is the highest-value calibration for this tool.
