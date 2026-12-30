import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { isAllowedPreviewFile } from './preview.mjs';
import { validateDirectoryNames } from './directory-names.mjs';
import { loadProfile } from './test-profile.mjs';

const require = createRequire(import.meta.url);
const { messages, detectLanguage } = require('../locales.js');
const {
  LAW_META,
  isLawReviewDue,
  fmtGbp,
  fmtSignedGbp,
  fmtGbpPence,
  fmtSignedGbpPence,
  fmtWeeks,
  formatPenceForInput,
  parseGbpPenceStrict,
  parseIntStrict,
  normalizeStateRuntime,
  parseScenarioHash,
  parseScenarioHashStatus,
  encodeScenarioHash,
  evaluateRuntimeWithDrafts,
  computeUkSsp
} = require('../app.js');
const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

test('R219 test scope is versioned, linked and distinguishes draft from verified coverage', t => {
  const plan = loadProfile(process.cwd());
  assert.ok(!plan.reasons.includes('missing'), 'Restore tools/test-profile.json');
  assert.match(read('docs/HANDOFF.md'), /\]\(\.\.\/tools\/test-profile\.json\)/);
  if (plan.status !== 'planned') t.diagnostic('R219 scope pending. Structural verification only. Run test-profile.mjs --require-confirmed before delivery.');
});

test('manual update instructions require a visible update control', () => {
  const page = read('index.html');
  assert.match(page, /<html\b[^>]*\blang="en"[^>]*\bdata-region="GB"/);
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);
});

test('(A) class UK GB-National region UI: single-locale en Beta dictionary, complete labels, safe fallback', () => {
  assert.deepEqual(Object.keys(messages), ['en']);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]), lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(), lang + ' ' + field);
    for (const [, field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field], field);
  }
  assert.equal(detectLanguage(['en-GB']), 'en');
  assert.equal(detectLanguage(['en-US']), 'en');
  assert.equal(detectLanguage(['cy-GB']), 'en');
  assert.equal(detectLanguage(['zh-TW']), 'en');
  assert.equal(detectLanguage([], 'fr-FR'), 'en');
});

test('all 24 independent-hand-calculation Oracles in tools/oracles/index.json match computeUkSsp exactly', () => {
  const oracleDoc = JSON.parse(read('tools/oracles/index.json'));
  assert.equal(oracleDoc.cases.length, 24);
  for (const c of oracleDoc.cases) {
    assert.equal(c.origin, 'independent-hand-calculation', c.id);
    const res = computeUkSsp(c.input, { evaluationDate: c.evaluationDate });
    assert.equal(res.ok, true, `${c.id} should evaluate ok`);
    assert.equal(res.ruleSetId, c.ruleVersion, `${c.id}.ruleSetId`);
    for (const [k, exp] of Object.entries(c.expected)) {
      const actual = res[k];
      if (typeof exp === 'boolean') {
        assert.equal(actual, exp, `${c.id}.${k}`);
      } else {
        assert.equal(String(actual), String(exp), `${c.id}.${k}`);
      }
    }
  }
});

test('strict API validation: *Pence safe-int only, unknown keys rejected, explicit undefined rejected across all 3 paths', () => {
  // *Pence accepts safe integers only
  for (const badVal of ['45000', '450.00', ['45000'], 450.5, null, true, NaN, -1, 10000001]) {
    const r = computeUkSsp({ awePence: badVal });
    assert.equal(r.ok, false, `should reject awePence=${JSON.stringify(badVal)}`);
    assert.equal(r.actionsAllowed, false);
    assert.equal(r.errorField, 'awePence');
  }

  // Conflicting aweGbp + awePence rejected
  assert.equal(computeUkSsp({ aweGbp: '450.00', awePence: 45000 }).ok, false);

  // Unknown keys / legacy aliases (*Major / *Minor) strictly rejected
  for (const badObj of [{ aweMajor: 450 }, { aweMinor: 45000 }, { foo: 1 }]) {
    assert.equal(computeUkSsp(badObj).ok, false);
    assert.equal(evaluateRuntimeWithDrafts(badObj, {}).ok, false);
    assert.equal(evaluateRuntimeWithDrafts({}, badObj).ok, false);
    assert.throws(() => normalizeStateRuntime(badObj), TypeError);
    assert.throws(() => encodeScenarioHash(badObj), TypeError);
  }
  assert.equal(computeUkSsp({}, { bogusOpt: true }).ok, false);
  assert.equal(evaluateRuntimeWithDrafts({}, {}, { bogusOpt: true }).ok, false);

  // Explicit undefined on ANY own key strictly rejected across all 3 paths
  assert.equal(computeUkSsp({ evaluationDate: undefined }).ok, false);
  assert.equal(computeUkSsp({}, { evaluationDate: undefined }).ok, false);
  assert.equal(evaluateRuntimeWithDrafts({}, {}, { evaluationDate: undefined }).ok, false);
  assert.equal(computeUkSsp({ aweGbp: undefined }).ok, false);
  assert.equal(computeUkSsp({ awePence: undefined }).ok, false);
  assert.equal(computeUkSsp({ taxYear: undefined }).ok, false);
  assert.equal(evaluateRuntimeWithDrafts({ awePence: undefined }, {}).ok, false);
  assert.equal(evaluateRuntimeWithDrafts({}, { awePence: undefined }).ok, false);
  assert.throws(() => normalizeStateRuntime({ awePence: undefined }), TypeError);

  // Explicit evaluationDate rejects malformed strings/dates
  for (const badDate of [null, '', ' ', ' 2026-04-06', '2026-04-06 ', ['2026-04-06'], '2026-02-30', '2026/04/06', 20260406]) {
    assert.equal(computeUkSsp({ evaluationDate: badDate }).ok, false);
    assert.equal(computeUkSsp({}, { evaluationDate: badDate }).ok, false);
    assert.equal(evaluateRuntimeWithDrafts({}, {}, { evaluationDate: badDate }).ok, false);
  }

  // Zero silent clamping on normalizeStateRuntime, encodeScenarioHash, evaluateRuntimeWithDrafts
  assert.throws(() => normalizeStateRuntime({ awePence: -1 }), RangeError);
  assert.throws(() => normalizeStateRuntime({ awePence: 999999999 }), RangeError);
  assert.throws(() => normalizeStateRuntime({ qualifyingDaysPerWeek: 0 }), RangeError);
  assert.throws(() => normalizeStateRuntime({ qualifyingDaysPerWeek: 8 }), RangeError);
  assert.throws(() => normalizeStateRuntime({ sickQualifyingDays: 211 }), RangeError);
  assert.throws(() => normalizeStateRuntime({ taxYear: '2024' }), RangeError);
  assert.throws(() => encodeScenarioHash({ qualifyingDaysPerWeek: 9 }), RangeError);
  assert.equal(evaluateRuntimeWithDrafts({ awePence: -1 }, {}).ok, false);
  assert.equal(evaluateRuntimeWithDrafts({ qualifyingDaysPerWeek: 0 }, {}).ok, false);
  assert.equal(evaluateRuntimeWithDrafts({ sickQualifyingDays: 211 }, {}).ok, false);

  // Strict TypeError guards on ALL exported fmt* formatters
  for (const bad of [null, undefined, '100', NaN, Infinity, -Infinity, {}, [], true]) {
    assert.throws(() => fmtGbp(bad), TypeError);
    assert.throws(() => fmtSignedGbp(bad), TypeError);
    assert.throws(() => fmtGbpPence(bad), TypeError);
    assert.throws(() => fmtSignedGbpPence(bad), TypeError);
    assert.throws(() => fmtWeeks(bad, 5), TypeError);
    assert.throws(() => formatPenceForInput(bad), TypeError);
  }
  assert.throws(() => fmtGbpPence(12.5), TypeError);
  assert.throws(() => fmtSignedGbpPence(12.5), TypeError);
  assert.throws(() => formatPenceForInput(12.5), TypeError);
  assert.throws(() => formatPenceForInput(-1), RangeError);

  assert.equal(fmtGbp(-0.004), '£0.00');
  assert.equal(fmtGbp(-0.5), '−£0.50');
  assert.equal(fmtSignedGbp(80.25), '+£80.25');
  assert.equal(fmtSignedGbp(-0.004), '£0.00');
  assert.equal(fmtGbpPence(12325), '£123.25');
  assert.equal(fmtSignedGbpPence(8025), '+£80.25');
  assert.equal(fmtWeeks(10, 5), '2.0');
  assert.equal(formatPenceForInput(45000), '450.00');

  // P1-02: Draft path must NOT mix GBP and Pence or accept non-strings
  assert.equal(evaluateRuntimeWithDrafts({}, { awePence: 100 }).ok, false);
  assert.equal(evaluateRuntimeWithDrafts({}, { aweGbp: 100 }).ok, false);
  assert.equal(evaluateRuntimeWithDrafts({}, { aweGbp: [100] }).ok, false);
  assert.equal(evaluateRuntimeWithDrafts({}, { aweGbp: 100n }).ok, false);
  const okDraft = evaluateRuntimeWithDrafts({}, { aweGbp: '100.03', qualifyingDaysPerWeek: '3', sickQualifyingDays: '2' });
  assert.equal(okDraft.ok, true);
  assert.equal(okDraft.awePence, 10003);
  assert.equal(okDraft.totalSspPence, 5335);

  // P1-03: Reflect.ownKeys() catches non-enumerable & Symbol keys; non-plain objects throw TypeError
  const nonEnum = {};
  Object.defineProperty(nonEnum, 'x', { value: undefined, enumerable: false });
  assert.equal(computeUkSsp(nonEnum).ok, false);
  assert.equal(evaluateRuntimeWithDrafts(nonEnum, {}).ok, false);
  assert.throws(() => normalizeStateRuntime(nonEnum), TypeError);
  const symObj = { [Symbol('k')]: 1 };
  assert.equal(computeUkSsp(symObj).ok, false);
  assert.equal(evaluateRuntimeWithDrafts(symObj, {}).ok, false);
  assert.throws(() => normalizeStateRuntime(symObj), TypeError);
  for (const nonPlain of [new Date(), [], new Map(), /re/]) {
    assert.throws(() => computeUkSsp(nonPlain), TypeError);
    assert.throws(() => computeUkSsp({}, nonPlain), TypeError);
    assert.throws(() => evaluateRuntimeWithDrafts(nonPlain, {}), TypeError);
    assert.throws(() => evaluateRuntimeWithDrafts({}, nonPlain), TypeError);
    assert.throws(() => evaluateRuntimeWithDrafts({}, {}, nonPlain), TypeError);
    assert.throws(() => normalizeStateRuntime(nonPlain), TypeError);
    assert.throws(() => encodeScenarioHash(nonPlain), TypeError);
  }

  // P2-04: Cross-field consistency between taxYear and evaluationDate
  assert.throws(() => computeUkSsp({ taxYear: '2025', evaluationDate: '2026-04-06' }), RangeError);
  assert.throws(() => computeUkSsp({ taxYear: '2026' }, { evaluationDate: '2025-12-30' }), RangeError);
  assert.throws(() => evaluateRuntimeWithDrafts({ taxYear: '2025' }, {}, { evaluationDate: '2026-04-06' }), RangeError);
  const derived25 = computeUkSsp({ evaluationDate: '2025-12-30' });
  assert.equal(derived25.ok, true);
  assert.equal(derived25.state.taxYear, '2025');
  assert.equal(derived25.taxYear, '2025');

  // P2-05: Exact BigInt formatting without Number float precision loss
  assert.equal(formatPenceForInput(9007199254740993n), '90071992547409.93');
  assert.equal(fmtGbpPence(9007199254740993n), '£90,071,992,547,409.93');
  assert.equal(fmtSignedGbpPence(-9007199254740993n), '−£90,071,992,547,409.93');
});

test('strict URL hash parser rejects unknown (#x=1, #section), mixed unknown, duplicate, and out-of-range hashes', () => {
  assert.equal(parseScenarioHashStatus('').status, 'none');
  assert.equal(parseScenarioHashStatus('#').status, 'none');
  const h = encodeScenarioHash({ taxYear: '2026', awePence: 11000, qualifyingDaysPerWeek: 3, sickQualifyingDays: 6 });
  const valid = parseScenarioHashStatus(h);
  assert.equal(valid.status, 'valid');
  assert.deepEqual(valid.state, { taxYear: '2026', awePence: 11000, qualifyingDaysPerWeek: 3, sickQualifyingDays: 6 });
  assert.equal(parseScenarioHash(h)?.awePence, 11000);

  for (const badHash of [
    '#x=1',
    '#section',
    '#t=2026&x=1',
    '#t=2026&t=2025',
    '#w=10000&w=20000',
    '#t=2024&w=45000',
    '#q=0',
    '#q=8',
    '#d=211',
    '#w=-100'
  ]) {
    assert.equal(parseScenarioHashStatus(badHash).status, 'invalid', `should reject hash: ${badHash}`);
    assert.equal(parseScenarioHash(badHash), null, `parseScenarioHash should return null: ${badHash}`);
  }
});

test('LAW_META statutory metadata, timeline boundaries (2025-04-06..2027-04-05), and Europe/London reviewDue', () => {
  assert.equal(LAW_META.region, 'GB');
  assert.equal(LAW_META.jurisdiction, 'GB-National');
  assert.equal(LAW_META.taxYear, 2026);
  assert.equal(LAW_META.effectiveFrom, '2026-04-06');
  assert.equal(LAW_META.effectiveTo, '2027-04-05');
  assert.equal(LAW_META.reviewDue, '2027-04-06');
  assert.equal(LAW_META.timeZone, 'Europe/London');
  assert.equal(LAW_META.officialUrl, 'https://www.gov.uk/statutory-sick-pay');

  assert.equal(computeUkSsp({ evaluationDate: '2025-04-05' }).status, 'notApplicable');
  assert.equal(computeUkSsp({ evaluationDate: '2025-04-06' }).ruleSetId, 'uk-ssp-2025');
  assert.equal(computeUkSsp({ evaluationDate: '2026-04-05' }).ruleSetId, 'uk-ssp-2025');
  assert.equal(computeUkSsp({ evaluationDate: '2026-04-06' }).ruleSetId, 'uk-ssp-2026');
  assert.equal(computeUkSsp({ evaluationDate: '2027-04-05' }).ruleSetId, 'uk-ssp-2026');
  assert.equal(computeUkSsp({ evaluationDate: '2027-04-06' }).status, 'notApplicable');

  const dueDayLondon = new Date('2027-04-06T00:00:00+01:00');
  assert.equal(isLawReviewDue(new Date(+dueDayLondon - 1)), false);
  assert.equal(isLawReviewDue(dueDayLondon), true);
});

test('static HTML sync: traceRuleVal has no hardcoded date and default hero matches engine', () => {
  const html = read('index.html');
  assert.match(html, /<code id="traceRuleVal">uk-ssp-2026<\/code>/);
  const defRes = computeUkSsp();
  assert.equal(defRes.ok, true);
  assert.ok(html.includes(`<output id="heroPayOut" dir="ltr">${fmtGbpPence(defRes.totalSspPence)}</output>`));
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html, offlineHTML(), 'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  const release = read('version.js').trim().match(/^const RELEASE = '(v(?:\d{3}|[1-9]\d{3,}))';$/)?.[1];
  assert.ok(release, 'Unrecognized version.js');
  assert.ok(html.includes(read('version.js').trim()));
  const homeUrlRe = /^https:\/\/peterkuo\.github\.io\/webApps\/?$/;
  const feedbackUrlRe = /^https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?/;
  const staticHtml = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, m => m.slice(0, m.indexOf('>') + 1))
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
  const badRefs = [];
  for (const m of staticHtml.matchAll(/<([a-zA-Z][\w:-]*)\b([^>]*)>/g)) {
    const tag = m[1].toLowerCase();
    for (const am of m[2].matchAll(/\b(href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/gi)) {
      const val = (am[2] ?? am[3] ?? am[4] ?? '').trim();
      if (!val || val.startsWith('#') || val.startsWith('data:') || val.startsWith('blob:')) continue;
      if (tag === 'a' && am[1].toLowerCase() === 'href' && (homeUrlRe.test(val) || feedbackUrlRe.test(val))) continue;
      badRefs.push(`${tag}[${am[1]}=${val}]`);
    }
  }
  assert.deepEqual(badRefs, [], 'Unexpected external/local href or src in offline.html');
  assert.doesNotMatch(staticHtml, /google-site-verification/i);
  assert.doesNotMatch(html, /goatcounter/i);
  assert.match(html, /id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /id="feedback" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?app=[^"&]+&amp;lang=en"/);
  const indexHtml = read('index.html');
  const fbVerMatch = /https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?[^"'<>]*?(?:\?|&amp;|&)v=(v\d{3,})/.exec(indexHtml);
  if (fbVerMatch) assert.equal(fbVerMatch[1], release, 'feedback ?v= must match version.js (R142)');
  assert.match(indexHtml, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="moreApps"[\s\S]*?<\/dialog>/);
  assert.doesNotMatch(indexHtml.replace(/<dialog\b[\s\S]*?<\/dialog>/, ''), /id="moreApps"|https:\/\/peterkuo\.github\.io\/webApps\//);
  assert.doesNotMatch(read('style.css'), /@import\b|url\(/i);
  assert.match(indexHtml, /href="\.\/offline.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {
    document: {
      addEventListener(type, fn) { if (type === 'keydown') keydown = fn; },
      getElementById(id) { assert.equal(id, 'offline'); return { click() { calls++; } }; }
    }
  });
  for (const [ctrlKey, metaKey] of [[false, true], [true, false], [false, false]]) {
    keydown({ ctrlKey, metaKey, key: 's', cancelable: true, preventDefault() {} });
  }
  assert.equal(calls, 2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/project/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url), url);
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope, './');
  assert.equal(manifest.start_url, './');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('Help distinguishes browser and installed updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  assert.doesNotMatch(file, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking', 'latest', 'updated', 'updateFailed', 'checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.equal(messages.en.checkUpdate, 'Check for updates and install');
  assert.match(page, /<dialog\b(?:(?!<\/dialog>)[\s\S])*id="update"/);
  assert.match(messages.en.fixedVersion, /never updates itself/);
});

test('reserve extra space below the top inset', () => {
  assert.match(read('index.html'), /viewport-fit=cover/);
  const css = read('style.css');
  assert.match(css, /calc\(env\(safe-area-inset-top,\s*0px\) \+ var\(--top-gap\)\)/);
  assert.match(css, /--top-gap:\s*[1-9]\d*px/);
});

test('localized public directory names (all 18 languages)', () => {
  const names = JSON.parse(read('tools/directory-names.json'));
  validateDirectoryNames(names, 'uk-ssp');
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/uk-ssp/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location: new URL(url), navigator: { onLine: online }, window: { self, top: frame ? {} : self },
      document, fetch: (u, options) => { hits.push([new URL(u), options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length, 0);
    document.visibilityState = 'visible';
    for (let i = 0; i < 2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=en&room=private#private', 'index.html']) {
    const hits = simulate(entry + suffix);
    assert.equal(hits.length, 1);
    const [[u, options]] = hits;
    assert.equal(u.origin + u.pathname, 'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()], ['p', 't', 'rnd']);
    assert.equal(u.searchParams.get('p'), '/uk-ssp/');
    assert.equal(u.searchParams.get('t'), 'uk-ssp');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.referrerPolicy, 'origin');
  }
  for (const addr of ['file:///uk-ssp/index.html', 'http://localhost/uk-ssp/',
    'https://example.org/uk-ssp/', entry + 'other.html', entry + 'offline.html', entry + 'nested/']) {
    assert.equal(simulate(addr).length, 0);
  }
  assert.equal(simulate(entry, false).length, 0);
  assert.equal(simulate(entry, true, true).length, 0);
});

test('preview server allows every local asset referenced by index.html and sw.js', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/project/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) files.add(url);
  for (const tag of read('index.html').replace(/<!--[\s\S]*?-->/g, '').matchAll(/<script\b[^>]*>/gi)) {
    const src = /\ssrc\s*=\s*(?:"([^"]+)"|'([^']*)'|([^\s>]+))/i.exec(tag[0]);
    if (!src) continue;
    const url = src[1] || src[2] || src[3];
    if (/^(?:https?:|data:|\/\/)/i.test(url)) continue;
    const rel = decodeURIComponent(url.split(/[?#]/)[0]).replace(/^\.\//, '');
    assert.ok(isAllowedPreviewFile(rel) && existsSync(rel), 'Missing or blocked local script: ' + rel);
  }
  for (const f of files) {
    if (f === './') continue;
    const rel = f.split(/[?#]/)[0].replace(/^\.\//, '');
    assert.ok(isAllowedPreviewFile(rel), 'preview.mjs must allow ' + rel);
  }
});

test('interactive controls with ids in index.html are wired in scripts', () => {
  const html = read('index.html');
  const scripts = readdirSync('.').filter(f => f.endsWith('.js') && f !== 'sw.js').map(read).join('\n');
  const dialogFormCloseIds = new Set(
    [...html.matchAll(/<form[^>]*method="dialog"[^>]*>[\s\S]*?<\/form>/gi)]
      .flatMap(m => [...m[0].matchAll(/<button\b[^>]*\bid="([^"]+)"/gi)].map(b => b[1]))
  );
  for (const [, tag, id] of html.matchAll(/<(button|select|input)\b[^>]*\bid="([^"]+)"/gi)) {
    if (dialogFormCloseIds.has(id)) continue;
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wired = new RegExp(`(['"\`#])${escaped}\\b`).test(scripts);
    assert.ok(wired, `Orphan <${tag} id="${id}"> in index.html is never referenced by any script`);
  }
});

test('archive builder refuses networked, unlicensed or unsupported storage copies', () => {
  const html = read('offline.html'), license = read('LICENSE');
  const version = html.match(/const RELEASE = '(v\d+)';/)[1];
  assert.match(fixedHTML(html, version, license), /Content-Security-Policy/);
  assert.throws(() => fixedHTML(html.replace('</body>', '<script>fetch(url)</script></body>'), version, license));
  assert.throws(() => fixedHTML(html, version, ''));
  assert.throws(() => fixedHTML(html.replace('</body>', '<script>localStorage.clear()</script></body>'), version, license));
});
