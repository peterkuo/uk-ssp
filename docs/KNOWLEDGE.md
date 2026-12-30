# uk-ssp Knowledge Base

## 🎯 Vision, Constitution & User Directives

- Build `uk-ssp` (`M19` Sickness Benefit) as a Day-1 zero-defect regional UK calculator covering the **6 April 2026 Employment Rights Act SSP reform** (Day-1 pay, LEL abolished, lower of 80% AWE or £123.25/wk) with a live side-by-side counterfactual against **2025/26 legacy rules** (£118.75/wk, £125/wk LEL, 3 waiting days).
- Keep all arithmetic 100% deterministic in exact integer British pence (`BigInt`), with HMRC `CEIL` rounding up to the next whole penny.

## 💡 Technical Truths & Trade-offs

- **HMRC CEIL Rounding**: Per Statutory Sick Pay (General) Regulations and GOV.UK / HMRC payroll rules, fractional pennies on `80% × AWE` (`ceil(awePence * 8000 / 10000)`) and total SSP (`ceil(weeklyRatePence * payableDays / qualifyingDaysPerWeek)`) are always rounded UP to the next whole penny. The exact 80% AWE crossover to the £123.25 flat rate is **£154.06/wk** (`ceil(15406 × 0.8) = 12325p`).
- **Multi-Year Timeline (`ruleSets`)**: Both `uk-ssp-2025` (`2025-04-06`..`2026-04-05`) and `uk-ssp-2026` (`2026-04-06`..`2027-04-05`) are resolved by `evaluationDate` via `calculator-kit`'s `selectRuleSetByDate`, while the DAG also computes the counterfactual pair unconditionally so the April 2026 Reform Gain is always exact in pence.
- **Zero Silent Clamping Boundary**: Exported helpers in `calc.js` (`normalizeStateRuntime`, `encodeScenarioHash`, `evaluateRuntimeWithDrafts`, `fmt*`) strictly throw or return invalid results on malformed inputs; corrupt `localStorage` recovery is strictly isolated inside `app.js`'s `createStrictStateSchema`.

## ⭐ Core Decisions & Pitfalls Solved

- Single-spell qualifying days model (`0..210` sick QDs, `1..7` QDs/wk) cleanly covers the full 28-week cap even for 7-day schedules (`28 × 7 = 196` payable days + `3` legacy waiting days = `199 ≤ 210`).
- Plain anchor fragments (`#section`) and pure unknown query hashes (`#x=1`) are both rejected as invalid scenario hashes to enforce strict R266 retraction without silent fallback.

## 📥 Recent Inbox

- `2026-12-30`: Initial v001 build scaffolded with 22 hand-calculated oracles, 12 R230 probes, and full hardened M06/M19 guardrails.
