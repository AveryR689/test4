# flow-sentinel

Diff-scoped static analysis for **TypeScript/JavaScript**, **Python**, and **C/C++**. Catches flow and security mistakes that slip past AI chat review — deterministic rules, no LLM.

## Quick start

```bash
npm install
npm run build
npx flow-sentinel diff HEAD
```

Optional: `npm link` for a global `flow-sentinel` command.

## Repository layout

Everything you need is in this folder:

```
flow-sentinel/
  src/           CLI, rules (R1–R11, PY1–PY2, CPP1), intent, analyzers
  tests/         vitest + AI-miss calibration corpus
  fixtures/      golden TS/JS rule fixtures
  action/        GitHub Action (SARIF)
  .github/       CI workflow
  .vscode/       problemMatcher tasks
  docs/          fixture gallery, ESLint comparison, plan
  scripts/       report-ai-misses, eslint-compare
  package.json
```

Copy or clone **this directory** as your GitHub repo root to publish.

## Usage

```bash
# Compare working tree to HEAD
npx flow-sentinel diff HEAD

# Compare to main
npx flow-sentinel diff main

# Staged changes only
npx flow-sentinel diff --staged

# SARIF for CI / GitHub Security tab
npx flow-sentinel diff main --format sarif > results.sarif

# Explain control-flow for each finding
npx flow-sentinel diff HEAD --explain

# Mark a finding as noise (stored in .flow-sentinel/annotations.jsonl)
npx flow-sentinel annotate <16-char-id> noise
```

**Exit codes:** `0` = no findings · `1` = findings · `2` = fatal error (no git, invalid ref)

## Rules

| ID | What it catches |
|----|-----------------|
| **R1** | Unreachable code after `return`, `throw`, or `process.exit()` |
| **R2** | `if (true)` / `if (false)` literal branch conditions |
| **R3** | `eval()` / `new Function()` dynamic code execution |
| **R4** | Hardcoded secrets (Stripe, AWS, GitHub, Slack, private keys) |
| **R5** | Blocking `*Sync` calls inside `async` functions |
| **R6** | Empty `catch` blocks that swallow errors |
| **R7** | SQL built via string concatenation with variables |
| **R8** | `fetch` / `axios` without `await` in `async` functions |
| **R9** | XSS-prone DOM sinks (`innerHTML`, `dangerouslySetInnerHTML`, `document.write`) |
| **R10** | Prototype pollution (`Object.keys` merge, `Object.assign`, `__proto__`) |
| **R11** | TOCTOU: check shared state, `await`, then mutate without locking |
| **L1** | Possible fix loop: repeated overlapping churn on the same file (git history) |
| **PY1** | Python: blocking sync I/O inside `async def` (`requests.get`, `time.sleep`, etc.) |
| **PY2** | Python: client-controlled privilege fields (`is_admin`, `role`, …) written to server state |
| **CPP1** | C/C++: unsafe copies (`strcpy`, `strcat`, `gets`, `sprintf`, …) |

Supports **TypeScript/JavaScript**, **Python** (`.py`), and **C/C++** (`.cpp`, `.cc`, `.h`, …) in diffs.

AI-review calibration samples: [tests/ai-misses/](tests/ai-misses/README.md)

Only **changed lines** in the diff trigger R1/R2 (precision-first). L1 uses commit history for touched files.

## Intent-aware suppression (fewer false positives)

flow-sentinel checks **why** a pattern might be intentional before reporting:

1. **Inline comments** on or near the line  
   - `// flow-sentinel:ignore R8`  
   - `// intentional fire-and-forget`  
   - `// sequential: one file at a time, sync ok`

2. **Commit messages** for commits that touch the file (e.g. `fire-and-forget analytics beacon`)

3. **Code signals** — e.g. `void fetch(...)`, `.catch()` on the promise, sequential `for` loop with `await` elsewhere

Enable verbose suppression notes: `"intent": { "logSuppressions": true }` in config or use `--json-log` on diff.

## Config

Optional `.flow-sentinel.json`:

```json
{
  "ignore": ["**/dist/**"],
  "rules": { "L1": true },
  "loop": {
    "minCommits": 3,
    "windowDays": 7,
    "overlapThreshold": 0.5,
    "skipIfTestsChanged": true
  },
  "intent": {
    "enabled": true,
    "useCommitMessages": true,
    "logSuppressions": false
  }
}
```

## CI & editor

**GitHub Action** (in your consumer repo):

```yaml
- uses: your-org/flow-sentinel/flow-sentinel/action@v0.5.0
  # Or, if this folder is your repo root:
  - uses: your-org/flow-sentinel/action@v0.5.0
  with:
    base: main
```

**VS Code:** run task `flow-sentinel: diff HEAD` (see `.vscode/tasks.json`).

- [docs/fixtures.md](docs/fixtures.md) — fixture gallery  
- [docs/eslint-comparison.md](docs/eslint-comparison.md) — `npm run eslint-compare`

## Development

```bash
npm test          # vitest
npm run check     # tsc + tests
```

Golden fixtures in `fixtures/` — see `fixtures/README.md`.

## License

MIT — see [LICENSE](LICENSE).
