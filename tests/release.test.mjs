// Staged releases: clock gating, Asia/Karachi boundaries, holds/dependencies,
// marker handling, asset integrity and the idempotent runner.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import * as G from '../scripts/release/gate.mjs';
import { runRelease, planRelease, EXIT } from '../scripts/release/runner-lib.mjs';

// The staged one-per-day schedule (cancelled; everything was published at once) is kept as a fixture so the gate logic stays tested
const cal = G.loadCalendar(join(import.meta.dirname, 'fixtures', 'staged-calendar.json'));
const realCal = G.loadCalendar();
const at = (iso, hold = []) => G.releaseState({ now: new Date(iso), calendar: cal, hold: new Set(hold) });

test('calendar: five releases, 10:00 Asia/Karachi on consecutive days, in order', () => {
    assert.equal(cal.releases.length, 5);
    assert.deepEqual(cal.releases.map(r => r.at), ['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20'].map(d => `${d}T10:00:00+05:00`));
    for (const r of cal.releases) assert.equal(new Date(r.at).toISOString().slice(11, 19), '05:00:00', 'UTC+5, no DST');
});

test('real calendar: every release is live from 2026-11-15 (published together)', () => {
    assert.equal(G.releaseState({ now: new Date('2026-11-15T12:00:00+05:00'), calendar: realCal, hold: new Set() }).stage, 5);
    assert.equal(G.releaseDate(realCal.releases[3].at), '2026-11-15', 'the picking guide datePublished must equal this');
});

test('the boundary: 09:59:59 PKT is not live, 10:00:00 PKT is (same in UTC)', () => {
    assert.equal(at('2026-11-16T09:59:59+05:00').stage, 0);
    assert.equal(at('2026-11-16T04:59:59Z').stage, 0);
    assert.equal(at('2026-11-16T10:00:00+05:00').stage, 1);
    assert.equal(at('2026-11-16T05:00:00Z').stage, 1);
    assert.equal(at('2026-11-15T23:30:00-05:00').stage, 0, '= 04:30Z = 09:30 PKT');
    assert.equal(at('2026-11-16T00:00:00-05:00').stage, 1, '= 05:00Z = 10:00 PKT');
});

test('a late run catches up every due release; dates use the Karachi calendar day', () => {
    const s = at('2026-11-18T23:59:00+05:00');
    assert.deepEqual(s.ordered, ['day1-inventory-workbook', 'day2-supplier-workbook', 'day3-classroom-pdfs']);
    assert.equal(G.releaseDate('2026-11-19T10:00:00+05:00'), '2026-11-19');
    assert.equal(G.releaseDate('2026-11-19T00:30:00+05:00'), '2026-11-19', 'UTC would say 18th; the site date is the Karachi day');
});

test('holds are independent, but a held release holds its dependents', () => {
    assert.deepEqual(at('2026-11-20T10:00:00+05:00', ['day2-supplier-workbook']).ordered, ['day1-inventory-workbook', 'day3-classroom-pdfs', 'day4-picking-guide', 'day5-reciprocal-links']);
    assert.deepEqual(at('2026-11-20T10:00:00+05:00', ['day4-picking-guide']).ordered, ['day1-inventory-workbook', 'day2-supplier-workbook', 'day3-classroom-pdfs']);
});

test('environment overrides: SCD_RELEASE_NOW, SCD_RELEASE_ALL, SCD_RELEASE_HOLD; bad values fail loudly', () => {
    assert.equal(G.releaseState({ now: G.nowFromEnv({ SCD_RELEASE_NOW: '2026-11-17T10:00:00+05:00' }), calendar: cal, hold: new Set() }).stage, 2);
    assert.equal(G.releaseState({ now: G.nowFromEnv({ SCD_RELEASE_ALL: '1' }), calendar: cal, hold: new Set() }).stage, 5);
    assert.deepEqual([...G.holdsFromEnv({ SCD_RELEASE_HOLD: 'a, b' }, '/nonexistent')], ['a', 'b']);
    assert.throws(() => G.nowFromEnv({ SCD_RELEASE_NOW: 'tomorrow-ish' }), /not a valid instant/);
});

const SRC = `<html><head><meta property="article:published_time" content="2026-07-19" /><script type="application/ld+json">{"@type":"BlogPosting","datePublished":"2026-07-19"}</script></head><body>
<p>Base.<span data-release-until="day1-inventory-workbook"> OLD.</span><span data-release="day1-inventory-workbook"> NEW.</span></p>
<section data-release="day1-inventory-workbook"><p>Size <span data-file-size="supply-chain-disaster-inventory-workbook.xlsx"></span></p></section>
<section data-release="day2-supplier-workbook"><p>LATER</p></section></body></html>`;

test('gateSource: before release nothing leaks; after release markers resolve; output is idempotent', () => {
    const before = G.gateSource(SRC, 'barcode-scanner-excel-inventory.html', at('2026-11-16T09:59:59+05:00'));
    assert.match(before, /OLD\./); assert.doesNotMatch(before, /NEW\.|LATER|data-release|dateModified/);
    const after = G.gateSource(SRC, 'barcode-scanner-excel-inventory.html', at('2026-11-16T10:00:00+05:00'));
    assert.match(after, /NEW\./); assert.doesNotMatch(after, /OLD\.|LATER|data-release|data-file-size/);
    assert.match(after, /Size <span>\d+ KB<\/span>/, 'file size comes from the real file');
    assert.match(after, /"dateModified": "2026-11-16"/); assert.match(after, /article:modified_time" content="2026-11-16"/);
    const s = at('2026-11-16T10:00:00+05:00');
    assert.equal(G.gateSource(after, 'barcode-scanner-excel-inventory.html', s), after, 'gating twice changes nothing');
});

test('gateSource: unknown release ids and unknown asset names fail the build', () => {
    const s = at('2026-11-20T10:00:00+05:00');
    assert.throws(() => G.gateSource('<p data-release="day9-typo">x</p>', 'x.html', s), /unknown release id/);
    assert.throws(() => G.gateSource('<p data-file-size="nope.xlsx"></p>', 'x.html', s), /not in the calendar/);
});

test('sitemap: new article and lastmod appear only when live', () => {
    const xml = '<urlset>\n  <url>\n    <loc>https://www.supplychaindisaster.com/supply-chain-gadgets</loc>\n    <lastmod>2026-11-14</lastmod>\n  </url>\n</urlset>\n';
    const s0 = G.gateSitemap(xml, at('2026-11-15T12:00:00+05:00'));
    assert.equal(s0, xml);
    const s5 = G.gateSitemap(xml, at('2026-11-20T10:00:00+05:00'));
    assert.match(s5, /warehouse-picking-devices<\/loc>\s*<lastmod>2026-11-19</);
    assert.match(s5, /supply-chain-gadgets<\/loc>\s*<lastmod>2026-11-20</);
    assert.equal(G.gateSitemap(s5, at('2026-11-20T10:00:00+05:00')), s5, 'idempotent');
});

test('assets: every asset exists, matches its recorded hash and sits outside public/', () => {
    for (const r of cal.releases) for (const a of r.assets || []) {
        const f = join(G.ASSET_DIR, a.file);
        assert.ok(existsSync(f), a.file);
        assert.equal(createHash('sha256').update(readFileSync(f)).digest('hex'), a.sha256, `${a.file} changed since it was verified`);
        assert.ok(!existsSync(join(G.ROOT, 'public', a.path)), `${a.file} must not be in public/ (it would be live early)`);
    }
});

test('every release marker in a page source names a real release; every release has its content', () => {
    const ids = new Set(cal.releases.map(r => r.id));
    const used = new Set();
    for (const f of readdirSync(G.ROOT).filter(n => n.endsWith('.html'))) {
        for (const m of readFileSync(join(G.ROOT, f), 'utf8').matchAll(/data-release(?:-until)?="([^"]+)"/g)) { assert.ok(ids.has(m[1]), `${f}: unknown release ${m[1]}`); used.add(m[1]); }
    }
    for (const r of cal.releases) assert.ok(used.has(r.id) || (r.publishes || []).length, `${r.id} gates nothing`);
});

// ---- runner ----
const mk = (over = {}) => {
    const events = []; const deploys = [];
    let liveSet = over.live || [];
    const d = {
        now: new Date(over.now || '2026-11-16T10:00:05+05:00'), calendar: cal, hold: new Set(over.hold || []),
        fetchLiveState: async () => (over.unreachable ? (() => { throw new Error('ECONNRESET'); })() : { live: liveSet }),
        deploy: async (holds) => { deploys.push(holds); if (!over.deployDoesNotApply) liveSet = d._after ? d._after(holds) : planRelease({ now: d.now, calendar: cal, hold: new Set(holds) }).state.ordered; },
        verify: async () => over.verifyResult ? over.verifyResult(deploys.length) : { ok: true, checks: [1], failed: [], releasesWithFailures: [] },
        log: (e) => events.push(e),
    };
    return { d, events, deploys, setLive: (l) => { liveSet = l; } };
};
const opts = { sleep: async () => {}, pollMs: 0, waitMs: 5 };

test('runner: deploys once when live is behind, and a second trigger is a no-op (idempotent)', async () => {
    const t = mk();
    assert.equal(await runRelease(t.d, opts), EXIT.OK);
    assert.equal(t.deploys.length, 1);
    assert.equal(await runRelease(t.d, opts), EXIT.OK);
    assert.equal(t.deploys.length, 1, 'retry/duplicate trigger must not deploy again');
    assert.ok(t.events.some(e => e.event === 'noop'));
});

test('runner: nothing due -> no deploy; live site unreachable -> exit 2 without deploying', async () => {
    const early = mk({ now: '2026-11-15T12:00:00+05:00' });
    assert.equal(await runRelease(early.d, opts), EXIT.OK); assert.equal(early.deploys.length, 0);
    const down = mk({ unreachable: true });
    assert.equal(await runRelease(down.d, opts), EXIT.LIVE_UNREACHABLE); assert.equal(down.deploys.length, 0);
});

test('runner: a failed integrity check holds only that release (and dependents); others still go out', async () => {
    const tiny = structuredClone(cal);
    tiny.releases[1].assets[0].sha256 = '0'.repeat(64);           // day 2 asset "changed"
    const t = mk({ now: '2026-11-20T10:00:05+05:00' }); t.d.calendar = tiny;
    t.d.deploy = async (holds) => { t.deploys.push(holds); t.setLive(planRelease({ now: t.d.now, calendar: tiny, hold: new Set(holds) }).state.ordered); };
    assert.equal(await runRelease(t.d, opts), EXIT.OK);
    assert.deepEqual(t.deploys[0], ['day2-supplier-workbook']);
    assert.ok(t.events.some(e => e.event === 'hold' && e.release === 'day2-supplier-workbook'));
});

test('runner: a post-deploy verification failure holds just that release and redeploys once', async () => {
    const t = mk({
        now: '2026-11-18T10:00:05+05:00',
        verifyResult: (n) => n === 1
            ? { ok: false, checks: [1, 2], failed: [{ release: 'day3-classroom-pdfs', name: 'pdf served', detail: 'HTTP 404' }], releasesWithFailures: ['day3-classroom-pdfs'] }
            : { ok: true, checks: [1], failed: [], releasesWithFailures: [] },
    });
    assert.equal(await runRelease(t.d, opts), EXIT.OK);
    assert.equal(t.deploys.length, 2);
    assert.deepEqual(t.deploys[1], ['day3-classroom-pdfs']);
});

test('runner: a failure that cannot be attributed to a release stops with exit 3 (no loop)', async () => {
    const t = mk({ verifyResult: () => ({ ok: false, checks: [1], failed: [{ release: '*', name: '/play', detail: 'HTTP 500' }], releasesWithFailures: [] }) });
    assert.equal(await runRelease(t.d, opts), EXIT.VERIFY_FAILED);
    assert.equal(t.deploys.length, 1);
});
