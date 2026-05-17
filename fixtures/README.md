# Golden fixtures

Synthetic bugs modeled on **flow-sentinel** code paths. Each mimics a change an AI review pass often approves: plausible comment, looks intentional, but wrong control flow.

| Fixture | Rule | Scenario |
|---------|------|----------|
| `analyze-diff-dead-log` | R1 | Early `return` in diff summary, then dead `console.warn` |
| `loop-heuristic-always-on` | R2 | Debug `if (true)` left in loop-gate logic |
| `exit-code-after-throw` | R1 | Unreachable `return` after `throw` in CLI exit helper |
| `clean-analyze-pipeline` | — | Correct config-style branching (negative control) |
| `loop-churn-git` | L1 | Git-history fix loop (integration tests only; see `scenario.md`) |

Replace these with your own diffs when you have real AI-review misses; keep `expected.json` in sync. Full gallery: [docs/fixtures.md](../docs/fixtures.md).
