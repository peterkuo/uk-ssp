'use strict';

// Single-source-of-truth adapter delegating all UK Statutory Sick Pay (SSP)
// 2026/27 Employment Rights Act Reform (6 April 2026: Day-1 pay, LEL abolished,
// min(80% AWE, £123.25/wk) with HMRC CEIL rounding) and 2025/26 Legacy comparison
// (£118.75/wk, £125/wk LEL, 3 unpaid waiting days) exact pence BigInt calculations
// to calculator-kit + descriptor.
const UkSspCalc = (() => {
const isNodeCjs = typeof module !== 'undefined' && typeof require === 'function';
const CK = isNodeCjs
  ? require('./calc-kit.js')
  : (typeof CalculatorKit !== 'undefined' ? CalculatorKit : null);
const DESCRIPTOR = isNodeCjs
  ? require('./calc-descriptor.js')
  : (typeof CalculatorDescriptor !== 'undefined' ? CalculatorDescriptor : null);

if (!CK || !DESCRIPTOR) {
  throw new Error('CalculatorKit runtime and CalculatorDescriptor must be loaded before calc.js');
}

const kitEngine = CK.createCalculatorEngine(DESCRIPTOR);
const UK_2026 = DESCRIPTOR.params.uk2026;
const UK_2025 = DESCRIPTOR.params.uk2025;

const LAW_META = Object.freeze({
  region: 'GB',
  jurisdiction: DESCRIPTOR.LAW_META.jurisdiction,
  taxYear: Number(DESCRIPTOR.LAW_META.taxYear),
  effectiveFrom: DESCRIPTOR.LAW_META.effectiveFrom,
  effectiveTo: DESCRIPTOR.LAW_META.effectiveTo,
  reviewDue: DESCRIPTOR.LAW_META.reviewDue,
  timeZone: DESCRIPTOR.LAW_META.timeZone,
  authority: DESCRIPTOR.LAW_META.authority,
  officialUrl: DESCRIPTOR.LAW_META.officialUrl
});

function isLawReviewDue(now = new Date()) {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new TypeError('isLawReviewDue requires a valid Date');
  }
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: LAW_META.timeZone || 'Europe/London',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(now).map(p => [p.type, p.value])
  );
  const localDay = Number(`${parts.year}${parts.month}${parts.day}`);
  return localDay >= Number(LAW_META.reviewDue.replaceAll('-', ''));
}

const FLAT_RATE_2026_PENCE = Number(UK_2026.flatWeeklyRatePence); // 12325 (£123.25)
const FLAT_RATE_2025_PENCE = Number(UK_2025.flatWeeklyRatePence); // 11875 (£118.75)
const LEL_2025_PENCE = Number(UK_2025.lelPence); // 12500 (£125.00)
const CROSSOVER_AWE_2026_PENCE = 15406; // £154.06 -> ceil(15406*0.8) = 12325p = £123.25
const MAX_WEEKS = Number(UK_2026.maxWeeks); // 28
const MAX_AWE_PENCE = Number(UK_2026.maxAwePence); // 10000000 (£100,000.00/wk)
const MIN_QDS_PER_WEEK = Number(UK_2026.minQdsPerWeek); // 1
const MAX_QDS_PER_WEEK = Number(UK_2026.maxQdsPerWeek); // 7
const MIN_SICK_DAYS = Number(UK_2026.minSickDays); // 0
const MAX_SICK_DAYS = Number(UK_2026.maxSickDays); // 210
const VALID_TAX_YEARS = Object.freeze(['2026', '2025']);
const DEFAULT_EVALUATION_DATE_2026 = '2026-12-30';
const DEFAULT_EVALUATION_DATE_2025 = '2025-12-30';

const RUNTIME_STATE_ALLOWED_KEYS = Object.freeze([
  'taxYear',
  'awePence',
  'qualifyingDaysPerWeek',
  'sickQualifyingDays'
]);
const RUNTIME_STATE_KEY_SET = new Set(RUNTIME_STATE_ALLOWED_KEYS);

const RUNTIME_DRAFT_ALLOWED_KEYS = Object.freeze([
  'aweGbp',
  'qualifyingDaysPerWeek',
  'sickQualifyingDays'
]);
const RUNTIME_DRAFT_KEY_SET = new Set(RUNTIME_DRAFT_ALLOWED_KEYS);

const COMPUTE_INPUT_ALLOWED_KEYS = Object.freeze([
  'taxYear',
  'aweGbp',
  'awePence',
  'qualifyingDaysPerWeek',
  'sickQualifyingDays',
  'evaluationDate'
]);
const COMPUTE_INPUT_KEY_SET = new Set(COMPUTE_INPUT_ALLOWED_KEYS);

const OPTIONS_ALLOWED_KEYS = Object.freeze([
  'evaluationDate',
  'now'
]);
const OPTIONS_KEY_SET = new Set(OPTIONS_ALLOWED_KEYS);

const DEFAULT_STATE = Object.freeze({
  taxYear: '2026',
  awePence: 45000,
  qualifyingDaysPerWeek: 5,
  sickQualifyingDays: 10
});

const SCENARIO_PRESETS = Object.freeze({
  fullTime2Wk: DEFAULT_STATE,
  partTime80Pct: Object.freeze({
    taxYear: '2026',
    awePence: 11000,
    qualifyingDaysPerWeek: 3,
    sickQualifyingDays: 6
  }),
  short3Day: Object.freeze({
    taxYear: '2026',
    awePence: 50000,
    qualifyingDaysPerWeek: 5,
    sickQualifyingDays: 3
  }),
  max28Wk: Object.freeze({
    taxYear: '2026',
    awePence: 60000,
    qualifyingDaysPerWeek: 5,
    sickQualifyingDays: 140
  })
});

function isPlainObject(v) {
  if (v === null || typeof v !== 'object') return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

function assertFiniteNumber(val, name) {
  if (typeof val !== 'number' || !Number.isFinite(val)) {
    throw new TypeError(`${name} requires a finite number`);
  }
}

function assertSafeIntegerOrBigInt(val, name) {
  if (typeof val === 'bigint') return val;
  if (typeof val !== 'number' || !Number.isSafeInteger(val)) {
    throw new TypeError(`${name} requires a safe integer or BigInt`);
  }
  return BigInt(val);
}

function formatBigIntPenceAbsGrouped(absPenceBigInt) {
  const whole = absPenceBigInt / 100n;
  const frac = (absPenceBigInt % 100n).toString().padStart(2, '0');
  const wholeGrouped = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${wholeGrouped}.${frac}`;
}

// Strict TypeError-guarded GBP formatters (sign-after-rounding: -0.004 -> "£0.00", -0.50 -> "−£0.50")
function fmtGbp(n) {
  assertFiniteNumber(n, 'fmtGbp');
  const roundedMag = Math.round(Math.abs(n) * 100);
  const neg = n < 0 && roundedMag > 0 ? '−' : '';
  const absGbp = roundedMag / 100;
  const formatted = new Intl.NumberFormat('en-GB', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(absGbp);
  return `${neg}£${formatted}`;
}

function fmtSignedGbp(n) {
  assertFiniteNumber(n, 'fmtSignedGbp');
  const roundedMag = Math.round(Math.abs(n) * 100);
  const sign = roundedMag === 0 ? '' : (n > 0 ? '+' : '−');
  const absGbp = roundedMag / 100;
  const formatted = new Intl.NumberFormat('en-GB', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(absGbp);
  return `${sign}£${formatted}`;
}

function fmtGbpPence(pence) {
  const p = assertSafeIntegerOrBigInt(pence, 'fmtGbpPence');
  const neg = p < 0n ? '−' : '';
  const absP = p < 0n ? -p : p;
  return `${neg}£${formatBigIntPenceAbsGrouped(absP)}`;
}

function fmtSignedGbpPence(pence) {
  const p = assertSafeIntegerOrBigInt(pence, 'fmtSignedGbpPence');
  const sign = p === 0n ? '' : (p > 0n ? '+' : '−');
  const absP = p < 0n ? -p : p;
  return `${sign}£${formatBigIntPenceAbsGrouped(absP)}`;
}

function fmtWeeks(payableDays, qdsPerWeek) {
  const dBig = assertSafeIntegerOrBigInt(payableDays, 'fmtWeeks.payableDays');
  const qBig = assertSafeIntegerOrBigInt(qdsPerWeek, 'fmtWeeks.qdsPerWeek');
  if (dBig < 0n || qBig < BigInt(MIN_QDS_PER_WEEK) || qBig > BigInt(MAX_QDS_PER_WEEK)) {
    throw new RangeError('fmtWeeks arguments out of range');
  }
  const tenths = (dBig * 10n + qBig / 2n) / qBig;
  const whole = tenths / 10n;
  const frac = tenths % 10n;
  return `${whole.toString()}.${frac.toString()}`;
}

function formatPenceForInput(pence) {
  const p = assertSafeIntegerOrBigInt(pence, 'formatPenceForInput');
  if (p < 0n) {
    throw new RangeError('formatPenceForInput requires a non-negative integer');
  }
  const whole = p / 100n;
  const frac = (p % 100n).toString().padStart(2, '0');
  return `${whole.toString()}.${frac}`;
}

// Strict GBP parser: plain decimal dot ("450.00" or "450"), rejects commas, >2 decimals, spaces, negatives.
function parseGbpPenceStrict(raw, { minPence = 0, maxPence = MAX_AWE_PENCE } = {}) {
  if (typeof raw !== 'string') {
    return { ok: false, status: 'invalid', reason: 'not-string', value: null };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, status: 'missing', reason: 'empty', value: null };
  }
  if (trimmed.includes(',')) {
    return { ok: false, status: 'invalid', reason: 'comma-not-allowed', value: null };
  }
  const parsed = CK.parseStrictInputNumber(trimmed, {
    digits: 2,
    decimal: '.',
    allowGrouping: false,
    allowSpaceGrouping: false,
    signed: false,
    min: BigInt(minPence),
    max: BigInt(maxPence)
  });
  if (parsed.status !== 'ok') {
    return { ok: false, status: parsed.status, reason: parsed.reason || parsed.status, value: null };
  }
  return {
    ok: true,
    status: 'ok',
    reason: null,
    value: CK.toSafeIntegerOrThrow(parsed.value)
  };
}

function parseIntStrict(raw, { min = 0, max = MAX_SICK_DAYS } = {}) {
  if (typeof raw !== 'string') {
    return { ok: false, status: 'invalid', reason: 'not-string', value: null };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, status: 'missing', reason: 'empty', value: null };
  }
  if (!/^\d+$/.test(trimmed)) {
    return { ok: false, status: 'invalid', reason: 'not-integer', value: null };
  }
  const n = Number(trimmed);
  if (!Number.isSafeInteger(n) || n < min || n > max) {
    return { ok: false, status: 'outOfRange', reason: 'int-out-of-range', value: null };
  }
  return { ok: true, status: 'ok', reason: null, value: n };
}

function validateAllowedKeysAndDefined(obj, allowedSet, label) {
  if (!isPlainObject(obj)) {
    return { ok: false, notPlainObject: true, errorField: label, reason: 'not-plain-object' };
  }
  for (const key of Reflect.ownKeys(obj)) {
    if (typeof key === 'symbol') {
      return { ok: false, errorField: String(key), reason: 'symbol-key' };
    }
    if (!allowedSet.has(key)) {
      return { ok: false, errorField: key, reason: 'unknown-key' };
    }
    if (obj[key] === undefined) {
      return { ok: false, errorField: key, reason: 'explicit-undefined' };
    }
  }
  return { ok: true };
}

function taxYearForEvaluationDate(isoDate) {
  if (isoDate >= '2025-04-06' && isoDate < '2026-04-06') return '2025';
  if (isoDate >= '2026-04-06' && isoDate < '2027-04-06') return '2026';
  return null;
}

// Strict zero-clamping state validator for all exported runtime helpers.
function normalizeStateRuntime(raw) {
  const keyCheck = validateAllowedKeysAndDefined(raw, RUNTIME_STATE_KEY_SET, 'state');
  if (!keyCheck.ok) {
    throw new TypeError(`normalizeStateRuntime: ${keyCheck.reason} (${keyCheck.errorField})`);
  }

  const taxYear = Object.hasOwn(raw, 'taxYear') ? raw.taxYear : DEFAULT_STATE.taxYear;
  if (typeof taxYear !== 'string' || !VALID_TAX_YEARS.includes(taxYear)) {
    throw new RangeError('normalizeStateRuntime: invalid taxYear');
  }

  const awePence = Object.hasOwn(raw, 'awePence') ? raw.awePence : DEFAULT_STATE.awePence;
  if (typeof awePence !== 'number' || !Number.isSafeInteger(awePence)) {
    throw new TypeError('normalizeStateRuntime: awePence must be a safe integer');
  }
  if (awePence < 0 || awePence > MAX_AWE_PENCE) {
    throw new RangeError('normalizeStateRuntime: awePence out of range');
  }

  const qualifyingDaysPerWeek = Object.hasOwn(raw, 'qualifyingDaysPerWeek')
    ? raw.qualifyingDaysPerWeek
    : DEFAULT_STATE.qualifyingDaysPerWeek;
  if (typeof qualifyingDaysPerWeek !== 'number' || !Number.isSafeInteger(qualifyingDaysPerWeek)) {
    throw new TypeError('normalizeStateRuntime: qualifyingDaysPerWeek must be a safe integer');
  }
  if (qualifyingDaysPerWeek < MIN_QDS_PER_WEEK || qualifyingDaysPerWeek > MAX_QDS_PER_WEEK) {
    throw new RangeError('normalizeStateRuntime: qualifyingDaysPerWeek out of range');
  }

  const sickQualifyingDays = Object.hasOwn(raw, 'sickQualifyingDays')
    ? raw.sickQualifyingDays
    : DEFAULT_STATE.sickQualifyingDays;
  if (typeof sickQualifyingDays !== 'number' || !Number.isSafeInteger(sickQualifyingDays)) {
    throw new TypeError('normalizeStateRuntime: sickQualifyingDays must be a safe integer');
  }
  if (sickQualifyingDays < MIN_SICK_DAYS || sickQualifyingDays > MAX_SICK_DAYS) {
    throw new RangeError('normalizeStateRuntime: sickQualifyingDays out of range');
  }

  return {
    taxYear,
    awePence,
    qualifyingDaysPerWeek,
    sickQualifyingDays
  };
}

function encodeScenarioHash(cleanState) {
  const s = normalizeStateRuntime(cleanState);
  const p = new URLSearchParams({
    t: s.taxYear,
    w: String(s.awePence),
    q: String(s.qualifyingDaysPerWeek),
    d: String(s.sickQualifyingDays)
  });
  return '#' + p.toString();
}

const SCENARIO_HASH_KEYS = Object.freeze(['t', 'w', 'q', 'd']);
const SCENARIO_HASH_KEY_SET = new Set(SCENARIO_HASH_KEYS);

// Strict scenario hash parser:
// - "" or "#" -> 'none'
// - ANY non-empty hash with unknown keys (including #x=1 and #section), duplicate keys, or invalid values -> 'invalid'
function parseScenarioHashStatus(hashStr) {
  if (typeof hashStr !== 'string') return { status: 'invalid', state: null, reason: 'not-string' };
  const trimmed = hashStr.trim();
  if (!trimmed || trimmed === '#') return { status: 'none', state: null, reason: null };
  const raw = trimmed.startsWith('#') ? trimmed.slice(1) : trimmed;
  if (!raw) return { status: 'none', state: null, reason: null };

  // Strictly reject plain fragments without '=' (e.g. #section) as well as unknown key-value pairs (#x=1)
  if (!raw.includes('=')) {
    return { status: 'invalid', state: null, reason: 'unknown-hash-fragment' };
  }

  try {
    const p = new URLSearchParams(raw);
    const seenKeys = new Set();
    let count = 0;
    for (const [k] of p.entries()) {
      count += 1;
      if (!SCENARIO_HASH_KEY_SET.has(k)) {
        return { status: 'invalid', state: null, reason: 'unknown-hash-params' };
      }
      if (seenKeys.has(k) || p.getAll(k).length > 1) {
        return { status: 'invalid', state: null, reason: 'duplicate-hash-param' };
      }
      seenKeys.add(k);
    }
    if (count === 0) {
      return { status: 'invalid', state: null, reason: 'empty-hash-params' };
    }

    const tRaw = p.get('t');
    if (tRaw !== null && !VALID_TAX_YEARS.includes(tRaw)) {
      return { status: 'invalid', state: null, reason: 'invalid-hash-tax-year' };
    }

    const parseBoundedIntParam = (key, min, max, fallback) => {
      if (!p.has(key)) return { ok: true, value: fallback };
      const v = p.get(key);
      if (typeof v !== 'string' || !/^\d+$/.test(v)) return { ok: false, value: null };
      const n = Number(v);
      if (!Number.isSafeInteger(n) || n < min || n > max) return { ok: false, value: null };
      return { ok: true, value: n };
    };

    const wRes = parseBoundedIntParam('w', 0, MAX_AWE_PENCE, DEFAULT_STATE.awePence);
    const qRes = parseBoundedIntParam('q', MIN_QDS_PER_WEEK, MAX_QDS_PER_WEEK, DEFAULT_STATE.qualifyingDaysPerWeek);
    const dRes = parseBoundedIntParam('d', MIN_SICK_DAYS, MAX_SICK_DAYS, DEFAULT_STATE.sickQualifyingDays);

    if (!wRes.ok || !qRes.ok || !dRes.ok) {
      return { status: 'invalid', state: null, reason: 'invalid-hash-numeric' };
    }

    return {
      status: 'valid',
      state: {
        taxYear: tRaw ?? DEFAULT_STATE.taxYear,
        awePence: wRes.value,
        qualifyingDaysPerWeek: qRes.value,
        sickQualifyingDays: dRes.value
      },
      reason: null
    };
  } catch {
    return { status: 'invalid', state: null, reason: 'malformed-hash' };
  }
}

function parseScenarioHash(hashStr) {
  const res = parseScenarioHashStatus(hashStr);
  return res.status === 'valid' ? res.state : null;
}

function validateExplicitEvaluationDate(val) {
  if (typeof val !== 'string') return false;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(val);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

function projectSnapshotToResult(cleanState, snapshot, dateCtx) {
  const out = snapshot.outputs;
  const intOut = k => CK.toSafeIntegerOrThrow(out[k]);
  const isReformRule = Boolean(out.isReformRule);
  return {
    ok: true,
    status: 'ok',
    actionsAllowed: true,
    state: cleanState,
    snapshot,
    dateCtx,
    ruleSetId: snapshot.ruleSetId,
    evaluationDate: snapshot.evaluationDate,
    taxYear: isReformRule ? '2026' : '2025',
    isReformRule,
    awePence: intOut('checkedAwePence'),
    qualifyingDaysPerWeek: intOut('checkedQualifyingDaysPerWeek'),
    sickQualifyingDays: intOut('checkedSickQualifyingDays'),
    maxPayableDays: intOut('maxPayableDays'),
    awe80Pence: intOut('awe80Pence'),
    eligible: Boolean(out.eligible),
    waitingDaysApplied: intOut('waitingDaysApplied'),
    payableQualifyingDays: intOut('payableQualifyingDays'),
    cappedAt28Weeks: Boolean(out.cappedAt28Weeks),
    weeklyRatePence: intOut('weeklyRatePence'),
    dailyRatePence: intOut('dailyRatePence'),
    totalSspPence: intOut('totalSspPence'),
    uses80PercentAwe: Boolean(out.uses80PercentAwe),
    blockedByLel: Boolean(out.blockedByLel),
    blockedByWaitingDays: Boolean(out.blockedByWaitingDays),
    ssp2026Eligible: Boolean(out.ssp2026Eligible),
    ssp2026Uses80Pct: Boolean(out.ssp2026Uses80Pct),
    ssp2026WeeklyRatePence: intOut('ssp2026WeeklyRatePence'),
    ssp2026DailyRatePence: intOut('ssp2026DailyRatePence'),
    ssp2026PayableDays: intOut('ssp2026PayableDays'),
    ssp2026TotalPence: intOut('ssp2026TotalPence'),
    ssp2025Eligible: Boolean(out.ssp2025Eligible),
    ssp2025BlockedByLel: Boolean(out.ssp2025BlockedByLel),
    ssp2025BlockedByWaiting: Boolean(out.ssp2025BlockedByWaiting),
    ssp2025WeeklyRatePence: intOut('ssp2025WeeklyRatePence'),
    ssp2025DailyRatePence: intOut('ssp2025DailyRatePence'),
    ssp2025PayableDays: intOut('ssp2025PayableDays'),
    ssp2025TotalPence: intOut('ssp2025TotalPence'),
    reformGainPence: intOut('reformGainPence'),
    reformGainDays: intOut('reformGainDays')
  };
}

function evaluateRuntimeWithDrafts(state = DEFAULT_STATE, drafts = {}, options = {}) {
  if (!isPlainObject(state)) {
    throw new TypeError('evaluateRuntimeWithDrafts: state must be a plain object');
  }
  if (!isPlainObject(drafts)) {
    throw new TypeError('evaluateRuntimeWithDrafts: drafts must be a plain object');
  }
  if (!isPlainObject(options)) {
    throw new TypeError('evaluateRuntimeWithDrafts: options must be a plain object');
  }

  const optCheck = validateAllowedKeysAndDefined(options, OPTIONS_KEY_SET, 'options');
  if (!optCheck.ok) {
    return {
      ok: false,
      status: 'invalid',
      errorDomId: null,
      errorKind: optCheck.errorField === 'evaluationDate' ? 'date' : 'options',
      errorField: optCheck.errorField,
      reason: optCheck.reason,
      actionsAllowed: false,
      snapshot: null,
      dateCtx: null
    };
  }

  const stateCheck = validateAllowedKeysAndDefined(state, RUNTIME_STATE_KEY_SET, 'state');
  if (!stateCheck.ok) {
    return {
      ok: false,
      status: 'invalid',
      errorDomId: null,
      errorKind: 'state',
      errorField: stateCheck.errorField,
      reason: stateCheck.reason,
      actionsAllowed: false,
      snapshot: null,
      dateCtx: null
    };
  }

  const draftCheck = validateAllowedKeysAndDefined(drafts, RUNTIME_DRAFT_KEY_SET, 'drafts');
  if (!draftCheck.ok) {
    return {
      ok: false,
      status: 'invalid',
      errorDomId: null,
      errorKind: 'drafts',
      errorField: draftCheck.errorField,
      reason: draftCheck.reason,
      actionsAllowed: false,
      snapshot: null,
      dateCtx: null
    };
  }

  const hasOptDate = Object.hasOwn(options, 'evaluationDate');
  if (hasOptDate && !validateExplicitEvaluationDate(options.evaluationDate)) {
    return {
      ok: false,
      status: 'invalid',
      errorDomId: null,
      errorKind: 'date',
      errorField: 'evaluationDate',
      reason: 'invalid-evaluation-date',
      actionsAllowed: false,
      snapshot: null,
      dateCtx: null
    };
  }

  let now = new Date();
  if (Object.hasOwn(options, 'now')) {
    if (!(options.now instanceof Date) || Number.isNaN(options.now.getTime())) {
      return {
        ok: false,
        status: 'invalid',
        errorDomId: null,
        errorKind: 'date',
        errorField: 'now',
        reason: 'invalid-now-date',
        actionsAllowed: false,
        snapshot: null,
        dateCtx: null
      };
    }
    now = options.now;
  }

  let cleanRuntime;
  try {
    cleanRuntime = normalizeStateRuntime(state);
  } catch (err) {
    return {
      ok: false,
      status: err instanceof RangeError ? 'outOfRange' : 'invalid',
      errorDomId: null,
      errorKind: 'state',
      errorField: 'state',
      reason: err.message,
      actionsAllowed: false,
      snapshot: null,
      dateCtx: null
    };
  }

  if (hasOptDate) {
    const derivedTy = taxYearForEvaluationDate(options.evaluationDate);
    if (Object.hasOwn(state, 'taxYear') && derivedTy !== null && derivedTy !== state.taxYear) {
      throw new RangeError(`evaluateRuntimeWithDrafts: taxYear (${state.taxYear}) conflicts with evaluationDate (${options.evaluationDate})`);
    }
    if (derivedTy !== null) {
      cleanRuntime.taxYear = derivedTy;
    }
  }

  const effectiveEvalDate = hasOptDate
    ? options.evaluationDate
    : (cleanRuntime.taxYear === '2025' ? DEFAULT_EVALUATION_DATE_2025 : DEFAULT_EVALUATION_DATE_2026);

  const dateCtx = CK.resolveUiEvaluationDate(DESCRIPTOR, effectiveEvalDate, now);
  if (dateCtx.status === 'notApplicable') {
    return {
      ok: false,
      status: 'notApplicable',
      errorDomId: null,
      errorKind: 'date',
      errorField: 'evaluationDate',
      reason: dateCtx.reason,
      actionsAllowed: false,
      snapshot: null,
      dateCtx
    };
  }

  if (Object.hasOwn(drafts, 'aweGbp')) {
    if (typeof drafts.aweGbp !== 'string') {
      return {
        ok: false,
        status: 'invalid',
        errorDomId: 'aweInput',
        errorKind: 'gbp',
        errorField: 'aweGbp',
        reason: 'draft-must-be-string',
        actionsAllowed: false,
        snapshot: null,
        dateCtx
      };
    }
    const rawAwe = drafts.aweGbp === '__BAD_INPUT__' ? '' : drafts.aweGbp;
    const parsed = parseGbpPenceStrict(rawAwe, { minPence: 0, maxPence: MAX_AWE_PENCE });
    if (!parsed.ok) {
      return {
        ok: false,
        status: parsed.status,
        errorDomId: 'aweInput',
        errorKind: 'gbp',
        errorField: 'aweGbp',
        reason: parsed.reason,
        actionsAllowed: false,
        snapshot: null,
        dateCtx
      };
    }
    cleanRuntime.awePence = parsed.value;
  }

  if (Object.hasOwn(drafts, 'qualifyingDaysPerWeek')) {
    if (typeof drafts.qualifyingDaysPerWeek !== 'string') {
      return {
        ok: false,
        status: 'invalid',
        errorDomId: 'qdsInput',
        errorKind: 'qds',
        errorField: 'qualifyingDaysPerWeek',
        reason: 'draft-must-be-string',
        actionsAllowed: false,
        snapshot: null,
        dateCtx
      };
    }
    const rawQds = drafts.qualifyingDaysPerWeek === '__BAD_INPUT__' ? '' : drafts.qualifyingDaysPerWeek;
    const parsed = parseIntStrict(rawQds, { min: MIN_QDS_PER_WEEK, max: MAX_QDS_PER_WEEK });
    if (!parsed.ok) {
      return {
        ok: false,
        status: parsed.status,
        errorDomId: 'qdsInput',
        errorKind: 'qds',
        errorField: 'qualifyingDaysPerWeek',
        reason: parsed.reason,
        actionsAllowed: false,
        snapshot: null,
        dateCtx
      };
    }
    cleanRuntime.qualifyingDaysPerWeek = parsed.value;
  }

  if (Object.hasOwn(drafts, 'sickQualifyingDays')) {
    if (typeof drafts.sickQualifyingDays !== 'string') {
      return {
        ok: false,
        status: 'invalid',
        errorDomId: 'sickDaysInput',
        errorKind: 'sickDays',
        errorField: 'sickQualifyingDays',
        reason: 'draft-must-be-string',
        actionsAllowed: false,
        snapshot: null,
        dateCtx
      };
    }
    const rawSick = drafts.sickQualifyingDays === '__BAD_INPUT__' ? '' : drafts.sickQualifyingDays;
    const parsed = parseIntStrict(rawSick, { min: MIN_SICK_DAYS, max: MAX_SICK_DAYS });
    if (!parsed.ok) {
      return {
        ok: false,
        status: parsed.status,
        errorDomId: 'sickDaysInput',
        errorKind: 'sickDays',
        errorField: 'sickQualifyingDays',
        reason: parsed.reason,
        actionsAllowed: false,
        snapshot: null,
        dateCtx
      };
    }
    cleanRuntime.sickQualifyingDays = parsed.value;
  }

  const engineInputs = {
    aweGbp: CK.formatMinorToDecimalString(BigInt(cleanRuntime.awePence), 2, '.'),
    qualifyingDaysPerWeek: String(cleanRuntime.qualifyingDaysPerWeek),
    sickQualifyingDays: String(cleanRuntime.sickQualifyingDays)
  };

  const evalRes = kitEngine.evaluate(engineInputs, {
    evaluationDate: dateCtx.evaluationDate,
    now
  });
  if (!evalRes.actionsAllowed || !evalRes.snapshot) {
    return {
      ok: false,
      status: evalRes.status,
      errorDomId: evalRes.errorField === 'aweGbp' ? 'aweInput'
        : (evalRes.errorField === 'qualifyingDaysPerWeek' ? 'qdsInput'
          : (evalRes.errorField === 'sickQualifyingDays' ? 'sickDaysInput' : null)),
      errorKind: 'engine',
      errorField: evalRes.errorField || null,
      reason: evalRes.reason,
      actionsAllowed: false,
      snapshot: null,
      dateCtx
    };
  }

  return projectSnapshotToResult(cleanRuntime, evalRes.snapshot, dateCtx);
}

// Strict public API accepting either aweGbp string/number OR safe-integer awePence.
// Rejects unknown keys, explicit undefined on ANY own key, duplicate aliases, and out-of-range values.
function computeUkSsp(input = {}, options = {}) {
  if (!isPlainObject(input)) {
    throw new TypeError('computeUkSsp: input must be a plain object');
  }
  if (!isPlainObject(options)) {
    throw new TypeError('computeUkSsp: options must be a plain object');
  }

  const inputCheck = validateAllowedKeysAndDefined(input, COMPUTE_INPUT_KEY_SET, 'input');
  if (!inputCheck.ok) {
    return {
      ok: false,
      status: 'invalid',
      errorField: inputCheck.errorField,
      reason: inputCheck.reason,
      actionsAllowed: false,
      snapshot: null
    };
  }

  const optCheck = validateAllowedKeysAndDefined(options, OPTIONS_KEY_SET, 'options');
  if (!optCheck.ok) {
    return {
      ok: false,
      status: 'invalid',
      errorField: optCheck.errorField,
      reason: optCheck.reason,
      actionsAllowed: false,
      snapshot: null
    };
  }

  const hasInputDate = Object.hasOwn(input, 'evaluationDate');
  const hasOptDate = Object.hasOwn(options, 'evaluationDate');
  if (hasInputDate && !validateExplicitEvaluationDate(input.evaluationDate)) {
    return { ok: false, status: 'invalid', errorField: 'evaluationDate', reason: 'invalid-evaluation-date', actionsAllowed: false, snapshot: null };
  }
  if (hasOptDate && !validateExplicitEvaluationDate(options.evaluationDate)) {
    return { ok: false, status: 'invalid', errorField: 'evaluationDate', reason: 'invalid-evaluation-date', actionsAllowed: false, snapshot: null };
  }

  const runtimePatch = {
    taxYear: DEFAULT_STATE.taxYear,
    awePence: DEFAULT_STATE.awePence,
    qualifyingDaysPerWeek: DEFAULT_STATE.qualifyingDaysPerWeek,
    sickQualifyingDays: DEFAULT_STATE.sickQualifyingDays
  };

  const hasExplicitTaxYear = Object.hasOwn(input, 'taxYear');
  if (hasExplicitTaxYear) {
    if (typeof input.taxYear !== 'string' || !VALID_TAX_YEARS.includes(input.taxYear)) {
      return { ok: false, status: 'invalid', errorField: 'taxYear', reason: 'invalid-tax-year', actionsAllowed: false, snapshot: null };
    }
    runtimePatch.taxYear = input.taxYear;
  }

  const explicitEvalDate = hasInputDate ? input.evaluationDate : (hasOptDate ? options.evaluationDate : null);
  if (explicitEvalDate !== null) {
    const derivedTy = taxYearForEvaluationDate(explicitEvalDate);
    if (hasExplicitTaxYear && derivedTy !== null && derivedTy !== input.taxYear) {
      throw new RangeError(`computeUkSsp: taxYear (${input.taxYear}) conflicts with evaluationDate (${explicitEvalDate})`);
    }
    if (!hasExplicitTaxYear && derivedTy !== null) {
      runtimePatch.taxYear = derivedTy;
    }
  }

  const hasAweGbp = Object.hasOwn(input, 'aweGbp');
  const hasAwePence = Object.hasOwn(input, 'awePence');
  if (hasAweGbp && hasAwePence) {
    return { ok: false, status: 'invalid', errorField: 'aweGbp', reason: 'duplicate-field-representation', actionsAllowed: false, snapshot: null };
  }
  if (hasAwePence) {
    const rawPence = input.awePence;
    if (typeof rawPence !== 'number' || !Number.isSafeInteger(rawPence)) {
      return { ok: false, status: 'invalid', errorField: 'awePence', reason: 'pence-must-be-safe-integer', actionsAllowed: false, snapshot: null };
    }
    if (rawPence < 0 || rawPence > MAX_AWE_PENCE) {
      return { ok: false, status: 'outOfRange', errorField: 'awePence', reason: 'out-of-range-pence', actionsAllowed: false, snapshot: null };
    }
    runtimePatch.awePence = rawPence;
  } else if (hasAweGbp) {
    const rawVal = input.aweGbp;
    if (typeof rawVal === 'string') {
      const parsed = parseGbpPenceStrict(rawVal, { minPence: 0, maxPence: MAX_AWE_PENCE });
      if (!parsed.ok) {
        return { ok: false, status: parsed.status, errorField: 'aweGbp', reason: parsed.reason, actionsAllowed: false, snapshot: null };
      }
      runtimePatch.awePence = parsed.value;
    } else if (typeof rawVal === 'number') {
      if (!Number.isFinite(rawVal)) {
        return { ok: false, status: 'invalid', errorField: 'aweGbp', reason: 'non-finite-number', actionsAllowed: false, snapshot: null };
      }
      const parsed = parseGbpPenceStrict(String(rawVal), { minPence: 0, maxPence: MAX_AWE_PENCE });
      if (!parsed.ok) {
        return { ok: false, status: parsed.status, errorField: 'aweGbp', reason: parsed.reason, actionsAllowed: false, snapshot: null };
      }
      runtimePatch.awePence = parsed.value;
    } else {
      return { ok: false, status: 'invalid', errorField: 'aweGbp', reason: 'invalid-type', actionsAllowed: false, snapshot: null };
    }
  }

  const intFields = [
    { key: 'qualifyingDaysPerWeek', min: MIN_QDS_PER_WEEK, max: MAX_QDS_PER_WEEK },
    { key: 'sickQualifyingDays', min: MIN_SICK_DAYS, max: MAX_SICK_DAYS }
  ];
  for (const spec of intFields) {
    if (!Object.hasOwn(input, spec.key)) continue;
    const rawVal = input[spec.key];
    if (typeof rawVal === 'number') {
      if (!Number.isSafeInteger(rawVal)) {
        return { ok: false, status: 'invalid', errorField: spec.key, reason: 'must-be-safe-integer', actionsAllowed: false, snapshot: null };
      }
      if (rawVal < spec.min || rawVal > spec.max) {
        return { ok: false, status: 'outOfRange', errorField: spec.key, reason: 'int-out-of-range', actionsAllowed: false, snapshot: null };
      }
      runtimePatch[spec.key] = rawVal;
    } else if (typeof rawVal === 'string') {
      const parsed = parseIntStrict(rawVal, { min: spec.min, max: spec.max });
      if (!parsed.ok) {
        return { ok: false, status: parsed.status, errorField: spec.key, reason: parsed.reason, actionsAllowed: false, snapshot: null };
      }
      runtimePatch[spec.key] = parsed.value;
    } else {
      return { ok: false, status: 'invalid', errorField: spec.key, reason: 'invalid-type', actionsAllowed: false, snapshot: null };
    }
  }

  const forwardOpts = {};
  if (hasInputDate) {
    forwardOpts.evaluationDate = input.evaluationDate;
  } else if (hasOptDate) {
    forwardOpts.evaluationDate = options.evaluationDate;
  } else {
    forwardOpts.evaluationDate = runtimePatch.taxYear === '2025'
      ? DEFAULT_EVALUATION_DATE_2025
      : DEFAULT_EVALUATION_DATE_2026;
  }
  if (Object.hasOwn(options, 'now')) {
    forwardOpts.now = options.now;
  }

  return evaluateRuntimeWithDrafts(runtimePatch, {}, forwardOpts);
}

return Object.freeze({
  LAW_META,
  isLawReviewDue,
  FLAT_RATE_2026_PENCE,
  FLAT_RATE_2025_PENCE,
  LEL_2025_PENCE,
  CROSSOVER_AWE_2026_PENCE,
  MAX_WEEKS,
  MAX_AWE_PENCE,
  MIN_QDS_PER_WEEK,
  MAX_QDS_PER_WEEK,
  MIN_SICK_DAYS,
  MAX_SICK_DAYS,
  VALID_TAX_YEARS,
  DEFAULT_EVALUATION_DATE_2026,
  DEFAULT_EVALUATION_DATE_2025,
  RUNTIME_STATE_ALLOWED_KEYS,
  RUNTIME_DRAFT_ALLOWED_KEYS,
  COMPUTE_INPUT_ALLOWED_KEYS,
  OPTIONS_ALLOWED_KEYS,
  DEFAULT_STATE,
  SCENARIO_PRESETS,
  fmtGbp,
  fmtSignedGbp,
  fmtGbpPence,
  fmtSignedGbpPence,
  fmtWeeks,
  formatPenceForInput,
  parseGbpPenceStrict,
  parseIntStrict,
  normalizeStateRuntime,
  encodeScenarioHash,
  parseScenarioHashStatus,
  parseScenarioHash,
  evaluateRuntimeWithDrafts,
  computeUkSsp
});
})();

if (typeof module !== 'undefined') {
  module.exports = UkSspCalc;
}
