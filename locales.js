'use strict';

// (A)-class UK (GB-National) regional Beta dictionary [en] (R127 / R130 / R266).
const messages = {
  "en": {
    "name": "English (UK)",
    "appTitle": "UK Statutory Sick Pay (SSP)",
    "regionBadge": "UK · 2026/27",
    "lawReviewText": "UK 2026/27 Statutory Sick Pay reform (6 April 2026: Day-1 pay, LEL abolished, lower of £123.25/wk or 80% AWE). Check gov.uk/statutory-sick-pay for 6 April 2027 updates.",
    "language": "Language",
    "auto": "Automatic",
    "help": "Help & Settings",
    "close": "Close",
    "undo": "Undo",
    "undoBtn": "Undo",
    "undoAction": "Undo previous step",
    "redoAction": "Redo next step",
    "share": "Share app link",
    "shareCopied": "App link copied to clipboard.",
    "titleCopied": "App title copied.",
    "shareFailed": "Could not share automatically. Copy the link manually.",
    "storageRecoveryMsg": "Saved settings used a newer or unreadable format. Running on safe defaults.",
    "storageRecoverBtn": "Reset saved data",
    "storageConflictMsg": "Another tab updated the saved inputs.",
    "storageReloadBtn": "Reload saved data",
    "orphanLockConfirmMsg": "Active write lock detected. Confirm other tabs are closed to unlock.",
    "orphanLockConfirmBtn": "Other tabs closed — unlock",
    "mirrorSyncWarn": "Saved in v2 (v1 compatibility mirror sync limited).",
    "errorRecovery": "Unexpected error. Reset inputs or reload the page.",
    "dateNotApplicableHint": "The evaluation date is outside the covered UK SSP tax years (6 April 2025 – 5 April 2027).",
    "invalidHashHint": "The shared scenario link contains invalid, duplicate, or out-of-range parameters. Edit any field or press Reset to continue.",
    "heroLabel2026": "Statutory Sick Pay (2026/27 Reform)",
    "heroLabel2025": "Statutory Sick Pay (2025/26 Legacy)",
    "statusPaused": "Check input",
    "status2026FlatFmt": "Day-1 · Flat £123.25/wk",
    "status2026AweFmt": "Day-1 · 80% AWE ({rate}/wk)",
    "status2026Zero": "£0.00 · No Payable SSP",
    "status2025Eligible": "Legacy · £118.75/wk (3 Wait Days)",
    "status2025LelBlocked": "Blocked · Below £125 LEL",
    "status2025WaitBlocked": "Blocked · 3 Waiting Days",
    "heroSub2026Fmt": "{days} payable QDs × {rate}/wk ({qds} QDs/wk) · 0 waiting days · {gain} vs 2025/26",
    "heroSub2025Fmt": "{days} payable QDs ({wait} unpaid wait) × {rate}/wk · 2026/27 would pay {ssp2026}",
    "heroSubZeroFmt": "0 payable qualifying days · {note}",
    "heroSubZeroAwe": "Enter positive Average Weekly Earnings (AWE) to calculate 80% SSP",
    "heroSubZeroDays": "Enter at least 1 sick qualifying day",
    "heroSubZeroLel": "2025/26 required AWE ≥ £125.00/wk (abolished 6 April 2026)",
    "heroSubZeroWait": "2025/26 required a PIW of ≥ 4 consecutive calendar days and excluded the first 3 qualifying days as unpaid waiting days",
    "bar2026Label": "2026/27 Reform",
    "bar2025Label": "2025/26 Legacy",
    "barGainLabel": "April 2026 Gain",
    "kpiWeeklyLabel": "Weekly SSP Rate",
    "kpiWeekly2026FlatSub": "Capped at £123.25/wk flat rate (80% AWE is higher)",
    "kpiWeekly2026AweSub": "80% of AWE (1-wk CEIL shown; exact rational precision kept until period total)",
    "kpiWeekly2025FlatSub": "2025/26 flat rate £118.75/wk (AWE ≥ £125.00 LEL)",
    "kpiWeekly2025ZeroSub": "£0.00 — below 2025/26 £125.00/wk Lower Earnings Limit",
    "kpiDailyLabel": "Indicative Daily Rate",
    "kpiDailySubFmt": "{rate}/wk ÷ {qds} QDs/wk (period total uses exact rational CEIL)",
    "kpiDaysLabel": "Payable Qualifying Days",
    "kpiDaysFmt": "{days} days ({weeks} wks)",
    "kpiDaysSub2026Fmt": "0 waiting days · max 28 wks ({maxDays} QDs){capNote}",
    "kpiDaysSub2025Fmt": "{wait} unpaid waiting days · max 28 wks ({maxDays} QDs){capNote}",
    "kpiDaysCappedNote": " · capped at 28 wks",
    "kpiGainLabel": "April 2026 Reform Impact",
    "kpiGainSubFmt": "2026/27 {ssp2026} vs 2025/26 {ssp2025} ({dayDiff} paid days)",
    "insight2026NewlyEligibleFmt": "April 2026 Reform unlocks {ssp2026} for you ({days} payable days from Day 1 at {rate}/wk). Under 2025/26 rules this spell paid £0.00 ({legacyReason}). SSP is taxable via PAYE and offset by occupational/company sick pay.",
    "insight2026GainFmt": "2026/27 pays {ssp2026} ({days} QDs from Day 1 at {rate}/wk) — {gain} more than 2025/26 ({ssp2025}, {days2025} QDs after 3 waiting days). SSP is taxable via PAYE (Income Tax & Class 1 NIC if above thresholds); company sick pay offsets SSP.",
    "insight2025CompareFmt": "Viewing 2025/26 legacy rules (requires PIW ≥ 4 consecutive calendar days): {ssp2025} ({days2025} payable QDs after {wait} waiting days). From 6 April 2026, the same absence pays {ssp2026} ({gain} difference; spells straddling 6 April 2026 follow HMRC transitional rules).",
    "insightZeroFmt": "No SSP payable for the current inputs ({reason}). SSP is taxable via PAYE and offset by contractual/company sick pay.",
    "legacyReasonLel": "AWE below £125.00/wk LEL",
    "legacyReasonWait": "3 unpaid waiting days",
    "legacyReasonBoth": "below £125.00 LEL and ≤3 waiting days",
    "presetSectionLabel": "Quick UK SSP Scenarios (2026/27 vs 2025/26)",
    "presetFullTime": "Full-Time · 2 Wks",
    "presetPartTime": "Part-Time · 80% AWE",
    "presetShort3Day": "Short · 3 Days",
    "presetMax28Wk": "Max · 28 Weeks",
    "taxYearLabel": "Tax Year Rule Set (6 April 2026 Employment Rights Act)",
    "taxYear2026Btn": "2026/27 Reform (Day-1 · 80% AWE)",
    "taxYear2025Btn": "2025/26 Legacy (3 Wait · £125 LEL)",
    "aweLabel": "Average Weekly Earnings — AWE (GBP/wk, 8-Week Reference)",
    "setCrossoverBtn": "= ~£154.06 Cap",
    "qdsLabel": "Qualifying Days / Week (1–7)",
    "sickDaysLabel": "Sick Qualifying Days (0–210)",
    "setMax28Btn": "= 28 Wks",
    "sickDaysHintFmt": "Max 28 weeks = {maxDays} QDs at {qds} QDs/wk{capNote}",
    "sickDaysCappedHint": " · exceeds 28-wk statutory cap",
    "sickDaysWithinHint": " · within 28-wk cap",
    "invalidGbpFmt": "Enter an AWE amount from {min} to {max} using a decimal dot (no commas).",
    "invalidQdsFmt": "Enter whole qualifying days per week from 1 to 7.",
    "invalidSickDaysFmt": "Enter whole sick qualifying days from 0 to 210.",
    "formulaRuleBar": "Exact BigInt pence (HMRC CEIL) · 2026/27 Day-1 & min(80% AWE, £123.25) · Max 28 wks · PAYE taxable",
    "traceLabel": "Active rule:",
    "shareIncludeScenarioLabel": "Include my earnings & absence # link when sharing",
    "shareResultBtn": "Share",
    "copySummary": "Copy",
    "exportCsvBtn": "CSV",
    "exportCsvAria": "Export UK Statutory Sick Pay breakdown as UTF-8 CSV",
    "csvExported": "UK SSP breakdown CSV exported.",
    "printBtn": "Print",
    "printAria": "Print A4 UK Statutory Sick Pay breakdown",
    "reset": "Reset",
    "resetDone": "Reset to default 2026/27 scenario (£450/wk · 5 QDs/wk · 10 sick QDs).",
    "shareSuccess": "Summary ready to share.",
    "copied": "UK SSP summary copied.",
    "copiedSuccess": "UK SSP summary & scenario link copied.",
    "copyFallback": "Automatic copy unavailable — copy the selected text below.",
    "copyManualHint": "Select and copy the UK Statutory Sick Pay summary:",
    "sharePublicText": "UK Statutory Sick Pay (SSP) Calculator — 6 April 2026 Employment Rights Act Day-1 pay, LEL abolished & 80% AWE / £123.25 weekly rate vs 2025/26 legacy rules.",
    "summaryTemplate": "UK SSP ({taxYear}, AWE {awe}/wk, {qds} QDs/wk, {sickDays} sick QDs): Total {total} ({payableDays} payable QDs, {wait} wait days, {weekly}/wk, {daily}/day) | 2026/27 {ssp2026} vs 2025/26 {ssp2025} ({gain} reform diff).",
    "disclaimerShort": "Local informational estimate only (Employment Rights Act 2026/27 & SSCBA 1992). SSP is taxable via PAYE and offset by occupational/company sick pay. Verify on gov.uk/statutory-sick-pay.",
    "csvColItem": "Line Item",
    "csvColValue": "Value",
    "csvColUnit": "Unit",
    "rulesHeading": "6 April 2026 UK Statutory Sick Pay Reform (Employment Rights Act)",
    "rulesBody": "From 6 April 2026, UK Statutory Sick Pay (SSP) is paid from Day 1 of sickness absence (the previous 3 unpaid waiting days are abolished) and the Lower Earnings Limit (LEL, previously £125/wk) is removed so all eligible employees qualify regardless of earnings. The weekly SSP rate is the lower of £123.25/wk (uprated from £118.75/wk in 2025/26) or 80% of Average Weekly Earnings (AWE; exact 80% crossover at £154.0625/wk), payable for up to 28 weeks (28 × qualifying days per week). Per SSCBA 1992 s. 157 and SSP General Regulations Reg. 11, multi-day totals retain exact rational precision before rounding UP to the next whole penny at the payment-period total. Under 2025/26 legacy rules, a Period of Incapacity for Work (PIW) of at least 4 consecutive calendar days is required with 3 unpaid waiting days.",
    "scopeHeading": "PAYE Tax, National Insurance, Transitional Rules & Company Sick Pay",
    "scopeBody": "SSP is treated as taxable earnings paid through payroll (PAYE): Income Tax and Class 1 National Insurance apply if your total pay in the pay period exceeds personal thresholds. If your employer pays contractual or occupational company sick pay, it offsets statutory SSP (you do not receive SSP on top of full company sick pay). Sickness spells straddling 6 April 2026 are subject to HMRC transitional rules; linked PIWs within 56 days and agency/director special rules are excluded from this single-spell estimator.",
    "disclaimerHeading": "Privacy & Local Calculation",
    "disclaimerBody": "All calculations run 100% locally in exact integer British pence (BigInt) on your device. Your earnings and absence inputs stay on your device and are omitted from shared links unless you explicitly opt in.",
    "pastTitle": "Version history",
    "pastCurrent": "Current version",
    "pastHint": "Open a fixed version in a new tab with separate settings, or download its HTML file. Your current app stays unchanged.",
    "openPast": "Open",
    "savePast": "Download",
    "pastAll": "Show all versions",
    "pastLoading": "Loading…",
    "pastEmpty": "No earlier versions available.",
    "pastUnavailable": "Connect to the internet and reopen version history to retry.",
    "installApple": "In Safari, tap Share → Add to Home Screen → Add.",
    "installAndroid": "In Chrome, open the ⋮ menu and choose Install app or Add to Home screen. Follow the prompts.",
    "download": "Download offline HTML",
    "browserUpdates": "Your browser checks for updates automatically when you open this page.",
    "updates": "To update this installed app, select “Check for updates and install”. The new version takes effect next time you open it.",
    "downloadHelp": "Save the current version as a standalone offline HTML file. This does not update the installed app. Download the HTML again for newer versions.",
    "fixedVersion": "This offline HTML file never updates itself automatically, even online. Download it again for a newer version.",
    "author": "TaiOne sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.",
    "moreApps": "More apps by TaiOne ↗",
    "moreAppsAria": "Explore more apps by TaiOne",
    "feedback": "Report issue / suggestion / wish",
    "clear": "Reset",
    "checkUpdate": "Check for updates and install",
    "checking": "Checking…",
    "latest": "Already up to date.",
    "updated": "Update saved. It will apply next time you open the app.",
    "updateFailed": "Update failed. Try again when online."
  }
};

function matchLanguage(tag) {
  if (!tag) return null;
  const low = String(tag).toLowerCase();
  if (low === 'en' || low.startsWith('en-')) return 'en';
  return null;
}

function detectLanguage(list, single) {
  const candidates = Array.isArray(list) && list.length ? list : (single ? [single] : []);
  for (const tag of candidates) {
    const matched = matchLanguage(tag);
    if (matched) return matched;
  }
  return 'en';
}


/* taione-share-result-i18n */
;(function(){
  var _sr = {"en":{"shareResult":"Share Result","shareCopied":"Result & link copied"},"zh-TW":{"shareResult":"分享結果","shareCopied":"已複製試算結果與連結"},"zh-HK":{"shareResult":"分享結果","shareCopied":"已複製試算結果與連結"},"zh-CN":{"shareResult":"分享结果","shareCopied":"已复制试算结果与链接"},"ja":{"shareResult":"結果を共有","shareCopied":"試算結果とリンクをコピーしました"},"ko":{"shareResult":"결과 공유","shareCopied":"계산 결과와 링크를 복사했습니다"},"de":{"shareResult":"Ergebnis teilen","shareCopied":"Ergebnis & Link kopiert"},"fr":{"shareResult":"Partager le résultat","shareCopied":"Résultat et lien copiés"},"es":{"shareResult":"Compartir resultado","shareCopied":"Resultado y enlace copiados"},"pt":{"shareResult":"Compartilhar resultado","shareCopied":"Resultado e link copiados"},"it":{"shareResult":"Condividi risultato","shareCopied":"Risultato e link copiati"},"nl":{"shareResult":"Resultaat delen","shareCopied":"Resultaat en link gekopieerd"},"sv":{"shareResult":"Dela resultat","shareCopied":"Resultat och länk kopierade"},"da":{"shareResult":"Del resultat","shareCopied":"Resultat og link kopieret"},"nb":{"shareResult":"Del resultat","shareCopied":"Resultat og lenke kopiert"},"no":{"shareResult":"Del resultat","shareCopied":"Resultat og lenke kopiert"},"pl":{"shareResult":"Udostępnij wynik","shareCopied":"Skopiowano wynik i link"},"ar":{"shareResult":"مشاركة النتيجة","shareCopied":"تم نسخ النتيجة والرابط"},"hi":{"shareResult":"परिणाम साझा करें","shareCopied":"परिणाम और लिंक कॉपी किए गए"},"id":{"shareResult":"Bagikan Hasil","shareCopied":"Hasil & tautan disalin"},"ms":{"shareResult":"Kongsi Hasil","shareCopied":"Hasil & pautan disalin"},"th":{"shareResult":"แชร์ผลลัพธ์","shareCopied":"คัดลอกผลลัพธ์และลิงก์แล้ว"},"vi":{"shareResult":"Chia sẻ kết quả","shareCopied":"Đã sao chép kết quả và liên kết"},"fil":{"shareResult":"Ibahagi ang Resulta","shareCopied":"Nakopya ang resulta at link"},"ru":{"shareResult":"Поделиться","shareCopied":"Результат и ссылка скопированы"},"tr":{"shareResult":"Sonucu Paylaş","shareCopied":"Sonuç ve bağlantı kopyalandı"},"bn":{"shareResult":"ফলাফল শেয়ার করুন","shareCopied":"ফলাফল ও লিঙ্ক কপি হয়েছে"}};
  if (typeof messages === 'object' && messages) {
    for (var _k in messages) {
      if (!Object.prototype.hasOwnProperty.call(messages, _k)) continue;
      var _src = _sr[_k] || _sr[_k.split('-')[0]] || _sr.en;
      var _o = messages[_k];
      if (!_o || typeof _o !== 'object') continue;
      var _add = {};
      if (!_o.shareResult) _add.shareResult = _src.shareResult;
      if (!_o.shareCopied) _add.shareCopied = _src.shareCopied;
      if (Object.keys(_add).length) {
        if (Object.isExtensible(_o)) Object.assign(_o, _add);
        else if (Object.isExtensible(messages)) messages[_k] = Object.freeze(Object.assign({}, _o, _add));
      }
    }
  }
})();
if (typeof module !== 'undefined') {
  module.exports = { messages, matchLanguage, detectLanguage };
}
