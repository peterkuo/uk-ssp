'use strict';

(() => {
const isNodeCjs = typeof module !== 'undefined' && typeof require === 'function';
const sspCalcMod = isNodeCjs
  ? require('./calc.js')
  : (typeof UkSspCalc !== 'undefined' ? UkSspCalc : null);

if (!sspCalcMod) {
  throw new Error('UkSspCalc (calc.js) must be loaded before app.js');
}

const {
  isLawReviewDue,
  CROSSOVER_AWE_2026_PENCE,
  MAX_WEEKS,
  MAX_AWE_PENCE,
  MIN_QDS_PER_WEEK,
  MAX_QDS_PER_WEEK,
  MIN_SICK_DAYS,
  MAX_SICK_DAYS,
  VALID_TAX_YEARS,
  DEFAULT_STATE,
  SCENARIO_PRESETS,
  fmtGbpPence,
  fmtSignedGbpPence,
  fmtWeeks,
  formatPenceForInput,
  parseGbpPenceStrict,
  parseIntStrict,
  encodeScenarioHash,
  parseScenarioHashStatus,
  evaluateRuntimeWithDrafts
} = sspCalcMod;

if (typeof document !== 'undefined') {
  const el = id => document.getElementById(id);

  // R266 guardrail: complete list of every derived output node (including dynamic labels & traceRuleVal)
  // that MUST retract to '—' whenever any draft, cross-field rule, or scenario hash is invalid.
  const DERIVED_OUTPUT_IDS = Object.freeze([
    'heroLabelOut',
    'heroPayOut', 'heroSubOut',
    'bar2026Val', 'bar2025Val', 'barGainVal',
    'weeklyRateOut', 'weeklyRateSub',
    'dailyRateOut', 'dailyRateSub',
    'payableDaysOut', 'payableDaysSub',
    'reformGainOut', 'reformGainSub',
    'sickDaysHintOut',
    'traceRuleVal'
  ]);

  // Isolated corrupt-localStorage recovery ONLY inside createStrictStateSchema
  function safeStorageNormalize(raw) {
    const obj = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const clampInt = (v, min, max, fb) =>
      typeof v === 'number' && Number.isSafeInteger(v) ? Math.min(max, Math.max(min, v)) : fb;
    return {
      taxYear: VALID_TAX_YEARS.includes(obj.taxYear) ? obj.taxYear : DEFAULT_STATE.taxYear,
      awePence: clampInt(obj.awePence, 0, MAX_AWE_PENCE, DEFAULT_STATE.awePence),
      qualifyingDaysPerWeek: clampInt(obj.qualifyingDaysPerWeek, MIN_QDS_PER_WEEK, MAX_QDS_PER_WEEK, DEFAULT_STATE.qualifyingDaysPerWeek),
      sickQualifyingDays: clampInt(obj.sickQualifyingDays, MIN_SICK_DAYS, MAX_SICK_DAYS, DEFAULT_STATE.sickQualifyingDays)
    };
  }

  // Non-resetting pass-through for mountCalculatorWorkbench so runtime never silently clamps
  function preserveUiState(s) {
    return s;
  }

  const stateSchema = CalculatorKit.createStrictStateSchema({
    taxYear: {
      type: 'enum',
      values: ['2026', '2025'],
      default: DEFAULT_STATE.taxYear
    },
    awePence: {
      type: 'int',
      min: 0,
      max: MAX_AWE_PENCE,
      default: DEFAULT_STATE.awePence,
      v2String: true
    },
    qualifyingDaysPerWeek: {
      type: 'int',
      min: MIN_QDS_PER_WEEK,
      max: MAX_QDS_PER_WEEK,
      default: DEFAULT_STATE.qualifyingDaysPerWeek
    },
    sickQualifyingDays: {
      type: 'int',
      min: MIN_SICK_DAYS,
      max: MAX_SICK_DAYS,
      default: DEFAULT_STATE.sickQualifyingDays
    }
  }, {
    normalizeState: safeStorageNormalize
  });

  const PRESET_BTN_MAP = [
    ['fullTime2Wk', 'presetFullTimeBtn'],
    ['partTime80Pct', 'presetPartTimeBtn'],
    ['short3Day', 'presetShort3DayBtn'],
    ['max28Wk', 'presetMax28WkBtn']
  ];

  function statesMatch(a, b) {
    return a.taxYear === b.taxYear &&
      a.awePence === b.awePence &&
      a.qualifyingDaysPerWeek === b.qualifyingDaysPerWeek &&
      a.sickQualifyingDays === b.sickQualifyingDays;
  }

  // Distinguish "no scenario hash" ('none') vs "present-but-invalid scenario hash" (R266 retraction)
  let activeHashError = null;
  const initHashStatus = parseScenarioHashStatus(location.hash);
  if (initHashStatus.status === 'invalid') {
    activeHashError = initHashStatus.reason || 'invalid-hash';
  }

  function clearHashErrorOnUserAction() {
    if (activeHashError) {
      activeHashError = null;
    }
  }

  const workbench = CalculatorKit.mountCalculatorWorkbench({
    appId: 'uk-ssp',
    release: typeof RELEASE === 'string' ? RELEASE : '',
    messages,
    matchLanguage,
    detectLanguage,
    stateSchema,
    normalizeState: preserveUiState,
    parseHashState: () => {
      const h = parseScenarioHashStatus(location.hash);
      return h.status === 'valid' ? h.state : null;
    },
    isLawReviewDue,
    inputs: [
      {
        id: 'aweInput',
        field: 'awePence',
        parse: raw => {
          clearHashErrorOnUserAction();
          return parseGbpPenceStrict(raw, { minPence: 0, maxPence: MAX_AWE_PENCE });
        },
        formatDisplay: val => formatPenceForInput(val),
        formatFocus: val => formatPenceForInput(val),
        stepDownId: 'aweDown',
        stepUpId: 'aweUp',
        stepDelta: 2500,
        stepMin: 0,
        stepMax: MAX_AWE_PENCE
      },
      {
        id: 'qdsInput',
        field: 'qualifyingDaysPerWeek',
        parse: raw => {
          clearHashErrorOnUserAction();
          return parseIntStrict(raw, { min: MIN_QDS_PER_WEEK, max: MAX_QDS_PER_WEEK });
        },
        formatDisplay: val => String(val),
        formatFocus: val => String(val),
        stepDownId: 'qdsDown',
        stepUpId: 'qdsUp',
        stepDelta: 1,
        stepMin: MIN_QDS_PER_WEEK,
        stepMax: MAX_QDS_PER_WEEK
      },
      {
        id: 'sickDaysInput',
        field: 'sickQualifyingDays',
        parse: raw => {
          clearHashErrorOnUserAction();
          return parseIntStrict(raw, { min: MIN_SICK_DAYS, max: MAX_SICK_DAYS });
        },
        formatDisplay: val => String(val),
        formatFocus: val => String(val),
        stepDownId: 'sickDaysDown',
        stepUpId: 'sickDaysUp',
        stepDelta: 1,
        stepMin: MIN_SICK_DAYS,
        stepMax: MAX_SICK_DAYS
      }
    ],
    renderView({ state, drafts, hasDraftError, t }) {
      const draftKeys = Object.keys(drafts);

      // Sync tax-year segmented buttons
      const ty26Btn = el('taxYear2026Btn');
      const ty25Btn = el('taxYear2025Btn');
      if (ty26Btn) ty26Btn.setAttribute('aria-pressed', String(!activeHashError && state.taxYear === '2026'));
      if (ty25Btn) ty25Btn.setAttribute('aria-pressed', String(!activeHashError && state.taxYear === '2025'));

      for (const [presetKey, btnId] of PRESET_BTN_MAP) {
        const btn = el(btnId);
        if (btn) {
          const active = !activeHashError && draftKeys.length === 0 && statesMatch(state, SCENARIO_PRESETS[presetKey]);
          btn.setAttribute('aria-pressed', String(active));
        }
      }

      // Helper button (= £154.06 Cap crossover)
      const crossBtn = el('setCrossoverBtn');
      if (crossBtn) {
        const hasUnrelatedDraft = draftKeys.some(k => k !== 'awePence');
        const alreadyCrossover = !activeHashError && !Object.hasOwn(drafts, 'awePence') &&
          state.awePence === CROSSOVER_AWE_2026_PENCE;
        crossBtn.disabled = hasUnrelatedDraft || alreadyCrossover;
      }

      // Helper button (= 28 Wks: 28 * QDs in 2026/27 Day-1 mode; 28 * QDs + 3 waiting days in 2025/26 legacy mode)
      const max28Btn = el('setMax28Btn');
      if (max28Btn) {
        const hasUnrelatedDraft = draftKeys.some(k => k !== 'sickQualifyingDays');
        const targetMaxDays = MAX_WEEKS * state.qualifyingDaysPerWeek + (state.taxYear === '2025' ? 3 : 0);
        const alreadyMax = !activeHashError && !Object.hasOwn(drafts, 'sickQualifyingDays') &&
          state.sickQualifyingDays === targetMaxDays;
        max28Btn.disabled = hasUnrelatedDraft || alreadyMax;
      }

      const previousInvalid = document.querySelector('input[aria-invalid]');
      if (previousInvalid) {
        previousInvalid.removeAttribute('aria-invalid');
        previousInvalid.removeAttribute('aria-describedby');
      }
      const existingErr = el('fieldError');

      const pill = el('statusPill');
      const banner = el('insightBanner');
      const heroOut = el('heroPayOut');
      const bar2026Fill = el('bar2026Fill');
      const bar2025Fill = el('bar2025Fill');
      const barGainFill = el('barGainFill');
      const bar2026Val = el('bar2026Val');
      const bar2025Val = el('bar2025Val');
      const barGainVal = el('barGainVal');
      const weeklyRateOut = el('weeklyRateOut');
      const reformGainOut = el('reformGainOut');

      const retractAll = (errMsg, badInput = null) => {
        if (badInput) {
          const errorNode = existingErr || document.createElement('small');
          errorNode.id = 'fieldError';
          errorNode.className = 'field-error';
          errorNode.setAttribute('role', 'alert');
          errorNode.textContent = errMsg;
          badInput.closest('.field').append(errorNode);
          badInput.setAttribute('aria-invalid', 'true');
          badInput.setAttribute('aria-describedby', errorNode.id);
        } else if (existingErr) {
          existingErr.remove();
        }

        heroOut.classList.remove('muted-hero');
        bar2026Fill.classList.remove('is-winner');
        bar2025Fill.classList.remove('is-winner', 'is-warn');
        barGainFill.classList.remove('is-winner', 'is-warn');
        bar2026Val.classList.remove('accent-text');
        bar2025Val.classList.remove('accent-text');
        barGainVal.classList.remove('accent-text', 'negative-text');
        weeklyRateOut.classList.remove('accent-text');
        reformGainOut.classList.remove('accent-text', 'negative-text');

        for (const id of DERIVED_OUTPUT_IDS) {
          const node = el(id);
          if (node) node.textContent = '—';
        }
        bar2026Fill.style.width = '0%';
        bar2025Fill.style.width = '0%';
        barGainFill.style.width = '0%';
        pill.dataset.status = 'warn';
        pill.textContent = t.statusPaused;
        banner.dataset.tone = 'warn';
        banner.textContent = errMsg;
        return { actionsAllowed: false, snapshot: null };
      };

      if (activeHashError) {
        return retractAll(t.invalidHashHint, null);
      }

      const evalDrafts = {};
      for (const [k, v] of Object.entries(drafts)) {
        evalDrafts[k === 'awePence' ? 'aweGbp' : k] = String(v);
      }
      const res = evaluateRuntimeWithDrafts(state, evalDrafts);

      if (!res.ok || (hasDraftError && draftKeys.length > 0)) {
        const badInput = res.errorDomId ? el(res.errorDomId) : null;
        const minAttr = badInput?.dataset.min || '£0.00';
        const maxAttr = badInput?.dataset.max || '';
        let errMsg = t.invalidGbpFmt.replaceAll('{min}', minAttr).replaceAll('{max}', maxAttr);
        if (res.status === 'notApplicable') {
          errMsg = t.dateNotApplicableHint;
        } else if (res.errorKind === 'qds') {
          errMsg = t.invalidQdsFmt;
        } else if (res.errorKind === 'sickDays') {
          errMsg = t.invalidSickDaysFmt;
        }
        return retractAll(errMsg, badInput);
      }

      if (existingErr) existingErr.remove();

      const traceNode = el('traceRuleVal');
      if (traceNode && res.snapshot) {
        traceNode.textContent = `${res.snapshot.ruleSetId} · ${res.snapshot.evaluationDate}`;
      }

      const heroLabelOut = el('heroLabelOut');
      if (heroLabelOut) {
        heroLabelOut.textContent = res.isReformRule ? t.heroLabel2026 : t.heroLabel2025;
      }

      const totalStr = fmtGbpPence(res.totalSspPence);
      const weeklyStr = fmtGbpPence(res.weeklyRatePence);
      const dailyStr = fmtGbpPence(res.dailyRatePence);
      const ssp26Str = fmtGbpPence(res.ssp2026TotalPence);
      const ssp25Str = fmtGbpPence(res.ssp2025TotalPence);
      const gainStr = fmtSignedGbpPence(res.reformGainPence);
      const weeksStr = fmtWeeks(res.payableQualifyingDays, res.qualifyingDaysPerWeek);
      const dayDiffStr = res.reformGainDays > 0 ? `+${res.reformGainDays}` : String(res.reformGainDays);

      // Sick days hint
      const sickHint = el('sickDaysHintOut');
      if (sickHint) {
        sickHint.textContent = t.sickDaysHintFmt
          .replaceAll('{maxDays}', String(res.maxPayableDays))
          .replaceAll('{qds}', String(res.qualifyingDaysPerWeek))
          .replaceAll('{capNote}', res.cappedAt28Weeks ? t.sickDaysCappedHint : t.sickDaysWithinHint);
      }

      // Hero section
      if (res.eligible) {
        pill.dataset.status = 'ok';
        if (res.isReformRule) {
          pill.textContent = res.uses80PercentAwe
            ? t.status2026AweFmt.replaceAll('{rate}', weeklyStr)
            : t.status2026FlatFmt;
          el('heroSubOut').textContent = t.heroSub2026Fmt
            .replaceAll('{days}', String(res.payableQualifyingDays))
            .replaceAll('{rate}', weeklyStr)
            .replaceAll('{qds}', String(res.qualifyingDaysPerWeek))
            .replaceAll('{gain}', gainStr);
        } else {
          pill.textContent = t.status2025Eligible;
          el('heroSubOut').textContent = t.heroSub2025Fmt
            .replaceAll('{days}', String(res.payableQualifyingDays))
            .replaceAll('{wait}', String(res.waitingDaysApplied))
            .replaceAll('{rate}', weeklyStr)
            .replaceAll('{ssp2026}', ssp26Str);
        }
        heroOut.classList.remove('muted-hero');
        heroOut.textContent = totalStr;
      } else {
        pill.dataset.status = 'warn';
        heroOut.classList.add('muted-hero');
        heroOut.textContent = fmtGbpPence(0);
        let note = t.heroSubZeroDays;
        if (res.isReformRule) {
          pill.textContent = t.status2026Zero;
          note = res.awePence === 0 ? t.heroSubZeroAwe : t.heroSubZeroDays;
        } else if (res.blockedByLel) {
          pill.textContent = t.status2025LelBlocked;
          note = t.heroSubZeroLel;
        } else {
          pill.textContent = t.status2025WaitBlocked;
          note = t.heroSubZeroWait;
        }
        el('heroSubOut').textContent = t.heroSubZeroFmt.replaceAll('{note}', note);
      }

      // 3-bar visual comparison: 2026/27 Reform vs 2025/26 Legacy vs April 2026 Gain
      const absGain = Math.abs(res.reformGainPence);
      const maxBar = Math.max(res.ssp2026TotalPence, res.ssp2025TotalPence, absGain, 100);
      const calcWidth = v => (v > 0 ? Math.min(100, Math.max(4, (v / maxBar) * 100)) : 0);

      bar2026Fill.style.width = `${calcWidth(res.ssp2026TotalPence).toFixed(1)}%`;
      bar2025Fill.style.width = `${calcWidth(res.ssp2025TotalPence).toFixed(1)}%`;
      barGainFill.style.width = `${calcWidth(absGain).toFixed(1)}%`;

      bar2026Fill.classList.toggle('is-winner', res.ssp2026TotalPence > 0);
      bar2026Val.classList.toggle('accent-text', res.ssp2026TotalPence > 0);
      bar2025Fill.classList.toggle('is-winner', false);
      bar2025Val.classList.toggle('accent-text', false);
      barGainFill.classList.toggle('is-winner', res.reformGainPence > 0);
      barGainFill.classList.toggle('is-warn', res.reformGainPence < 0);
      barGainVal.classList.toggle('accent-text', res.reformGainPence > 0);
      barGainVal.classList.toggle('negative-text', res.reformGainPence < 0);

      bar2026Val.textContent = ssp26Str;
      bar2025Val.textContent = ssp25Str;
      barGainVal.textContent = gainStr;

      // KPI 1: Weekly SSP Rate
      weeklyRateOut.classList.toggle('accent-text', res.weeklyRatePence > 0);
      weeklyRateOut.textContent = `${weeklyStr}/wk`;
      if (res.isReformRule) {
        el('weeklyRateSub').textContent = res.uses80PercentAwe ? t.kpiWeekly2026AweSub : t.kpiWeekly2026FlatSub;
      } else {
        el('weeklyRateSub').textContent = res.blockedByLel ? t.kpiWeekly2025ZeroSub : t.kpiWeekly2025FlatSub;
      }

      // KPI 2: Indicative Daily Rate
      el('dailyRateOut').textContent = `${dailyStr}/day`;
      el('dailyRateSub').textContent = t.kpiDailySubFmt
        .replaceAll('{rate}', weeklyStr)
        .replaceAll('{qds}', String(res.qualifyingDaysPerWeek));

      // KPI 3: Payable Qualifying Days
      el('payableDaysOut').textContent = t.kpiDaysFmt
        .replaceAll('{days}', String(res.payableQualifyingDays))
        .replaceAll('{weeks}', weeksStr);
      el('payableDaysSub').textContent = (res.isReformRule ? t.kpiDaysSub2026Fmt : t.kpiDaysSub2025Fmt)
        .replaceAll('{wait}', String(res.waitingDaysApplied))
        .replaceAll('{maxDays}', String(res.maxPayableDays))
        .replaceAll('{capNote}', res.cappedAt28Weeks ? t.kpiDaysCappedNote : '');

      // KPI 4: April 2026 Reform Impact
      reformGainOut.classList.toggle('accent-text', res.reformGainPence > 0);
      reformGainOut.classList.toggle('negative-text', res.reformGainPence < 0);
      reformGainOut.textContent = gainStr;
      el('reformGainSub').textContent = t.kpiGainSubFmt
        .replaceAll('{ssp2026}', ssp26Str)
        .replaceAll('{ssp2025}', ssp25Str)
        .replaceAll('{dayDiff}', dayDiffStr);

      // Insight banner (always includes PAYE tax & occupational sick pay disclosure)
      if (!res.eligible && !res.ssp2026Eligible) {
        banner.dataset.tone = 'info';
        const zeroReason = res.awePence === 0 ? t.heroSubZeroAwe : t.heroSubZeroDays;
        banner.textContent = t.insightZeroFmt.replaceAll('{reason}', zeroReason);
      } else if (!res.isReformRule) {
        banner.dataset.tone = 'info';
        banner.textContent = t.insight2025CompareFmt
          .replaceAll('{ssp2025}', ssp25Str)
          .replaceAll('{days2025}', String(res.ssp2025PayableDays))
          .replaceAll('{wait}', String(res.waitingDaysApplied))
          .replaceAll('{ssp2026}', ssp26Str)
          .replaceAll('{gain}', gainStr);
      } else if (res.ssp2025TotalPence === 0 && res.ssp2026TotalPence > 0) {
        banner.dataset.tone = 'ok';
        const legacyReason = res.ssp2025BlockedByLel && res.ssp2025BlockedByWaiting
          ? t.legacyReasonBoth
          : (res.ssp2025BlockedByLel ? t.legacyReasonLel : t.legacyReasonWait);
        banner.textContent = t.insight2026NewlyEligibleFmt
          .replaceAll('{ssp2026}', ssp26Str)
          .replaceAll('{days}', String(res.ssp2026PayableDays))
          .replaceAll('{rate}', weeklyStr)
          .replaceAll('{legacyReason}', legacyReason);
      } else {
        banner.dataset.tone = 'ok';
        banner.textContent = t.insight2026GainFmt
          .replaceAll('{ssp2026}', ssp26Str)
          .replaceAll('{days}', String(res.ssp2026PayableDays))
          .replaceAll('{rate}', weeklyStr)
          .replaceAll('{gain}', gainStr)
          .replaceAll('{ssp2025}', ssp25Str)
          .replaceAll('{days2025}', String(res.ssp2025PayableDays));
      }

      return res;
    },
    buildSharePayload({ evalResult: res, state, t, includePrivateScenario, isShareAction }) {
      const isHttp = typeof location !== 'undefined' && /^https?:$/.test(location.protocol);
      const baseUrl = isHttp ? location.origin + location.pathname : '';

      // Default-deny Share privacy: zero personal earnings/absence or #-hash unless explicitly opted in
      if (isShareAction && !includePrivateScenario) {
        const pubText = t.sharePublicText;
        const copyText = baseUrl ? `${pubText}\n${baseUrl}` : pubText;
        return {
          title: document.title,
          text: pubText,
          url: baseUrl,
          copyText,
          copiedMessage: t.shareCopied
        };
      }

      const tyTxt = res.isReformRule ? '2026/27 Reform' : '2025/26 Legacy';
      const summary = t.summaryTemplate
        .replaceAll('{taxYear}', tyTxt)
        .replaceAll('{awe}', fmtGbpPence(res.awePence))
        .replaceAll('{qds}', String(res.qualifyingDaysPerWeek))
        .replaceAll('{sickDays}', String(res.sickQualifyingDays))
        .replaceAll('{total}', fmtGbpPence(res.totalSspPence))
        .replaceAll('{payableDays}', String(res.payableQualifyingDays))
        .replaceAll('{wait}', String(res.waitingDaysApplied))
        .replaceAll('{weekly}', fmtGbpPence(res.weeklyRatePence))
        .replaceAll('{daily}', fmtGbpPence(res.dailyRatePence))
        .replaceAll('{ssp2026}', fmtGbpPence(res.ssp2026TotalPence))
        .replaceAll('{ssp2025}', fmtGbpPence(res.ssp2025TotalPence))
        .replaceAll('{gain}', fmtSignedGbpPence(res.reformGainPence));

      const shareUrl = isHttp && includePrivateScenario ? baseUrl + encodeScenarioHash(state) : '';
      const bodyWithDisclaimer = `${summary}\n${t.disclaimerShort}`;
      const copyText = shareUrl ? `${bodyWithDisclaimer}\n${shareUrl}` : bodyWithDisclaimer;

      return {
        title: document.title,
        text: bodyWithDisclaimer,
        url: shareUrl,
        copyText,
        copiedMessage: shareUrl ? t.copiedSuccess : t.copied
      };
    },
    buildCsvRows({ evalResult: res, t }) {
      return [
        [{ kind: 'text', value: t.csvColItem }, { kind: 'text', value: t.csvColValue }, { kind: 'text', value: t.csvColUnit }],
        [{ kind: 'text', value: 'Active Rule Set' }, { kind: 'text', value: res.ruleSetId }, { kind: 'text', value: 'code' }],
        [{ kind: 'text', value: 'Evaluation Date' }, { kind: 'text', value: res.evaluationDate }, { kind: 'text', value: 'ISO-8601' }],
        [{ kind: 'text', value: 'Average Weekly Earnings (AWE)' }, { kind: 'validated-number', minor: BigInt(res.awePence), digits: 2 }, { kind: 'text', value: 'GBP/week' }],
        [{ kind: 'text', value: 'Qualifying Days per Week' }, { kind: 'validated-number', minor: BigInt(res.qualifyingDaysPerWeek), digits: 0 }, { kind: 'text', value: 'days/week' }],
        [{ kind: 'text', value: 'Sick Qualifying Days Entered' }, { kind: 'validated-number', minor: BigInt(res.sickQualifyingDays), digits: 0 }, { kind: 'text', value: 'days' }],
        [{ kind: 'text', value: 'Unpaid Waiting Days Applied' }, { kind: 'validated-number', minor: BigInt(res.waitingDaysApplied), digits: 0 }, { kind: 'text', value: 'days' }],
        [{ kind: 'text', value: 'Payable Qualifying Days (Max 28 Weeks)' }, { kind: 'validated-number', minor: BigInt(res.payableQualifyingDays), digits: 0 }, { kind: 'text', value: 'days' }],
        [{ kind: 'text', value: 'Active Weekly SSP Rate' }, { kind: 'validated-number', minor: BigInt(res.weeklyRatePence), digits: 2 }, { kind: 'text', value: 'GBP/week' }],
        [{ kind: 'text', value: 'Active Indicative Daily Rate (CEIL)' }, { kind: 'validated-number', minor: BigInt(res.dailyRatePence), digits: 2 }, { kind: 'text', value: 'GBP/day' }],
        [{ kind: 'text', value: 'Active Total Statutory Sick Pay (Gross, PAYE Taxable)' }, { kind: 'validated-number', minor: BigInt(res.totalSspPence), digits: 2 }, { kind: 'text', value: 'GBP' }],
        [{ kind: 'text', value: 'Counterfactual: 2026/27 Reform Total (Day-1 & 80% AWE)' }, { kind: 'validated-number', minor: BigInt(res.ssp2026TotalPence), digits: 2 }, { kind: 'text', value: 'GBP' }],
        [{ kind: 'text', value: 'Counterfactual: 2025/26 Legacy Total (3 Wait & £125 LEL)' }, { kind: 'validated-number', minor: BigInt(res.ssp2025TotalPence), digits: 2 }, { kind: 'text', value: 'GBP' }],
        [{ kind: 'text', value: 'April 2026 Reform Difference (2026/27 minus 2025/26)' }, { kind: 'validated-number', minor: BigInt(res.reformGainPence), digits: 2 }, { kind: 'text', value: 'GBP' }]
      ];
    }
  });

  // Handle hashchange for present-but-invalid hashes (triggers full R266 retraction!)
  window.addEventListener('hashchange', () => {
    const h = parseScenarioHashStatus(location.hash);
    if (h.status === 'invalid') {
      activeHashError = h.reason || 'invalid-hash';
      workbench.render();
    } else if (activeHashError) {
      activeHashError = null;
      workbench.render();
    }
  });

  // Clear hash error ONLY on explicit interactive controls (NEVER on random .controls-card clicks!)
  const resetBtn = el('resetBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      clearHashErrorOnUserAction();
    }, true);
  }
  for (const stepId of ['aweDown', 'aweUp', 'qdsDown', 'qdsUp', 'sickDaysDown', 'sickDaysUp']) {
    const sBtn = el(stepId);
    if (sBtn) sBtn.addEventListener('click', clearHashErrorOnUserAction, true);
  }

  // Tax-year toggle buttons (2026/27 Reform vs 2025/26 Legacy)
  for (const [tyVal, btnId] of [['2026', 'taxYear2026Btn'], ['2025', 'taxYear2025Btn']]) {
    const btn = el(btnId);
    if (!btn) continue;
    btn.onclick = () => {
      clearHashErrorOnUserAction();
      workbench.applyMutation({
        patch: { taxYear: tyVal },
        mergeKey: 'tax-year-switch'
      });
    };
  }

  // Full scenario presets replace all fields cleanly via applyExternalState
  for (const [presetKey, btnId] of PRESET_BTN_MAP) {
    const btn = el(btnId);
    if (!btn) continue;
    btn.onclick = () => {
      clearHashErrorOnUserAction();
      workbench.applyExternalState(SCENARIO_PRESETS[presetKey], {
        persist: true,
        pushToHistory: true,
        historyLabel: `preset-${presetKey}`
      });
    };
  }

  // Helper button (= £154.06 Cap crossover)
  const crossBtn = el('setCrossoverBtn');
  if (crossBtn) {
    crossBtn.onclick = () => {
      if (crossBtn.disabled) return;
      clearHashErrorOnUserAction();
      const drafts = workbench.getDrafts();
      if (Object.keys(drafts).some(k => k !== 'awePence')) return;
      if (document.activeElement && document.activeElement.id === 'aweInput') {
        document.activeElement.blur();
      }
      workbench.applyMutation({
        patch: { awePence: CROSSOVER_AWE_2026_PENCE },
        clearFieldDrafts: ['awePence'],
        mergeKey: 'set-crossover-awe'
      });
    };
  }

  // Helper button (= 28 Wks: includes 3 unpaid waiting days in 2025/26 legacy mode so full 28 weeks are payable)
  const max28Btn = el('setMax28Btn');
  if (max28Btn) {
    max28Btn.onclick = () => {
      if (max28Btn.disabled) return;
      clearHashErrorOnUserAction();
      const drafts = workbench.getDrafts();
      if (Object.keys(drafts).some(k => k !== 'sickQualifyingDays')) return;
      if (document.activeElement && document.activeElement.id === 'sickDaysInput') {
        document.activeElement.blur();
      }
      const st = workbench.getState();
      const targetDays = MAX_WEEKS * st.qualifyingDaysPerWeek + (st.taxYear === '2025' ? 3 : 0);
      workbench.applyMutation({
        patch: { sickQualifyingDays: targetDays },
        clearFieldDrafts: ['sickQualifyingDays'],
        mergeKey: 'set-max-28wk'
      });
    };
  }

  globalThis.webAppCanReload = () => Object.keys(workbench.getDrafts()).length === 0;
}

if (typeof module !== 'undefined') {
  module.exports = sspCalcMod;
}
})();

/* taione-share-result-v1 */
;(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  function getFields() {
    var form = document.querySelector('main form') || document.querySelector('form') || document.querySelector('main') || document.body;
    if (!form) return [];
    var out = [];
    var nodes = form.querySelectorAll('input, select');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el.id || el.id === 'langSelect' || el.id === 'manualCopyArea' || el.id === 'manualCopyInput') continue;
      if (el.type === 'hidden' || el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'reset') continue;
      out.push(el);
    }
    return out;
  }
  function encodeState() {
    var fields = getFields();
    var obj = {};
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (el.type === 'checkbox') obj[el.id] = el.checked ? 1 : 0;
      else if (el.type === 'radio') { if (el.checked) obj[el.id] = 1; }
      else if (el.value !== '') obj[el.id] = el.value;
    }
    try { return encodeURIComponent(JSON.stringify(obj)); } catch (_) { return ''; }
  }
  function applyHashState() {
    var h = location.hash || '';
    if (h.indexOf('#s=') !== 0) return;
    var raw = h.slice(3);
    if (!raw || raw.length > 4096) return;
    var data;
    try { data = JSON.parse(decodeURIComponent(raw)); } catch (_) { return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    var fields = getFields();
    var changed = false;
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (!Object.prototype.hasOwnProperty.call(data, el.id)) continue;
      var val = data[el.id];
      if (el.type === 'checkbox') {
        el.checked = Boolean(val);
        el.dispatchEvent(new Event('change', { bubbles: true }));
        changed = true;
      } else if (el.type === 'radio') {
        if (val) { el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); changed = true; }
      } else if (typeof val === 'string' || typeof val === 'number') {
        el.value = String(val);
        el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        changed = true;
      }
    }
    if (changed && typeof window.recalc === 'function') { try { window.recalc(); } catch (_) {} }
  }
  function buildSummary() {
    var lines = [document.title || 'TaiOne'];
    for (var i = 0; i < 4; i++) {
      var v = document.getElementById('kpi' + i + 'Val');
      if (!v) continue;
      var txt = (v.textContent || '').trim();
      if (!txt || txt === '—' || txt === '-') continue;
      var card = v.closest('.kpi, .kpi-card, .metric, div');
      var lblEl = card ? card.querySelector('.kpi-label, .label, dt, small, span') : null;
      var lbl = lblEl && lblEl !== v ? (lblEl.textContent || '').trim() : '';
      lines.push(lbl ? (lbl + ': ' + txt) : txt);
    }
    if (lines.length === 1) {
      var dts = document.querySelectorAll('main dt');
      for (var j = 0; j < Math.min(4, dts.length); j++) {
        var dd = dts[j].nextElementSibling;
        if (dd && dd.tagName === 'DD' && (dd.textContent || '').trim() && (dd.textContent || '').trim() !== '—') {
          lines.push((dts[j].textContent || '').trim() + ': ' + (dd.textContent || '').trim());
        }
      }
    }
    var isHttp = /^https?:$/.test(location.protocol);
    var url = '';
    if (isHttp) {
      var enc = encodeState();
      url = location.origin + location.pathname + (location.search || '') + (enc ? '#s=' + enc : '');
      lines.push(url);
    }
    return { title: document.title || 'TaiOne', text: lines.join('\n'), url: url };
  }
  function getMsg(key, fallback) {
    var lang = document.documentElement.lang || 'en';
    var M = (typeof messages === 'object' && messages) ? messages : (window.messages || null);
    if (M) {
      var d = M[lang] || M[lang.split('-')[0]] || M.en;
      if (d && d[key]) return d[key];
    }
    return fallback;
  }
  function initShareResult() {
    applyHashState();
    var btn = document.getElementById('shareResultBtn');
    if (!btn) return;
    var copyBtn = document.getElementById('copyBtn');
    if (copyBtn && typeof MutationObserver !== 'undefined') {
      btn.disabled = !!copyBtn.disabled;
      new MutationObserver(function () { btn.disabled = !!copyBtn.disabled; })
        .observe(copyBtn, { attributes: true, attributeFilter: ['disabled'] });
    }
    btn.addEventListener('click', function () {
      var payload = buildSummary();
      if (navigator.share) {
        var shareData = payload.url ? { title: payload.title, text: payload.text, url: payload.url } : { title: payload.title, text: payload.text };
        navigator.share(shareData).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          fallbackCopy(payload.text, btn);
        });
        return;
      }
      fallbackCopy(payload.text, btn);
    });
  }
  function fallbackCopy(text, btn) {
    var orig = btn.textContent;
    var okMsg = getMsg('shareCopied', 'Copied');
    var showOk = function () {
      btn.textContent = okMsg;
      setTimeout(function () { btn.textContent = getMsg('shareResult', orig); }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showOk).catch(function () { showManual(text); });
    } else {
      showManual(text);
    }
  }
  function showManual(text) {
    var box = document.getElementById('manualCopyBox');
    var area = document.getElementById('manualCopyArea') || document.getElementById('manualCopyInput');
    if (box && area) {
      area.value = text;
      box.hidden = false;
      area.focus();
      area.select();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(initShareResult, 0); });
  else setTimeout(initShareResult, 0);
})();
