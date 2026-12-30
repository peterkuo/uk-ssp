# UK Statutory Sick Pay (SSP) Calculator (`uk-ssp`)

Single-page offline calculator for **UK Statutory Sick Pay (SSP)** covering the **6 April 2026 Employment Rights Act Reform** (`2026/27`) alongside a live counterfactual comparison against **2025/26 legacy rules**.

## Statutory Scope

- **2026/27 Reform (`uk-ssp-2026`, 6 April 2026 – 5 April 2027)**:
  - **Day-1 entitlement**: 3 unpaid waiting days abolished (`0` waiting days).
  - **Lower Earnings Limit (LEL) abolished**: all eligible employees qualify regardless of earnings.
  - **Weekly rate**: lower of **`£123.25/wk`** or **`80% × Average Weekly Earnings (AWE)`**, with HMRC **CEIL** rounding (fractional pennies rounded up to the next whole penny).
  - **Daily rate & duration cap**: `weeklyRate / qualifyingDaysPerWeek` (`1–7`, default `5`), maximum **`28` weeks** (`28 × qualifyingDaysPerWeek` payable qualifying days).
- **2025/26 Legacy (`uk-ssp-2025`, 6 April 2025 – 5 April 2026)**:
  - **`£118.75/wk`** flat rate, **`£125.00/wk` LEL** (AWE below £125 pays £0), **`3` unpaid waiting days** (paid from Day 4), maximum **`28` weeks**.
- **Tax & Offset Disclosure**:
  - SSP is taxable earnings via PAYE (Income Tax & Class 1 NIC apply if total pay exceeds personal thresholds).
  - Contractual / occupational company sick pay offsets statutory SSP.

## Architecture & Verification

- Pure deterministic BigInt pence DAG in [descriptor.json](tools/calculator-kit/descriptor.json) + [calc.js](calc.js) (100% offline, default-deny Share privacy).
- Run tests: `node --test tools/verify.mjs`
- Run preview: `node tools/preview.mjs`
- Rebuild offline bundle: `node tools/offline.mjs`

## License

MIT License — © 2026 TaiOne.
