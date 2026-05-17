# Plan: Flow Sentinel v1

CEO review: 2026-05-17 | Mode: SELECTIVE EXPANSION  
Design: `~/.gstack/projects/clicodechecker/averyreef-main-design-20260517-100653.md`  
CEO plan: `~/.gstack/projects/clicodechecker/ceo-plans/2026-05-17-flow-sentinel.md`

## Approved v1 scope

| Layer | Deliverable |
|-------|-------------|
| Core CLI | `flow-sentinel diff <base>`, `--staged`, `--format human\|sarif`, exit codes 0/1/2 |
| Rules | R1 unreachable, R2 literal branches (intra-procedural CFG, TS/JS) |
| Loop | Git heuristics: ≥3 commits / 7d, same file, >50% hunk overlap, optional no-test-churn filter |
| Trust | `--explain` ASCII CFG; `flow-sentinel annotate <id> noise` |
| DX | `.vscode` problemMatcher; `docs/fixtures.md` gallery |
| Positioning | `docs/eslint-comparison.md` + script on fixtures |
| CI | GitHub Action + SARIF upload; npm `flow-sentinel` |
| Tests | Golden fixtures (3 flow + 1 loop if available) |

**Deferred:** R3–R4–R5, GitHub App, multi-lang, OpenAPI, perf, Cursor hook, LLM.

## Implementation phases (eng review — SCOPE_REDUCED sequencing)

| Phase | Deliverable | Ship criteria |
|-------|-------------|---------------|
| **1** | CLI + R1/R2 + vitest + human output + `fixtures/` | `npm test` green; 3 fixtures; dogfood on 1 real diff |
| **2** | Loop heuristics + `--explain` + `annotate` + SARIF | Loop fixture; deterministic finding IDs; sidecar noise file |
| **3** | GitHub Action + problemMatcher + `docs/` gallery + ESLint script | Action dry-run in CI; README demo |

## Eng decisions (locked)

| Topic | Decision |
|-------|----------|
| Tree-sitter | Native `tree-sitter` + `tree-sitter-typescript` |
| Diff parsing | `parse-diff` + `execa` → `git diff` |
| Finding IDs | Deterministic hash (`ruleId`, path, line, col, `ruleVersion`) |
| Tests | Vitest + temp git repos for integration tests |
| File cap | **None** (user accepted; monitor p99 in CI — add timeout TODO if >5s) |

## Package layout (single package, repo root)

```
package.json          # name: flow-sentinel, bin
tsconfig.json
vitest.config.ts
src/
  cli.ts              # commander entry
  commands/diff.ts
  commands/annotate.ts    # Phase 2
  errors.ts             # GitNotFoundError, ParseError, …
  types/finding.ts
  config.ts             # .flow-sentinel.json
  git/run-diff.ts
  git/loop-heuristics.ts  # Phase 2
  parse/treesitter.ts
  parse/diff-map.ts
  cfg/builder.ts
  rules/registry.ts
  rules/r1-unreachable.ts
  rules/r2-literal-branch.ts
  report/human.ts
  report/sarif.ts         # Phase 2
  report/explain.ts       # Phase 2
  annotate/store.ts       # Phase 2 — JSONL sidecar ~/.flow-sentinel/ or .git-adjacent
fixtures/               # golden before/after + expected.json
tests/                  # vitest + tmp git helpers
action/action.yml       # Phase 3
.github/workflows/ci.yml
.vscode/tasks.json      # Phase 3 — problemMatcher
docs/fixtures.md        # Phase 3
docs/eslint-comparison.md
scripts/eslint-compare.ts
```

## Architecture

```
                    ┌─────────────────┐
  git diff ────────►│ DiffSelector    │
                    └────────┬────────┘
                             ▼
                    ┌─────────────────┐
                    │ TreeSitterParse │──► parse error → exit 2 + stderr
                    └────────┬────────┘
                             ▼
                    ┌─────────────────┐
                    │ CfgBuilder      │ (intra-procedural, per touched fn)
                    └────────┬────────┘
              ┌──────────────┼──────────────┐
              ▼              ▼              ▼
         ┌────────┐    ┌──────────┐   ┌───────────┐
         │ R1 R2  │    │ LoopGit  │   │ Reporter  │
         │ rules  │    │ heuristic│   │ human/    │
         └────────┘    └──────────┘   │ sarif     │
              │              │       └─────┬─────┘
              └──────────────┴─────────────┘
                             ▼
                    findings + optional --explain
```

**Shadow paths (diff input):**

| Path | Behavior |
|------|----------|
| Happy | Valid diff → findings |
| Nil | No changes → exit 0, message "no changes" |
| Empty | Whitespace-only diff → exit 0 |
| Error | Not a repo / git missing → exit 2, named error |

## Error & Rescue Registry

| Codepath | Failure | Class | User sees | Exit |
|----------|---------|-------|-----------|------|
| `diff` | git not in PATH | `GitNotFoundError` | Install git | 2 |
| `diff` | invalid base ref | `InvalidRefError` | Unknown ref X | 2 |
| `diff` | parse TS/JS fail (one file) | `ParseError` | warn + skip file; continue others | partial run |
| `diff` | fatal (no git, no parseable files) | — | error | 2 |
| `diff` | findings | — | human/sarif list | 1 |
| `loop` | shallow clone | `InsufficientHistoryError` | warn, skip loop rules | 0 |
| Action | npm install fail | CI log | failed step | fail job |

No catch-all `Exception` handlers.

## Security (summary)

| Threat | Mitigation |
|--------|------------|
| Action token exfil | `permissions: contents:read` only; no write |
| Path traversal in diff | Resolve paths under repo root |
| SARIF injection | Escape user content in SARIF builder |
| Supply chain | Lock deps; `npm audit` in CI |

## Test plan (minimum)

- Per rule: happy + negative fixture
- Loop: synthetic 3-commit churn fixture
- CLI: exit codes 0/1/2 integration tests
- Action: dry-run on fixture repo in CI
- ESLint comparison: script outputs markdown table

## Observability (v1)

- `--json-log` optional structured stderr (level, ruleId, file, ms)
- CI: Action uploads SARIF to GitHub Security tab

## Deployment

1. Tag → GitHub Action builds → npm publish
2. Rollback: yank npm version + revert Action major tag
3. No DB migrations

## NOT in scope

LLM review, GitHub App, Python, OpenAPI, perf rules, Logic-Lens IR, R3–R5 in v1.

## What already exists

- gstack workspace scaffold only (AGENTS.md, README)
- No code to reuse

## Dream state delta

After v1: proven fixtures + 1 external solo dev. Gap to 12-month: multi-lang, R3–R5, App, <5% noise at scale.

## TODOS (deferred)

- R3 missing await (v1.0.1)
- R4 unreachable return (v1.0.1)
- R5 empty catch (optional rule)
- GitHub App PR comments
- Python grammar
- Cursor hook
- **Perf guard:** if uncapped runs exceed 5s on CI, add `--max-files` + warn (user declined cap in eng review)

## Test coverage diagram (Phase 1 focus)

```
CODE PATHS — Phase 1
[+] src/cli.ts → diff
  ├── parseArgs [--staged, --format]     [GAP] unit
  ├── git/run-diff.ts                    [GAP] tmp repo integration
  ├── parse/diff-map.ts                  [GAP] hunk → function map
  ├── parse/treesitter.ts                [GAP] happy, [GAP] ParseError
  ├── cfg/builder.ts                     [GAP] intra-procedural only
  ├── rules/r1-unreachable.ts            [GAP] fixture + negative
  ├── rules/r2-literal-branch.ts         [GAP] fixture + negative
  └── report/human.ts                    [GAP] exit 0 / 1

CLI USER FLOWS
[+] flow-sentinel diff main
  ├── [GAP] no changes → exit 0
  ├── [GAP] R1 finding → exit 1
  ├── [GAP] git missing → exit 2
  └── [GAP] invalid ref → exit 2

Phase 2+: loop-heuristics, sarif, explain, annotate  [GAP] per phase
Phase 3+: GitHub Action                             [GAP] workflow test / act

COVERAGE (Phase 1 target): 0/12 → ship at 12/12
```

Test plan artifact: `~/.gstack/projects/clicodechecker/averyreef-main-eng-review-test-plan-20260517.md`

## Worktree parallelization

| Lane | Work | Depends on |
|------|------|------------|
| A | Phase 1 core (`src/`, `fixtures/`, `tests/`) | — |
| B | Phase 2 (loop, sarif, explain, annotate) | Lane A merged |
| C | Phase 3 (`action/`, `.vscode/`, `docs/`) | Phase 1 npm bin exists |

Launch A first. B after `diff` stable. C can start Action YAML in parallel with late Phase 2 but merge after `flow-sentinel` publishes to npm.

## Implementation Tasks

- [ ] **T1 (P1, human: ~4h / CC: ~30min)** — Phase 1 scaffold — `package.json`, tsconfig strict, vitest, `src/errors.ts`, commander stub
  - Surfaced by: Architecture — module layout
  - Files: `package.json`, `tsconfig.json`, `vitest.config.ts`, `src/cli.ts`
  - Verify: `npm test` runs (empty pass)

- [ ] **T1b (P1 spike, human: ~2h / CC: ~20min)** — CFG spike — one function, `try/finally` + `return`, prove tree-sitter → CFG feasible
  - Surfaced by: Outside voice — T2 effort underestimated
  - Verify: spike test in `tests/cfg-spike.test.ts` passes

- [ ] **T2 (P1, human: ~1–2d / CC: ~45min)** — Pipeline — git diff → parse-diff → tree-sitter → CFG
  - Surfaced by: Architecture — data flow
  - Files: `src/git/run-diff.ts`, `src/parse/*`, `src/cfg/builder.ts`
  - Verify: unit test parses fixture file

- [ ] **T3 (P1, human: ~4h / CC: ~30min)** — R1 + R2 + human reporter + exit codes
  - Surfaced by: Test review — 12/12 Phase 1 gaps
  - Files: `src/rules/*`, `src/report/human.ts`, `fixtures/*`, `tests/*`
  - Verify: `npm test` + manual `node dist/cli.js diff HEAD~1`

- [ ] **T4 (P2, human: ~1d / CC: ~1h)** — Loop + explain + annotate + SARIF + finding hash IDs
  - Surfaced by: CEO cherry-picks + D3 finding IDs
  - Files: `src/git/loop-heuristics.ts`, `src/report/sarif.ts`, `src/annotate/store.ts`
  - Verify: loop fixture + annotate sidecar round-trip

- [ ] **T5 (P3, human: ~4h / CC: ~30min)** — Action + vscode + docs + eslint-compare script
  - Surfaced by: CEO cherry-picks
  - Files: `action/action.yml`, `.github/workflows/ci.yml`, `.vscode/*`, `docs/*`, `scripts/eslint-compare.ts`
  - Verify: CI green on push

## Failure modes (eng)

| Codepath | Failure | Test? | User sees? |
|----------|---------|-------|------------|
| diff | huge repo, no cap | [GAP] benchmark | slow/hang risk — monitor |
| annotate | ID drift on edit | [GAP] hash test | wrong noise tag |
| loop | false positive churn | [GAP] negative repo | noisy finding |

---

## GSTACK REVIEW REPORT

| Review | Trigger | Why | Runs | Status | Findings |
|--------|---------|-----|------|--------|----------|
| CEO Review | `/plan-ceo-review` | Scope & strategy | 1 | CLEAR | Selective expansion, 6 cherry-picks, R3–R4 deferred |
| Eng Review | `/plan-eng-review` | Architecture & tests (required) | 1 | CLEAR | Phased 1–2–3; 6 decisions; 12 Phase-1 test gaps |
| Codex Review | `/codex review` | Independent 2nd opinion | 0 | — | — |
| Design Review | `/plan-design-review` | UI/UX gaps | 0 | — | — |
| DX Review | `/plan-devex-review` | Developer experience | 0 | — | — |

- **UNRESOLVED:** 0
- **VERDICT:** CEO + ENG CLEARED — ready to implement Phase 1
