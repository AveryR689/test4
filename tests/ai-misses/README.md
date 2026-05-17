# AI review misses — calibration corpus

Bug patterns that often pass informal AI code review. Each sample maps to a flow-sentinel rule where supported.

## Rules (v0.4.0)

| Rule | What it catches |
|------|-----------------|
| **R3** | `eval()`, `new Function()` |
| **R4** | Hardcoded secrets (Stripe, AWS, GitHub, Slack, private keys) |
| **R5** | `*Sync` / blocking calls inside `async` functions |
| **R6** | Empty `catch` blocks |
| **R7** | SQL string concatenation with variables |
| **R8** | `fetch` / `axios` without `await` in `async` |
| **R9** | `innerHTML`, `dangerouslySetInnerHTML`, `document.write` |
| **R10** | Prototype pollution (`Object.keys` merge, `Object.assign`) |
| **R11** | TOCTOU: check → `await` → mutate shared state |

Plus **R1**, **R2**, **L1** from the core engine.

## Sample index

| ID | File | Rule | Status |
|----|------|------|--------|
| 01 | `01-async-blocking-requests.py` | PY1 | Detected |
| 02 | `02-hardcoded-credentials.js` | R4 | Detected |
| 03 | `03-buffer-overflow-strcpy.cpp` | CPP1 | Detected |
| 04 | `04-missing-auth-gate.py` | PY2 | Detected |
| 05 | `05-eval-json-config.ts` | R3 | Detected |
| 06 | `06-async-readfilesync.ts` | R5 | Detected |
| 07 | `07-empty-catch.ts` | R6 | Detected |
| 08 | `08-sql-concat.ts` | R7 | Detected |
| 09 | `09-floating-promise.ts` | R8 | Detected |
| 10 | `10-unsafe-innerhtml.ts` | R9 | Detected |
| 11 | `11-race-double-check.ts` | R11 | Detected |
| 12 | `12-prototype-pollution.ts` | R10 | Detected |

## Run

```bash
npm test -- tests/ai-misses tests/rules-r3-r8
```

## Disable rules

```json
{
  "rules": { "R4": false, "R8": false }
}
```
