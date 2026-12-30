# LAW-SPEC — `uk-ssp` (`UK · SSP` `2026`)

> **Truth-First Constitution (R274 r3 #3431 生效)**：
> 1. **沒有經過查核的真實知識規格，不開發。**（寫任何 `descriptor.json`、`calc.js`、`app.js` 或 Oracle 之前，必須先完成本文件並通過 R0 獨立雙核。）
> 2. **沒有確認真實依據的變動，不修改既有計算規則。**（凡例行巡檢或外界回報異動，必先走「變更核實閘門」確認是否為已生效修法；只要確認本文件不合現況，即使舊自動化測試全綠，App 也必須連動修改。）
> 3. **Oracle 必須獨立推導自一次官方法源**，禁止從 `descriptor.json` 或程式執行結果反推標準答案。

---

## 1. Metadata & Effective Window

- **App Slug**: `uk-ssp`
- **Primary Model / Region**: `M19` · `GB` (`timeZone`: `Europe/London`)
- **Active Law Window**: `2026-04-06` to `2027-04-05` (`reviewDue`: `2027-03-01`)
- **R0 Status**: `R0-VERIFIED` (Checked At: `2026-12-30`)
- **Rule pin**: GB.SSP.week@2026.04.06 (S1–S3, S5), GB.SSP.legacy@2025.04.06 (S4), GB.SSP.transition@2026.04.06 (S6). Regular qualifying patterns. Keep linked spells and continuing pre-reform recipients distinct. S7–S8 govern the calculation and rounding. Offline evidence SHA-256 (sections 2–3, UTF-8 LF through final content line): `8aa336741d08f0de01acf3a4150a02219489d6532fc61d0338e595b8b85ed0e1`.
- **Review**: Primary texts, applicability and worked results independently cross-checked for the stated scope. This confirms the specification only. Section 6 governs product differences.

---

## 2. Official Primary Sources（一次官方法源）

| # | Authority / Statute / Gazette | Effective Window | Status | Official URL |
|---|---|---|---|---|
| S1 | HMRC manual computation · relevant period, linking, payment and examples | 2026-04-06 onward | `in-force` | https://www.gov.uk/guidance/statutory-sick-pay-manually-calculate-your-employees-payments |
| S2 | GOV.UK employer entitlement and duration | 2026-04-06 onward | `in-force` | https://www.gov.uk/employers-sick-pay/entitlement |
| S3 | GOV.UK eligibility and exceptions | 2026-04-06 onward | `in-force` | https://www.gov.uk/employers-sick-pay/eligibility-and-form-ssp1 |
| S4 | HMRC 2025–26 thresholds, LEL and SSP tables | 2025-04-06 – 2026-04-05 | `in-force` | https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026 |
| S5 | HMRC 2026–27 SSP, part-week tables | 2026-04-06 onward | `in-force` | https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027 |
| S6 | HMRC · absences spanning the April switch | 2026-04-06 onward | `in-force` | https://www.gov.uk/guidance/sickness-absences-that-start-before-and-end-on-or-after-6-april-2026?hl=en-GB |
| S7 | Social Security Contributions and Benefits Act 1992, Part XI §§155,157 | 2026-04-06 consolidated | `in-force` | https://www.legislation.gov.uk/ukpga/1992/4/part/XI/2026-04-06/data.html |
| S8 | Statutory Sick Pay (General) Regulations 1982, reg. 11 | 2026-04-06 consolidated | `in-force` | https://www.legislation.gov.uk/uksi/1982/894/body/2026-04-06/data.html |

---

## 3. Statutory Parameters, Tables & Calculation Semantics

### 3.1 Parameters & Thresholds
The ordinary new-claim rate from 6 April 2026 is the smaller of £123.25 and 80% of average weekly earnings (AWE). There is no earnings floor and no waiting day. Maximum 28 weeks. For the prior-year comparison the lower earnings limit was £125 and the flat rate £118.75. In a fresh qualifying legacy spell of at least four consecutive calendar days the first three qualifying days normally went unpaid (S1–S6).

Flat-rate weekly payments in GBP by qualifying days per week (QD), for 1 through QD payable days (S4, S5).

| QD | 2026–27 | 2025–26 |
|---|---|---|
| 1 | 123.25 | 118.75 |
| 2 | 61.63, 123.25 | 59.38, 118.75 |
| 3 | 41.09, 82.17, 123.25 | 39.59, 79.17, 118.75 |
| 4 | 30.82, 61.63, 92.44, 123.25 | 29.69, 59.38, 89.07, 118.75 |
| 5 | 24.65, 49.30, 73.95, 98.60, 123.25 | 23.75, 47.50, 71.25, 95, 118.75 |
| 6 | 20.55, 41.09, 61.63, 82.17, 102.71, 123.25 | 19.80, 39.59, 59.38, 79.17, 98.96, 118.75 |
| 7 | 17.61, 35.22, 52.83, 70.43, 88.04, 105.65, 123.25 | 16.97, 33.93, 50.90, 67.86, 84.83, 101.79, 118.75 |

### 3.2 Formula, Calculation Order & Statutory Rounding
S1. Use relevant NIC earnings, normally eight weeks ending at the last normal payday before illness. Retain unrounded AWE. Use actual qualifying days missed, not elapsed calendar days. Under S7–S8, for a single payment at one rate and one QD pattern divide the applicable rate by QD and multiply by payable days before upward penny rounding. For four days out of six the explicit S5 table and unrounded calculation agree. S1 example 2 uses a shortened daily number and gives a penny less. The statutory rule takes priority. For two weeks each with two of six days payable at the ceiling, one payment gives £82.17 while two separate payments give 2 × £41.09 = £82.18.
- **Statutory Rules vs Local Conventions / Product Assumptions**. Only one payment at a fixed rate and denominator is estimated. Enter payments separately. Restrict AWE to exactly representable whole pence, never round fractional pence in an actual entitlement calculation. Exclude linked and transitional spells. It cannot reconstruct a changing rota. Amounts are gross, not take-home pay. Do not add an occupational payment covering the same liability twice.

### 3.3 Eligibility, Exceptions & Exclusions
S2–S3. Employees must have started contractual work, miss a full working day due to sickness and satisfy notification and evidence rules. Screen maternity, prior exhaustion, strike, custody and recent ESA separately. Link absences up to 56 days apart. Use the first spell for qualification and observe the three-year linked series limit.
- S6. No back payment for pre-reform waiting days. For protected employees already receiving SSP and still absent at the switch with AWE £125–£154.05, use the new flat amount until return or exhaustion. Subsequent absence, even linked, loses that protection. Separately check low earners continuously absent since on or before 21 September 2025.

---

## 4. Independent Ground-Truth Spot Checks（3–5 筆獨立手算官方算例）

> Derived directly from Section 2–3 primary statutory text BEFORE coding:

1. **Case 1 (First day, low earner)**: New May 2026 absence, AWE £100, five QD → £100 × 0.80 ÷ 5 = **£16** (S1).
2. **Case 2 (Capped part-week)**: £185 AWE → min(148,123.25) × 4/6 = 82.1666… → **£82.17** (S5).
3. **Case 3 (Earnings limb)**: £145 × 0.8 = £116 → 2/4 × £116 = **£58** (S1).
4. **Case 4 (Limit)**: 29 full weeks at £200 AWE with no history → 28 × £123.25 = **£3,451** (S2).
5. **Case 5 (Protected continuing spell)**: £140 AWE, receiving SSP through the switch. One protected full week → **£123.25**. After returning then becoming sick again, £140 × 0.8 = **£112** (S6). Only the fresh £112 branch is within the product scope. The protected branch is an exclusion check.

---

## 5. Uncertainties & Open Questions
- None.

---

## 6. Change Verification Gate Log（既有 App 變更核實紀錄）

| Date | Reported Change | Classification | Primary Evidence | Action Taken |
|---|---|---|---|---|
| 2026-12-30 | 2026 rate and protection | `verified-enacted-in-force` | S1–S6 | Separate the continuing and fresh spell paths. |
| 2026-12-30 | One-penny discrepancy in guidance | `misread-or-false-alarm` | S1 vs S5, S7–S8 | Reg. 11 supports £82.17 for a single payment. Independent review matched all 56 table entries and the in-scope cases. |

> Allowed classifications: `verified-enacted-in-force`（更新規格→Oracle→程式）｜`enacted-future-scheduled`（建未來版本規則集，不動現行）｜`draft-or-announcement`（僅追蹤，不改現行）｜`misread-or-false-alarm`（記誤判原因，維持原程式）｜`implementation-bug`（依已確認規格修程式）｜`insufficient-evidence`（暫緩變更，交叉查核）。
