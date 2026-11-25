// Trust & conversion release: how entry links behave around saved campaigns, the homepage worked example
// (pinned to the real engine), claims on the homepage and About page, and the analytics contract.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './helpers.mjs';   // in-memory localStorage for the engine
import { entryIntent, entryLabel, isInProgress, isResumable } from '../src/logic/play-entry.js';
import { activeSavedCampaign, describeSaved } from '../src/shared/saved-campaign.js';
import { runExample, pickSeed } from '../scripts/make-worked-example.mjs';
import { GameEngine, DEMAND_PROFILES } from '../src/logic/engine.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const p = (s) => new URLSearchParams(s);
const run = (o = {}) => ({ runId: 'r-1', owner: 'guest', industryId: 'fmcg', status: 'active', phase: 'PHASE_PROCUREMENT', chapterNumber: 1, turn: 2, updatedAt: 10, ...o });

// ── Entry links never overwrite or invent a campaign ────────────────────────

test('begin link: starts free FMCG Chapter 1 for a visitor with no campaign in progress', () => {
    assert.deepEqual(entryIntent({ params: p('start=1&industry=fmcg&begin=1'), runs: [], canPlayFree: true }), { kind: 'begin', industryId: 'fmcg' });
    assert.deepEqual(entryIntent({ params: p('begin=1'), runs: [], canPlayFree: true }), { kind: 'begin', industryId: 'fmcg' });
});

test('begin link: ignored when a campaign is in progress, so nothing is started on top of a save', () => {
    for (const phase of ['PHASE_STORY', 'PHASE_PROCUREMENT', 'PHASE_CHAPTER_INTRO']) {
        assert.deepEqual(entryIntent({ params: p('begin=1'), runs: [run({ phase })], canPlayFree: true }), { kind: 'none' }, phase);
    }
});

test('begin link: a finished free Chapter 1 parked on its summary, or a completed/deleted run, does not block a new free run', () => {
    for (const r of [run({ phase: 'PHASE_CHAPTER_SUMMARY' }), run({ status: 'completed' }), run({ cloudDeleted: true })]) {
        assert.equal(entryIntent({ params: p('begin=1'), runs: [r], canPlayFree: true }).kind, 'begin');
    }
});

test('begin link: only the free industry can begin from a link; no access means no action', () => {
    assert.deepEqual(entryIntent({ params: p('begin=1&industry=pharma'), runs: [], canPlayFree: true }), { kind: 'none' });
    assert.deepEqual(entryIntent({ params: p('begin=1&industry=electronics'), runs: [], canPlayFree: true }), { kind: 'none' });
    assert.deepEqual(entryIntent({ params: p('begin=1'), runs: [], canPlayFree: false }), { kind: 'none' });
});

test('resume link: resumes exactly that unfinished run; unknown, finished or deleted runs are ignored', () => {
    const runs = [run({ runId: 'a' }), run({ runId: 'b', phase: 'PHASE_CHAPTER_SUMMARY' }), run({ runId: 'c', status: 'completed' }), run({ runId: 'd', cloudDeleted: true })];
    assert.deepEqual(entryIntent({ params: p('resume=a'), runs, canPlayFree: true }), { kind: 'resume', runId: 'a' });
    assert.deepEqual(entryIntent({ params: p('resume=b'), runs, canPlayFree: true }), { kind: 'resume', runId: 'b' }, 'a parked chapter summary is still resumable (the existing paywall rules apply on resume)');
    for (const id of ['c', 'd', 'nope']) assert.deepEqual(entryIntent({ params: p(`resume=${id}`), runs, canPlayFree: true }), { kind: 'none' }, id);
});

test('plain /play, ?start=1 and ?industry= links never act on their own', () => {
    for (const q of ['', 'start=1', 'start=1&industry=fmcg', 'industry=pharma', 'begin=0']) {
        assert.deepEqual(entryIntent({ params: p(q), runs: [], canPlayFree: true }), { kind: 'none' }, q);
    }
});

test('entry labels distinguish homepage begin, homepage resume, start links and direct visits', () => {
    assert.equal(entryLabel(p('begin=1'), { kind: 'begin' }), 'home_begin');
    assert.equal(entryLabel(p('resume=a'), { kind: 'resume' }), 'home_resume');
    assert.equal(entryLabel(p('start=1'), { kind: 'none' }), 'start_param');
    assert.equal(entryLabel(p(''), { kind: 'none' }), 'direct');
});

test('resumable / in-progress definitions', () => {
    assert.equal(isResumable(run()), true);
    assert.equal(isInProgress(run({ phase: 'PHASE_GAME_OVER' })), false);
    assert.equal(isInProgress(null), false);
});

// ── The homepage's light read of the saved campaign ─────────────────────────

const store = (runs) => ({ getItem: (k) => (k === 'scd_runs_v3' ? JSON.stringify({ version: 3, runs }) : null) });

test('homepage saved-campaign read: most recent in-progress guest run, described by industry, chapter and quarter', () => {
    const s = activeSavedCampaign(store({
        a: run({ runId: 'a', updatedAt: 5, turn: 1 }),
        b: run({ runId: 'b', updatedAt: 9, turn: 7, chapterNumber: 2 }),
        c: run({ runId: 'c', updatedAt: 99, owner: 'acct-1' }),              // another account's run: /play decides, not the homepage
        d: run({ runId: 'd', updatedAt: 98, status: 'completed' }),
        e: run({ runId: 'e', updatedAt: 97, phase: 'PHASE_CHAPTER_SUMMARY' }),
        f: run({ runId: 'f', updatedAt: 96, cloudDeleted: true }),
    }));
    assert.deepEqual(s, { runId: 'b', industryId: 'fmcg', text: 'Consumer goods (FMCG) · Chapter 2 · quarter 3 of 4' });
});

test('homepage saved-campaign read: nothing saved, corrupt or blocked storage → null (the normal free CTA)', () => {
    assert.equal(activeSavedCampaign(store({})), null);
    assert.equal(activeSavedCampaign({ getItem: () => '{not json' }), null);
    assert.equal(activeSavedCampaign({ getItem: () => { throw new Error('blocked'); } }), null);
    assert.equal(activeSavedCampaign(undefined), null);
});

test('describeSaved: quarter within the chapter, chapter complete, unknown industry', () => {
    assert.equal(describeSaved(run({ turn: 4 })), 'Consumer goods (FMCG) · Chapter 1 · quarter 4 of 4');
    assert.equal(describeSaved(run({ turn: 5, chapterNumber: 2 })), 'Consumer goods (FMCG) · Chapter 2 · quarter 1 of 4');
    assert.equal(describeSaved(run({ phase: 'PHASE_CHAPTER_SUMMARY' })), 'Consumer goods (FMCG) · Chapter 1 complete');
    assert.equal(describeSaved(run({ industryId: 'pharma' })), 'Pharmaceuticals · Chapter 1 · quarter 2 of 4');
    assert.match(describeSaved(run({ industryId: 'x' })), /^Your campaign/);
});

// ── Homepage worked example = real engine output ────────────────────────────

const ex = JSON.parse(read('src/data/worked-example.json'));
const home = read('index.html');
const fmt = (n) => new Intl.NumberFormat('en-US').format(n);

test('worked example: the stored file is exactly what the real engine produces for its seed (and the seed is the first clean one)', () => {
    assert.equal(pickSeed(), ex.seed);
    assert.deepEqual(runExample(ex.seed), ex);
});

test('worked example: it tells the order story (1,000 ordered, arrives next quarter, too late for Q1 customers)', () => {
    assert.equal(ex.decision.ordered, 1000);
    assert.equal(ex.decision.expectedArrival, 2);
    assert.equal(ex.q1.unitsReceived, 0);
    assert.ok(ex.q1.unfilled > 0, 'Q1 customers really went unfilled');
    assert.equal(ex.q2.unitsReceived, ex.decision.expectedReachStock);
    assert.equal(ex.q1.crisis, null);
    assert.equal(ex.q2.crisis, null);
});

test('worked example: every figure on the homepage matches the recorded run', () => {
    const section = home.slice(home.indexOf('id="example"'), home.indexOf('SOCIAL PROOF BAR'));
    const text = section.replace(/<[^>]*>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ');
    const needed = [
        ex.startingStock, ex.decision.ordered, ex.q1.demand, ex.q1.sales, ex.q1.unfilled,
        ex.decision.expectedReachStock, ex.decision.ordered - ex.decision.expectedReachStock,
        ex.q2.demand, ex.q2.sales, ex.q2.unfilled, ex.q2.waitingBefore,
    ];
    for (const n of needed) assert.ok(text.includes(fmt(n)), `homepage example shows ${fmt(n)}`);
    assert.ok(text.includes(ex.decision.supplier), 'names the supplier');
    assert.match(text, /not a player/i);
    assert.match(text, /another run .* can turn out differently/i);
    // the table rows
    for (const [q, r] of [['Q1', ex.q1], ['Q2', ex.q2]]) {
        const row = section.match(new RegExp(`<th scope="row">${q}</th>([\\s\\S]*?)</tr>`))[1].replace(/<[^>]*>/g, ' ').trim().split(/\s+/).map(x => Number(x.replace(/,/g, '')));
        assert.deepEqual(row, [r.waitingBefore, r.demand, r.unitsReceived, r.sales, r.unfilled], q);
    }
});

// ── Homepage hero and claims ────────────────────────────────────────────────

test('homepage hero: one decision-based promise, one dominant free action, sample report secondary', () => {
    const hero = home.slice(home.indexOf('<section class="hp-hero"'), home.indexOf('WORKED EXAMPLE'));
    assert.match(hero, /Can you keep customers supplied/);
    assert.match(hero, /without running out of cash\?/);
    assert.equal((hero.match(/class="hp-btn-primary"/g) || []).length, 1, 'a single dominant action');
    assert.match(hero, /href="\/play\?start=1&amp;industry=fmcg&amp;begin=1"[^>]*>\s*Play Chapter 1 free/);
    assert.match(hero, /id="hp-sample-btn"[^>]*>\s*View a sample report/);
    assert.match(hero, /No account or card needed/);
    assert.match(hero, /four quarterly decisions/);
    assert.doesNotMatch(hero, /minutes|hours/i, 'no completion-time claim without data');
});

test('homepage and About: no unsupported figures (bullwhip 5%→40%, completion times)', () => {
    for (const f of ['index.html', 'about.html']) {
        const t = read(f);
        assert.doesNotMatch(t, /40%\+|40% or more overordering/, `${f}: bullwhip percentage`);
        assert.doesNotMatch(t, /10(–|&ndash;)15 minutes|2\.5 hours|2–3 minutes/, `${f}: completion time`);
        assert.doesNotMatch(t, /costs real companies millions|not hypotheticals/, `${f}: overclaim`);
    }
    assert.match(home, /sloanreview\.mit\.edu\/article\/the-bullwhip-effect-in-supply-chains/);
});

test('homepage: the after-Chapter-1 block leads with the next challenge and keeps per-campaign counts apart from totals', () => {
    const b = home.slice(home.indexOf('id="after-chapter-1"'), home.indexOf('<!-- FREE -->'));
    assert.match(b, /Chapter 2, the bullwhip effect/);
    assert.match(b, /each with 10 chapters \(40 quarterly turns per campaign\)/);
    assert.match(b, /\$7\.99/);
    assert.match(b, /data-sample-report/);
    assert.match(home, /class="hp-trust-row"[^]*href="\/about"[^]*href="\/refund"[^]*restore=1[^]*href="\/contact"/);
});

// ── About page ──────────────────────────────────────────────────────────────

test('About: the modelling facts quoted match the engine', () => {
    const about = read('about.html');
    const e = new GameEngine();
    e.init('fmcg', true, 0, { archetypeId: 'balanced' });
    e.advanceFromChapterIntro();
    e.makeDecision(0);
    // The base demand is what remains with no story or start-position modifier and the standard price
    e.state.modifiers = { leadTime: 0, unitCost: 1, customerSatisfaction: 100 };
    e.state.archetypeModifiers = {};
    const est = e.estimateTurn({ supplierId: 'standard', shippingId: 'standard', pricingId: 'standard', inspectionId: 'standard', orderQuantity: 1000, safetyStockTarget: 500 });
    assert.equal(est.expectedDemand, 1000);
    assert.match(about, /data-model="demand">1,000</);
    assert.match(about, new RegExp(`data-model="swing">${Math.round(DEMAND_PROFILES.fmcg.swing * 100)}%<`));
    assert.ok(est.arrivesOnTurn > e.state.turn, 'orders arrive after the quarter they are placed in');
    assert.match(about, /never helps the quarter it was placed in/);
});

test('About: maker, relationship claims limited to what is verifiable, sources, disclaimers and the buyer paths', () => {
    const about = read('about.html');
    assert.match(about, /Ahmad Faruqi/);
    assert.doesNotMatch(about, /NextTrack Systems/i, 'no corporate-relationship claim without owner confirmation');
    assert.match(about, /Lemon Squeezy, the merchant of record/);
    assert.match(about, /not affiliated with, endorsed by or accredited by ASCM\/APICS/);
    assert.match(about, /sloanreview\.mit\.edu\/article\/the-bullwhip-effect-in-supply-chains/);
    assert.match(about, /ascm\.org\/learning-development\/certifications-credentials\/cscp/);
    for (const href of ['/contact', '/refund', '/pricing', '/play?upgrade=1&amp;restore=1']) assert.ok(about.includes(`href="${href}"`), href);
    assert.match(about, /\$7\.99 USD, one time/);
    assert.match(about, /data-sample-report/);
});

test('refund wording is one policy everywhere: 7-day technical-issue refund, never 14 days', () => {
    for (const f of ['refund.html', 'pricing.html', 'about.html', 'index.html', 'src/i18n/pregame.js']) {
        const t = read(f);
        assert.match(t, /7-day/i, `${f} states the 7-day window`);
        assert.doesNotMatch(t, /\b14[- ]days?\b|fourteen[- ]day/i, `${f} has no 14-day refund wording`);
    }
});

// ── Analytics contract ──────────────────────────────────────────────────────

test('analytics: existing event names stay; the two new signals exist with placement parameters', () => {
    const src = ['src/ui/pregame-page.js', 'src/dashboard.js', 'src/ui/paywall.js', 'src/logic/checkout-flow.js', 'src/ui/intro-complete.js', 'src/pricing.js']
        .map(read).join('\n');
    for (const name of ['pregame_view', 'start_click', 'resume_started', 'run_started', 'game_start', 'first_turn_complete', 'free_scenario_complete', 'core_offer_view', 'checkout_start']) {
        assert.ok(src.includes(`'${name}'`), `${name} still tracked`);
    }
    assert.match(read('src/home.js'), /track\('home_cta_click', \{ placement: el\.dataset\.cta, visitor, has_save: Boolean\(saved\) \}\)/);
    // track() adds its own `variant` (page variant) after the params, so a param of that name would be silently overwritten
    assert.doesNotMatch(read('src/home.js'), /track\('home_cta_click', \{[^}]*\bvariant\b/);
    assert.match(read('src/ui/sample-report.js'), /track\('sample_report_open', \{ placement: opts\.placement \|\| 'unknown' \}\)/);
    for (const [file, placement] of [['src/ui/pregame-page.js', 'pregame_hero'], ['src/pricing.js', 'pricing'], ['src/ui/intro-complete.js', 'debrief'], ['src/ui/reviews-section.js', 'reviews_empty'], ['src/home.js', 'home'], ['src/about.js', 'about']]) {
        assert.ok(read(file).includes(placement), `${file} labels its sample-report placement`);
    }
    // a start from a device that already has runs is labelled, so it never counts as a first run
    assert.match(read('src/ui/pregame-page.js'), /kind: 'returning'/);
});
