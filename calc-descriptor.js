'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "uk-ssp",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "D",
    "E"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "GB",
    "jurisdiction": "GB-National",
    "taxYear": 2026,
    "effectiveFrom": "2026-04-06",
    "effectiveTo": "2027-04-05",
    "reviewDue": "2027-04-06",
    "authority": "UK Government (GOV.UK / DWP / HMRC) — Employment Rights Act (SSP Reform effective 6 April 2026), Social Security Contributions and Benefits Act 1992 ss. 151–163, and Statutory Sick Pay (General) Regulations",
    "officialUrl": "https://www.gov.uk/statutory-sick-pay",
    "checkedAt": "2026-12-30",
    "timeZone": "Europe/London",
    "sources": [
      "GOV.UK Statutory Sick Pay (2026/27, effective 6 April 2026 under the Employment Rights Act): flat weekly rate £123.25/wk (up from £118.75/wk in 2025/26); weekly SSP is the lower of £123.25 or 80% of Average Weekly Earnings (AWE) (exact crossover at £154.0625/wk); 3 unpaid waiting days abolished (Day-1 entitlement); Lower Earnings Limit (LEL) abolished so all eligible employees qualify regardless of earnings; maximum duration 28 weeks.",
      "GOV.UK Statutory Sick Pay (2025/26 legacy, 6 April 2025 – 5 April 2026): flat weekly rate £118.75/wk, Lower Earnings Limit (LEL) £125.00/wk (AWE < £125.00 = £0.00), requires a Period of Incapacity for Work (PIW) of at least 4 consecutive calendar days with 3 unpaid waiting days (SSP payable from the 4th qualifying day), maximum duration 28 weeks.",
      "SSCBA 1992 s. 157 & Statutory Sick Pay (General) Regulations Reg. 11: payment-period SSP retains exact rational precision (min(4 × AWE, 5 × flatRate) × payableDays / (5 × qualifyingDaysPerWeek)) and applies a single statutory CEIL (round up to the next whole penny) at the payment-period total — no premature penny rounding of 80% AWE before multiplying by payable days.",
      "HMRC PAYE, Occupational Sick Pay & Transitional Rules disclosure: SSP is taxable earnings subject to Income Tax and Class 1 National Insurance via PAYE if total pay exceeds personal thresholds; contractual / occupational company sick pay offsets statutory SSP; spells straddling 6 April 2026 are subject to HMRC transitional rules."
    ],
    "exclusions": [
      "Informational local estimate for UK Statutory Sick Pay (2026/27 post-reform and 2025/26 pre-reform comparison) only — does not replace official GOV.UK / HMRC payroll calculations or formal employment advice.",
      "Excludes linked Periods of Incapacity for Work (PIWs) across separate spells within 56 days, spells straddling 6 April 2026 (subject to HMRC transitional rules), non-qualifying calendar days (note: 2025/26 PIW requires >= 4 consecutive calendar days), PAYE Income Tax / Class 1 NIC withholding computation, and contractual company sick pay scheme top-up rules."
    ],
    "assumptions": [
      "All monetary values are calculated 100% in exact integer British pence (1 GBP = 100p, BigInt, zero floating-point), retaining full rational precision for 80% AWE (exact crossover £154.0625/wk) and applying a single HMRC CEIL (rounded up to the next whole penny) at the payment-period total.",
      "Sick qualifying days entered represent qualifying working days (scheduled workdays) missed within a single continuous spell of sickness; under 2026/27 rules Day 1 is payable (0 waiting days), whereas under 2025/26 rules the first 3 qualifying days are unpaid waiting days.",
      "Maximum payable duration is 28 weeks (28 × qualifyingDaysPerWeek payable qualifying days)."
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "ruleSets": [
    {
      "id": "uk-ssp-2025",
      "from": "2025-04-06",
      "toExclusive": "2026-04-06",
      "paramsRef": "uk2025"
    },
    {
      "id": "uk-ssp-2026",
      "from": "2026-04-06",
      "toExclusive": "2027-04-06",
      "paramsRef": "uk2026"
    }
  ],
  "format": {
    "currency": "GBP",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "CEIL"
  },
  "inputs": [
    {
      "id": "aweGbp",
      "type": "money",
      "min": "0",
      "max": "10000000",
      "default": "450.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "qualifyingDaysPerWeek",
      "type": "integer",
      "min": "1",
      "max": "7",
      "default": "5",
      "privacy": "private",
      "required": true
    },
    {
      "id": "sickQualifyingDays",
      "type": "integer",
      "min": "0",
      "max": "210",
      "default": "10",
      "privacy": "private",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "full-time-2wk",
      "kind": "synthetic",
      "values": {
        "aweGbp": "450.00",
        "qualifyingDaysPerWeek": "5",
        "sickQualifyingDays": "10"
      }
    },
    {
      "id": "part-time-80pct",
      "kind": "official",
      "values": {
        "aweGbp": "110.00",
        "qualifyingDaysPerWeek": "3",
        "sickQualifyingDays": "6"
      }
    },
    {
      "id": "short-3day",
      "kind": "official",
      "values": {
        "aweGbp": "500.00",
        "qualifyingDaysPerWeek": "5",
        "sickQualifyingDays": "3"
      }
    },
    {
      "id": "max-28wk",
      "kind": "official",
      "values": {
        "aweGbp": "600.00",
        "qualifyingDaysPerWeek": "5",
        "sickQualifyingDays": "140"
      }
    }
  ],
  "params": {
    "uk2026": {
      "isReform": "1",
      "flatWeeklyRatePence": "12325",
      "lelPence": "0",
      "waitingDays": "0",
      "aweRateBps": "8000",
      "maxWeeks": "28",
      "maxAwePence": "10000000",
      "minQdsPerWeek": "1",
      "maxQdsPerWeek": "7",
      "minSickDays": "0",
      "maxSickDays": "210",
      "ref2026FlatPence": "12325",
      "ref2026AweBps": "8000",
      "ref2025FlatPence": "11875",
      "ref2025LelPence": "12500",
      "ref2025WaitingDays": "3"
    },
    "uk2025": {
      "isReform": "0",
      "flatWeeklyRatePence": "11875",
      "lelPence": "12500",
      "waitingDays": "3",
      "aweRateBps": "0",
      "maxWeeks": "28",
      "maxAwePence": "10000000",
      "minQdsPerWeek": "1",
      "maxQdsPerWeek": "7",
      "minSickDays": "0",
      "maxSickDays": "210",
      "ref2026FlatPence": "12325",
      "ref2026AweBps": "8000",
      "ref2025FlatPence": "11875",
      "ref2025LelPence": "12500",
      "ref2025WaitingDays": "3"
    }
  },
  "nodes": [
    {
      "id": "checkedAwePence",
      "op": "round.clamp",
      "args": [
        "$in.aweGbp"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxAwePence",
      "errorField": "aweGbp"
    },
    {
      "id": "checkedQualifyingDaysPerWeek",
      "op": "round.clamp",
      "args": [
        "$in.qualifyingDaysPerWeek"
      ],
      "hardMin": "$p.minQdsPerWeek",
      "hardMax": "$p.maxQdsPerWeek",
      "errorField": "qualifyingDaysPerWeek"
    },
    {
      "id": "checkedSickQualifyingDays",
      "op": "round.clamp",
      "args": [
        "$in.sickQualifyingDays"
      ],
      "hardMin": "$p.minSickDays",
      "hardMax": "$p.maxSickDays",
      "errorField": "sickQualifyingDays"
    },
    {
      "id": "maxPayableDays",
      "op": "math.mul",
      "args": [
        "$p.maxWeeks",
        "$n.checkedQualifyingDaysPerWeek"
      ]
    },
    {
      "id": "awe4x",
      "op": "math.mul",
      "args": [
        "$n.checkedAwePence",
        {
          "int": "4"
        }
      ]
    },
    {
      "id": "flat2026x5",
      "op": "math.mul",
      "args": [
        "$p.ref2026FlatPence",
        {
          "int": "5"
        }
      ]
    },
    {
      "id": "ssp2026WeeklyNum5",
      "op": "math.min",
      "args": [
        "$n.awe4x",
        "$n.flat2026x5"
      ]
    },
    {
      "id": "totalDenom5",
      "op": "math.mul",
      "args": [
        {
          "int": "5"
        },
        "$n.checkedQualifyingDaysPerWeek"
      ]
    },
    {
      "id": "awe80Pence",
      "op": "math.divRound",
      "args": [
        "$n.awe4x",
        {
          "int": "5"
        }
      ],
      "rounding": "CEIL"
    },
    {
      "id": "ssp2026WeeklyRatePence",
      "op": "math.divRound",
      "args": [
        "$n.ssp2026WeeklyNum5",
        {
          "int": "5"
        }
      ],
      "rounding": "CEIL"
    },
    {
      "id": "ssp2026Uses80Pct",
      "op": "logic.lt",
      "args": [
        "$n.awe4x",
        "$n.flat2026x5"
      ]
    },
    {
      "id": "ssp2026HasEarnings",
      "op": "logic.gt",
      "args": [
        "$n.checkedAwePence",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "ssp2026HasSickDays",
      "op": "logic.gt",
      "args": [
        "$n.checkedSickQualifyingDays",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "ssp2026Eligible",
      "op": "logic.and",
      "args": [
        "$n.ssp2026HasEarnings",
        "$n.ssp2026HasSickDays"
      ]
    },
    {
      "id": "ssp2026PayableDaysRaw",
      "op": "math.min",
      "args": [
        "$n.checkedSickQualifyingDays",
        "$n.maxPayableDays"
      ]
    },
    {
      "id": "ssp2026PayableDays",
      "op": "logic.if",
      "args": [
        "$n.ssp2026Eligible",
        "$n.ssp2026PayableDaysRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "ssp2026Over28Raw",
      "op": "logic.gt",
      "args": [
        "$n.checkedSickQualifyingDays",
        "$n.maxPayableDays"
      ]
    },
    {
      "id": "ssp2026CappedAt28Weeks",
      "op": "logic.and",
      "args": [
        "$n.ssp2026Eligible",
        "$n.ssp2026Over28Raw"
      ]
    },
    {
      "id": "ssp2026DailyRatePence",
      "op": "math.divRound",
      "args": [
        "$n.ssp2026WeeklyNum5",
        "$n.totalDenom5"
      ],
      "rounding": "CEIL"
    },
    {
      "id": "ssp2026TotalPence",
      "op": "math.mulDivRound",
      "args": [
        "$n.ssp2026WeeklyNum5",
        "$n.ssp2026PayableDays",
        "$n.totalDenom5"
      ],
      "rounding": "CEIL"
    },
    {
      "id": "ssp2025MeetsLel",
      "op": "logic.gte",
      "args": [
        "$n.checkedAwePence",
        "$p.ref2025LelPence"
      ]
    },
    {
      "id": "ssp2025BlockedByLel",
      "op": "logic.not",
      "args": [
        "$n.ssp2025MeetsLel"
      ]
    },
    {
      "id": "ssp2025WaitingDaysApplied",
      "op": "math.min",
      "args": [
        "$n.checkedSickQualifyingDays",
        "$p.ref2025WaitingDays"
      ]
    },
    {
      "id": "ssp2025AfterWait",
      "op": "math.sub",
      "args": [
        "$n.checkedSickQualifyingDays",
        "$n.ssp2025WaitingDaysApplied"
      ]
    },
    {
      "id": "ssp2025HasPayableAfterWait",
      "op": "logic.gt",
      "args": [
        "$n.ssp2025AfterWait",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "ssp2025BlockedByWaiting",
      "op": "logic.not",
      "args": [
        "$n.ssp2025HasPayableAfterWait"
      ]
    },
    {
      "id": "ssp2025Eligible",
      "op": "logic.and",
      "args": [
        "$n.ssp2025MeetsLel",
        "$n.ssp2025HasPayableAfterWait"
      ]
    },
    {
      "id": "ssp2025PayableDaysCapped",
      "op": "math.min",
      "args": [
        "$n.ssp2025AfterWait",
        "$n.maxPayableDays"
      ]
    },
    {
      "id": "ssp2025PayableDays",
      "op": "logic.if",
      "args": [
        "$n.ssp2025Eligible",
        "$n.ssp2025PayableDaysCapped",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "ssp2025Over28Raw",
      "op": "logic.gt",
      "args": [
        "$n.ssp2025AfterWait",
        "$n.maxPayableDays"
      ]
    },
    {
      "id": "ssp2025CappedAt28Weeks",
      "op": "logic.and",
      "args": [
        "$n.ssp2025Eligible",
        "$n.ssp2025Over28Raw"
      ]
    },
    {
      "id": "ssp2025WeeklyRatePence",
      "op": "logic.if",
      "args": [
        "$n.ssp2025MeetsLel",
        "$p.ref2025FlatPence",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "ssp2025DailyRatePence",
      "op": "math.divRound",
      "args": [
        "$n.ssp2025WeeklyRatePence",
        "$n.checkedQualifyingDaysPerWeek"
      ],
      "rounding": "CEIL"
    },
    {
      "id": "ssp2025TotalPence",
      "op": "math.mulDivRound",
      "args": [
        "$n.ssp2025WeeklyRatePence",
        "$n.ssp2025PayableDays",
        "$n.checkedQualifyingDaysPerWeek"
      ],
      "rounding": "CEIL"
    },
    {
      "id": "isReformRule",
      "op": "logic.eq",
      "args": [
        "$p.isReform",
        {
          "int": "1"
        }
      ]
    },
    {
      "id": "isLegacyRule",
      "op": "logic.not",
      "args": [
        "$n.isReformRule"
      ]
    },
    {
      "id": "eligible",
      "op": "logic.if",
      "args": [
        "$n.isReformRule",
        "$n.ssp2026Eligible",
        "$n.ssp2025Eligible"
      ]
    },
    {
      "id": "waitingDaysApplied",
      "op": "logic.if",
      "args": [
        "$n.isReformRule",
        {
          "int": "0"
        },
        "$n.ssp2025WaitingDaysApplied"
      ]
    },
    {
      "id": "payableQualifyingDays",
      "op": "logic.if",
      "args": [
        "$n.isReformRule",
        "$n.ssp2026PayableDays",
        "$n.ssp2025PayableDays"
      ]
    },
    {
      "id": "cappedAt28Weeks",
      "op": "logic.if",
      "args": [
        "$n.isReformRule",
        "$n.ssp2026CappedAt28Weeks",
        "$n.ssp2025CappedAt28Weeks"
      ]
    },
    {
      "id": "weeklyRatePence",
      "op": "logic.if",
      "args": [
        "$n.isReformRule",
        "$n.ssp2026WeeklyRatePence",
        "$n.ssp2025WeeklyRatePence"
      ]
    },
    {
      "id": "dailyRatePence",
      "op": "logic.if",
      "args": [
        "$n.isReformRule",
        "$n.ssp2026DailyRatePence",
        "$n.ssp2025DailyRatePence"
      ]
    },
    {
      "id": "totalSspPence",
      "op": "logic.if",
      "args": [
        "$n.isReformRule",
        "$n.ssp2026TotalPence",
        "$n.ssp2025TotalPence"
      ]
    },
    {
      "id": "uses80PercentAwe",
      "op": "logic.and",
      "args": [
        "$n.isReformRule",
        "$n.ssp2026Uses80Pct"
      ]
    },
    {
      "id": "blockedByLel",
      "op": "logic.and",
      "args": [
        "$n.isLegacyRule",
        "$n.ssp2025BlockedByLel"
      ]
    },
    {
      "id": "blockedByWaitingDays",
      "op": "logic.and",
      "args": [
        "$n.isLegacyRule",
        "$n.ssp2025BlockedByWaiting"
      ]
    },
    {
      "id": "reformGainPence",
      "op": "math.sub",
      "args": [
        "$n.ssp2026TotalPence",
        "$n.ssp2025TotalPence"
      ]
    },
    {
      "id": "reformGainDays",
      "op": "math.sub",
      "args": [
        "$n.ssp2026PayableDays",
        "$n.ssp2025PayableDays"
      ]
    }
  ],
  "outputs": [
    {
      "id": "checkedAwePence",
      "ref": "$n.checkedAwePence",
      "type": "money"
    },
    {
      "id": "checkedQualifyingDaysPerWeek",
      "ref": "$n.checkedQualifyingDaysPerWeek",
      "type": "integer"
    },
    {
      "id": "checkedSickQualifyingDays",
      "ref": "$n.checkedSickQualifyingDays",
      "type": "integer"
    },
    {
      "id": "maxPayableDays",
      "ref": "$n.maxPayableDays",
      "type": "integer"
    },
    {
      "id": "awe80Pence",
      "ref": "$n.awe80Pence",
      "type": "money"
    },
    {
      "id": "isReformRule",
      "ref": "$n.isReformRule",
      "type": "boolean"
    },
    {
      "id": "eligible",
      "ref": "$n.eligible",
      "type": "boolean"
    },
    {
      "id": "waitingDaysApplied",
      "ref": "$n.waitingDaysApplied",
      "type": "integer"
    },
    {
      "id": "payableQualifyingDays",
      "ref": "$n.payableQualifyingDays",
      "type": "integer"
    },
    {
      "id": "cappedAt28Weeks",
      "ref": "$n.cappedAt28Weeks",
      "type": "boolean"
    },
    {
      "id": "weeklyRatePence",
      "ref": "$n.weeklyRatePence",
      "type": "money"
    },
    {
      "id": "dailyRatePence",
      "ref": "$n.dailyRatePence",
      "type": "money"
    },
    {
      "id": "totalSspPence",
      "ref": "$n.totalSspPence",
      "type": "money"
    },
    {
      "id": "uses80PercentAwe",
      "ref": "$n.uses80PercentAwe",
      "type": "boolean"
    },
    {
      "id": "blockedByLel",
      "ref": "$n.blockedByLel",
      "type": "boolean"
    },
    {
      "id": "blockedByWaitingDays",
      "ref": "$n.blockedByWaitingDays",
      "type": "boolean"
    },
    {
      "id": "ssp2026Eligible",
      "ref": "$n.ssp2026Eligible",
      "type": "boolean"
    },
    {
      "id": "ssp2026Uses80Pct",
      "ref": "$n.ssp2026Uses80Pct",
      "type": "boolean"
    },
    {
      "id": "ssp2026WeeklyRatePence",
      "ref": "$n.ssp2026WeeklyRatePence",
      "type": "money"
    },
    {
      "id": "ssp2026DailyRatePence",
      "ref": "$n.ssp2026DailyRatePence",
      "type": "money"
    },
    {
      "id": "ssp2026PayableDays",
      "ref": "$n.ssp2026PayableDays",
      "type": "integer"
    },
    {
      "id": "ssp2026TotalPence",
      "ref": "$n.ssp2026TotalPence",
      "type": "money"
    },
    {
      "id": "ssp2025Eligible",
      "ref": "$n.ssp2025Eligible",
      "type": "boolean"
    },
    {
      "id": "ssp2025BlockedByLel",
      "ref": "$n.ssp2025BlockedByLel",
      "type": "boolean"
    },
    {
      "id": "ssp2025BlockedByWaiting",
      "ref": "$n.ssp2025BlockedByWaiting",
      "type": "boolean"
    },
    {
      "id": "ssp2025WeeklyRatePence",
      "ref": "$n.ssp2025WeeklyRatePence",
      "type": "money"
    },
    {
      "id": "ssp2025DailyRatePence",
      "ref": "$n.ssp2025DailyRatePence",
      "type": "money"
    },
    {
      "id": "ssp2025PayableDays",
      "ref": "$n.ssp2025PayableDays",
      "type": "integer"
    },
    {
      "id": "ssp2025TotalPence",
      "ref": "$n.ssp2025TotalPence",
      "type": "money"
    },
    {
      "id": "reformGainPence",
      "ref": "$n.reformGainPence",
      "type": "money"
    },
    {
      "id": "reformGainDays",
      "ref": "$n.reformGainDays",
      "type": "integer"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "totalSspPence",
          "weeklyRatePence",
          "dailyRatePence",
          "payableQualifyingDays"
        ]
      },
      {
        "type": "compare"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "result",
      "input",
      "detail"
    ]
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "UK-SSP-01-2026-DEFAULT-FULLTIME-2WK",
      "UK-SSP-02-2026-DAY1-SINGLE-DAY",
      "UK-SSP-03-2026-SHORT-3DAY-NO-WAIT",
      "UK-SSP-04-2026-PARTTIME-80PCT-BELOW-LEL",
      "UK-SSP-05-2026-AWE-80PCT-CEIL-PENNY",
      "UK-SSP-06-2026-CROSSOVER-BELOW-154-05",
      "UK-SSP-07-2026-CROSSOVER-EXACT-154-06-CEIL",
      "UK-SSP-08-2026-CROSSOVER-ABOVE-154-07",
      "UK-SSP-09-2026-3QD-DAILY-CEIL-1DAY",
      "UK-SSP-10-2026-3QD-DAILY-CEIL-2DAYS",
      "UK-SSP-11-2026-3QD-FULL-WEEK-EXACT",
      "UK-SSP-12-2026-7QD-DAILY-CEIL-1DAY",
      "UK-SSP-13-2026-1QD-FULL-WEEKLY-RATE",
      "UK-SSP-14-2026-MAX-28WK-5QD-140DAYS",
      "UK-SSP-15-2026-OVER-28WK-CAPPED-150DAYS",
      "UK-SSP-16-2026-ZERO-AWE",
      "UK-SSP-17-2026-ZERO-SICK-DAYS",
      "UK-SSP-18-2025-LEGACY-DEFAULT-2WK",
      "UK-SSP-19-2025-LEGACY-LEL-BELOW-124-99",
      "UK-SSP-20-2025-LEGACY-LEL-EXACT-125-00",
      "UK-SSP-21-2025-LEGACY-WAITING-3DAYS-ZERO",
      "UK-SSP-22-2025-LEGACY-DAY4-FIRST-PAID-DAY",
      "UK-SSP-23-2026-RATIONAL-PRECISION-100-03-3QD-2DAYS",
      "UK-SSP-24-2026-RATIONAL-PRECISION-100-03-5QD-10DAYS"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
