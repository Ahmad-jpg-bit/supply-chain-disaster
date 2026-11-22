// Guided FMCG Chapter 1 — order timing at three moments, and the same-conditions replay.
// Every statement is checked against what the engine really recorded: ordered vs received
// units, "due" vs "arrived", units (not orders) of unfilled demand, older saves, and the
// fairness of the replay (external draws that decisions cannot change).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withSeed, digest } from './helpers.mjs';
import { GameEngine, GAME_PHASES } from '../src/logic/engine.js';
import { orderOutlook, resultTiming, incomingNow } from '../src/logic/order-timing.js';
import { canReplaySame, replayStart, chapterOutcome, compareOutcomes } from '../src/logic/replay-conditions.js';
import { buildTurnStory } from '../src/logic/turn-story.js';
import { buildSnapshot, restoreSnapshot } from '../src/logic/save-game.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { CHAPTER_SCENARIOS } from '../src/data/scenarios-expanded.js';

const CH1 = CHAPTERS[0];
const base = { supplierId: 'standard', shippingId: 'standard', pricingId: 'standard', inspectionId: 'standard', safetyStockTarget: 500 };

/** Fresh Guided FMCG Chapter 1 engine at the first procurement decision. */
function start(conditions = { seed: 12345 }) {
    const e = new GameEngine();
    e.init('fmcg', true, 0, conditions);
    e.advanceFromChapterIntro();
    e.makeDecision(0);
    return e;
}
/** Play the rest of Chapter 1 from the current procurement decision, one decision function call per quarter. */
function playChapter(e, decide) {
    let guard = 0;
    while (e.state.phase !== GAME_PHASES.CHAPTER_SUMMARY && guard++ < 10) {
        e.prepareTurnCrisis();
        e.processTurn({ ...base, ...decide(e.state.turn, e) });
        if (e.state.phase === GAME_PHASES.STORY) e.makeDecision(0);
    }
    return e;
}

// ── The engine's timing: what the lines rely on ─────────────────────────────

test('an order is received at the start of the quarter it is due, never in the quarter it was placed', () => {
    withSeed(7, () => {
        const e = start();
        const q1 = e.estimateTurn({ ...base, orderQuantity: 1000 });
        assert.ok(q1.arrivesOnTurn > e.state.turn, 'lead time is at least one quarter');
        e.prepareTurnCrisis();
        e.processTurn({ ...base, orderQuantity: 1000 });
        const r1 = e.state.history[0];
        assert.deepEqual(r1.receipts, [], 'nothing was due in Q1');
        assert.equal(r1.unitsReceived, 0);
        assert.equal(e.state.inTransit[0].placedOnTurn, 1);
        assert.equal(e.state.inTransit[0].orderedUnits, 1000);
    });
});

test('receipts name the order, its ordered quantity and the units that really reached stock', () => {
    withSeed(7, () => {
        const e = start();
        // Inspection finds some faulty units, so fewer units reach stock than were ordered
        e.prepareTurnCrisis();
        e.processTurn({ ...base, orderQuantity: 1000, supplierId: 'budget', inspectionId: 'rigorous' });
        e.makeDecision(0);
        const est = e.estimateTurn({ ...base, orderQuantity: 0 });
        e.prepareTurnCrisis();
        e.processTurn({ ...base, orderQuantity: 0 });
        const q2 = e.state.history[1];
        const due = e.state.history[0].arrivesOnTurn + (e.state.history[0].crisis?.effects?.transitDelay || 0);
        if (due === 2) {
            assert.equal(q2.receipts.length, 1);
            assert.equal(q2.receipts[0].placedOnTurn, 1);
            assert.equal(q2.receipts[0].ordered, 1000);
            assert.equal(q2.receipts[0].units, q2.unitsReceived);
            assert.ok(q2.receipts[0].units <= 1000);
        }
        assert.ok(est.arrivesOnTurn >= 3);
    });
});

// ── Before submission ───────────────────────────────────────────────────────

test('before submitting: quantity and expected arrival side by side, and the order can never help this quarter', () => {
    withSeed(11, () => {
        const e = start();
        const o = orderOutlook(e.estimateTurn({ ...base, orderQuantity: 1000, inspectionId: 'none' }), e.state);
        assert.match(o.headline, /^1,000 units · Expected arrival Q\d$/);
        assert.match(o.detail, /Arrives after this quarter's customers, so it can't help them\./);
        assert.match(o.detail, /delay event could push it later/);
        assert.doesNotMatch(o.detail, /in time|before this quarter/i);
        assert.equal(o.arrivesOnTurn, e.estimateTurn({ ...base, orderQuantity: 1000, inspectionId: 'none' }).arrivesOnTurn);
    });
});

test('before submitting: the estimate follows supplier and shipping choices', () => {
    withSeed(11, () => {
        const e = start();
        const slow = orderOutlook(e.estimateTurn({ ...base, orderQuantity: 800, supplierId: 'budget', shippingId: 'economy' }), e.state);
        const fast = orderOutlook(e.estimateTurn({ ...base, orderQuantity: 800, supplierId: 'premium', shippingId: 'charter' }), e.state);
        assert.ok(fast.arrivesOnTurn < slow.arrivesOnTurn, 'faster choices arrive earlier');
        assert.match(slow.headline, new RegExp(`Q${slow.arrivesOnTurn}$`));
        assert.match(fast.headline, new RegExp(`Q${fast.arrivesOnTurn}$`));
    });
});

test('before submitting: faulty units removed by inspection are shown as fewer units reaching stock', () => {
    withSeed(11, () => {
        const e = start();
        const est = e.estimateTurn({ ...base, orderQuantity: 1000, supplierId: 'budget', inspectionId: 'rigorous' });
        assert.ok(est.arrivingUnits < 1000);
        const o = orderOutlook(est, e.state);
        assert.match(o.headline, new RegExp(`^1,000 units \\(about ${est.arrivingUnits.toLocaleString('en-US')} reach your stock\\) · Expected arrival`));
    });
});

test('before submitting: no order, and an order that lands after the chapter ends', () => {
    withSeed(11, () => {
        const e = start();
        assert.equal(orderOutlook(e.estimateTurn({ ...base, orderQuantity: 0 }), e.state).headline, 'No order this quarter');
        e.state.turn = 4;                                   // last quarter of Chapter 1
        const o = orderOutlook(e.estimateTurn({ ...base, orderQuantity: 500 }), e.state);
        assert.match(o.detail, /after this chapter ends \(Q4\)/);
    });
});

// ── At the results ──────────────────────────────────────────────────────────

const rec = (o = {}) => ({
    turn: 3, demand: 1000, sales: 600, backlog: 97, backlogBefore: 0, missedSales: 97, inventory: 0, orderQuantity: 1000,
    arrivesOnTurn: 4, unitsReceived: 0, receipts: [], crisis: null, ...o,
});

test('results: a shortage is stated in units of demand, with the order timing as separate facts', () => {
    const t = resultTiming(rec(), 4);
    assert.match(t, /^97 units of customer demand went unfilled in Q3\./);
    assert.match(t, /Your Q3 order \(1,000 units\) is due in Q4 — after Q3's customers had bought\./);
    assert.doesNotMatch(t, /orders? (went|were) unfilled|would have|could have|should have|because|prevent|too late|faster shipping/i);
});

test('results: one unfilled unit is singular, and nothing is claimed when all demand was met', () => {
    assert.match(resultTiming(rec({ backlog: 1 }), 4), /^1 unit of customer demand went unfilled/);
    const ok = resultTiming(rec({ backlog: 0, missedSales: 0, sales: 1000, inventory: 300 }), 4);
    assert.doesNotMatch(ok, /unfilled/);
    assert.match(ok, /No earlier order was due this quarter\. Your Q3 order/);
});

test('results: a recorded receipt names its order and separates ordered from received', () => {
    const full = resultTiming(rec({ backlog: 0, unitsReceived: 960, receipts: [{ placedOnTurn: 2, ordered: 960, units: 960 }] }), 4);
    assert.match(full, /Your Q2 order arrived: 960 units reached your stock\./);
    const part = resultTiming(rec({ backlog: 0, unitsReceived: 960, receipts: [{ placedOnTurn: 2, ordered: 1000, units: 960 }] }), 4);
    assert.match(part, /Your Q2 order arrived: 960 of the 1,000 units ordered reached your stock\./);
});

test('results: several deliveries in one quarter are summed and attributed to their quarters', () => {
    const t = resultTiming(rec({ backlog: 0, unitsReceived: 1500, receipts: [{ placedOnTurn: 1, ordered: 800, units: 700 }, { placedOnTurn: 2, ordered: 800, units: 800 }] }), 4);
    assert.match(t, /Orders from Q1 and Q2 arrived: 1,500 units reached your stock\./);
});

test('results: a delayed order shows its real due quarter; one due after the chapter says so', () => {
    const delayed = resultTiming(rec({ turn: 2, arrivesOnTurn: 3, crisis: { effects: { transitDelay: 1 } } }), 4);
    assert.match(delayed, /is due in Q4 \(delayed from Q3\)/);
    const edge = resultTiming(rec({ turn: 4, arrivesOnTurn: 5 }), 4);
    assert.match(edge, /is due in Q5, after this chapter ends — after Q4's customers had bought/);
});

test('results: no order, and a supply cut where the shipped amount is not recorded', () => {
    assert.match(resultTiming(rec({ orderQuantity: 0 }), 4), /You didn't order in Q3, so nothing new is on the way\./);
    const cut = resultTiming(rec({ crisis: { effects: { capacityCut: 0.2 } } }), 4);
    assert.match(cut, /Your Q3 order is due in Q4/);
    assert.doesNotMatch(cut, /1,000 units\) is due/);
});

test('results: a quarter saved before receipts were recorded still reads accurately (aggregate only)', () => {
    const old = rec({ backlog: 0, unitsReceived: 900 });
    delete old.receipts;
    const t = resultTiming(old, 4);
    assert.match(t, /900 units from earlier orders reached your stock\./);
    assert.doesNotMatch(t, /Your Q\d order arrived/);
    assert.equal(resultTiming(null), null);
});

test('results: the real engine record produces a line consistent with its own numbers', () => {
    withSeed(21, () => {
        const e = start();
        playChapter(e, (q) => ({ orderQuantity: q === 1 ? 600 : 1000 }));
        for (const r of e.state.history) {
            const t = resultTiming(r, 4);
            assert.ok(t.length > 20);
            if (r.backlog > 0) assert.ok(t.includes(`${r.backlog.toLocaleString('en-US')} unit`));
            if (r.unitsReceived > 0) assert.ok(t.includes(r.unitsReceived.toLocaleString('en-US')), `Q${r.turn}: ${t}`);
        }
    });
});

test('story card: with the timing line the card states arrivals once and counts waiting demand in units; otherwise unchanged', () => {
    const r = { ...rec(), startingInventory: 100, backlogBefore: 0, profit: 1, revenue: 1, totalCost: 0, holdingCost: 0, pricing: 'Standard Pricing', defectsPassed: 0, defectsFound: 0, safetyBreach: false, worldEchoes: [] };
    const plain = buildTurnStory(r);
    assert.match(plain.happened, /97 orders are still waiting/);
    assert.equal(plain.timing, null);
    assert.ok(plain.contributions.some(c => /due in Q4 and can only be sold once they arrive/.test(c.text)));
    const timed = buildTurnStory({ ...r, _timing: resultTiming(r, 4) });
    assert.match(timed.happened, /97 units are still unfilled/);
    assert.ok(timed.timing.startsWith('97 units of customer demand went unfilled in Q3.'));
    assert.ok(!timed.contributions.some(c => /due in Q4|arrived in time/.test(c.text)));
});

// ── At the next decision ────────────────────────────────────────────────────

test('next decision: a shipment due this quarter is labelled due, not arrived', () => {
    withSeed(31, () => {
        const e = start();
        e.prepareTurnCrisis();
        e.processTurn({ ...base, orderQuantity: 800, supplierId: 'premium', shippingId: 'charter' });
        e.makeDecision(0);
        const o = e.state.inTransit[0];
        const line = incomingNow(e.state);
        if (o.arrivesOnTurn <= e.state.turn) {
            assert.equal(line.kind, 'due');
            assert.match(line.text, /^Your Q1 order is due this quarter: [\d,]+( of the [\d,]+ units ordered| units) will reach your stock before customers buy\.$/);
            assert.doesNotMatch(line.text, /arrived|received/i);
            assert.equal(line.text.includes(((o.usableUnits + o.passedDefects)).toLocaleString('en-US')), true);
        } else {
            assert.equal(line.kind, 'later');
            assert.match(line.text, new RegExp(`^Nothing is due this quarter\\. Your Q1 order \\(.*\\) is due in Q${o.arrivesOnTurn}\\.$`));
            assert.doesNotMatch(line.text, /arrived|received/i);
        }
    });
});

test('next decision: after a delivery was processed it is described as arrived in its quarter', () => {
    withSeed(31, () => {
        const e = start();
        e.prepareTurnCrisis();
        e.processTurn({ ...base, orderQuantity: 800, supplierId: 'premium', shippingId: 'charter' });
        e.makeDecision(0);
        e.prepareTurnCrisis();
        e.processTurn({ ...base, orderQuantity: 400 });
        e.makeDecision(0);
        const last = e.state.lastTurnResult;
        const line = incomingNow(e.state);
        if (last.unitsReceived > 0 && !e.state.inTransit.some(o => o.arrivesOnTurn <= e.state.turn)) {
            assert.equal(line.kind, 'received');
            assert.match(line.text, /^Your Q1 order arrived in Q2: /);
        }
        assert.ok(line.text.length > 10);
    });
});

test('next decision: several due shipments, shipments of unknown origin, and nothing on the way', () => {
    const state = (inTransit, extra = {}) => ({ turn: 3, history: [{}, {}], inTransit, lastTurnResult: null, ...extra });
    const ship = (o) => ({ usableUnits: 400, passedDefects: 0, arrivesOnTurn: 3, ...o });
    assert.match(incomingNow(state([ship({ placedOnTurn: 1 }), ship({ placedOnTurn: 2 })])).text, /^Orders from Q1 and Q2 are due this quarter: 800 units will reach your stock before customers buy\.$/);
    assert.match(incomingNow(state([ship({}), ship({ placedOnTurn: 2 })])).text, /^800 units from earlier orders are due this quarter and will reach your stock before customers buy\.$/);
    assert.match(incomingNow(state([ship({ placedOnTurn: 1, plannedArrival: 2 })])).text, /\(delayed from Q2\)/);
    assert.match(incomingNow(state([ship({ placedOnTurn: 2, arrivesOnTurn: 5 })])).text, /^Nothing is due this quarter\. Your Q2 order \(400 units\) is due in Q5\.$/);
    // Faulty units removed by inspection: ordered and received are kept apart
    assert.match(incomingNow(state([ship({ placedOnTurn: 1, orderedUnits: 1000, usableUnits: 972 })])).text, /^Your Q1 order is due this quarter: 972 of the 1,000 units ordered will reach your stock before customers buy\.$/);
    assert.match(incomingNow(state([ship({ placedOnTurn: 1, orderedUnits: 1000, usableUnits: 972, arrivesOnTurn: 5 })])).text, /Your Q1 order \(972 of the 1,000 units ordered\) is due in Q5/);
    // Last quarter's receipt names the quarter it arrived in, for one order or several
    const last = { turn: 2, unitsReceived: 2065, receipts: [{ placedOnTurn: 1, ordered: 1000, units: 972 }, { placedOnTurn: 0, ordered: 1100, units: 1093 }] };
    assert.match(incomingNow({ turn: 3, history: [{}, {}], inTransit: [], lastTurnResult: last }).text, /^Orders from Q0 and Q1 arrived in Q2: 2,065 units reached your stock\.$/);
    assert.match(incomingNow(state([ship({ arrivesOnTurn: 5 })])).text, /^Nothing is due this quarter\. 400 units are on the way, due in Q5\.$/);
    assert.equal(incomingNow(state([])).kind, 'none');
    assert.equal(incomingNow({ turn: 1, history: [], inTransit: [] }), null, 'first quarter: nothing to say yet');
});

// ── Older saves ─────────────────────────────────────────────────────────────

test('a save from before this release (no order bookkeeping, no receipts) opens and plays on', () => {
    withSeed(41, () => {
        const e = start({});                                  // an unseeded run, as before this release
        e.prepareTurnCrisis();
        e.processTurn({ ...base, orderQuantity: 900 });
        e.makeDecision(0);
        const gs = JSON.parse(JSON.stringify(buildSnapshot(e)));
        // Strip every field this release added, as an old save would be
        for (const o of gs.inTransit) { delete o.placedOnTurn; delete o.plannedArrival; delete o.orderedUnits; }
        for (const o of gs.snapshot.state.inTransit) { delete o.placedOnTurn; delete o.plannedArrival; delete o.orderedUnits; }
        for (const h of gs.history) { delete h.receipts; delete h.demandVariance; }
        delete gs.snapshot.state.conditionsSeed; delete gs.snapshot.state.replay; delete gs.snapshot.state.runKind;

        const e2 = new GameEngine();
        e2.init('fmcg', true, 0);
        restoreSnapshot(e2, gs);
        assert.equal(e2.state.conditionsSeed, null);
        assert.equal(e2.conditionsSpec(), null, 'no same-conditions replay for runs without a seed');
        const line = incomingNow(e2.state);   // the old shipment's source is unknown: an aggregate, never a made-up order
        assert.doesNotMatch(line.text, /Your Q\d order/);
        assert.match(line.text, /\d+ units/);
        e2.prepareTurnCrisis();
        e2.processTurn({ ...base, orderQuantity: 500 });
        const r = e2.state.lastTurnResult;
        assert.ok(Array.isArray(r.receipts));
        assert.ok(resultTiming(r, 4).length > 10);
        assert.equal(resultTiming(e2.state.history[0], 4).includes('NaN'), false);
    });
});

test('a seeded run keeps its seed and replay baseline through save and resume', () => {
    withSeed(41, () => {
        const e = start({ seed: 99 });
        e.state.replay = { attempt: 2, baseline: { attempt: 1, outcome: { quarters: 4, unitsShort: 10, stillWaiting: 0, endingStock: 5, profit: 1 } } };
        const gs = JSON.parse(JSON.stringify(buildSnapshot(e)));
        const e2 = new GameEngine();
        e2.init('fmcg', true, 0);
        restoreSnapshot(e2, gs);
        assert.equal(e2.state.conditionsSeed, 99);
        assert.deepEqual(e2.state.replay, e.state.replay);
    });
});

// ── Same-conditions replay: fairness ────────────────────────────────────────

/** What the outside world did, per quarter — nothing the player controls. */
const externals = (e) => e.state.history.map(h => ({ turn: h.turn, variance: h.demandVariance, crisis: h.crisis?.id ?? null, event: h.demandEvent }));

const cautious = (q) => ({ orderQuantity: 400, supplierId: 'budget', shippingId: 'economy', pricingId: 'premium', inspectionId: 'none', safetyStockTarget: 0 });
const bold = (q) => ({ orderQuantity: 1600, supplierId: 'premium', shippingId: 'express', pricingId: 'discount', inspectionId: 'rigorous', safetyStockTarget: 1500 });

test('replay conditions: different decisions face the same starting position, event order, surprise events and demand variation', () => {
    withSeed(51, () => {
        const original = start({ seed: 424242 });
        playChapter(original, cautious);
        assert.equal(original.state.phase, GAME_PHASES.CHAPTER_SUMMARY);
        const again = replayStart(original, CH1);
        assert.ok(again, 'a seeded, completed Chapter 1 can be replayed');

        // Even a different global random stream cannot matter
        withSeed(999, () => {
            const replay = new GameEngine();
            replay.init('fmcg', true, 0, again.conditions);
            replay.state.replay = again.replay;
            replay.advanceFromChapterIntro();
            replay.makeDecision(0);
            assert.equal(replay.state.startingArchetype.id, original.state.startingArchetype.id);
            assert.equal(replay.state.inventory, originalStartInventory(original));
            assert.deepEqual(replay.state.shuffledScenarios[CH1.id].map(s => s.id), original.state.shuffledScenarios[CH1.id].map(s => s.id));
            assert.equal(replay.state.currentScenario.id, original.state.history.length ? original.state.shuffledScenarios[CH1.id][0].id : null);
            playChapter(replay, bold);

            assert.deepEqual(externals(replay), externals(original), 'same surprise events and demand variation in every quarter');
            const a = original.state.history.map(h => h.profit);
            const b = replay.state.history.map(h => h.profit);
            assert.notDeepEqual(a, b, 'outcomes do change with the decisions');
            assert.equal(replay.state.replay.attempt, 2);
        });
    });
});

const originalStartInventory = (e) => Math.round(1500 * e.state.startingArchetype.inventoryMultiplier);

test('replay conditions: surprise events (including delays and supply cuts) are identical for any decisions, across many seeds', () => {
    let withCrisis = 0;
    const kinds = new Set();
    for (let seed = 1; seed <= 60; seed++) {
        const a = start({ seed });
        const spec = a.conditionsSpec();
        playChapter(a, cautious);
        const b = new GameEngine();
        b.init('fmcg', true, 0, spec);
        b.advanceFromChapterIntro();
        b.makeDecision(0);
        playChapter(b, bold);
        assert.deepEqual(externals(b), externals(a), `seed ${seed}`);
        for (const x of externals(a)) if (x.crisis) { withCrisis++; kinds.add(x.crisis); }
    }
    assert.ok(withCrisis >= 20 && kinds.size >= 4, `the sample must include real events (${withCrisis} events, ${[...kinds]})`);
});

test('replay conditions: identical decisions give identical outcomes (twice)', () => {
    const seed = 777;
    const order = CHAPTER_ORDER();
    const run = () => withSeed(Math.floor(Math.random() * 1e6) + 1, () => {
        const e = new GameEngine();
        e.init('fmcg', true, 0, { seed, archetypeId: 'balanced', scenarioOrder: { [CH1.id]: order } });
        e.advanceFromChapterIntro();
        e.makeDecision(0);
        playChapter(e, bold);
        return digest(e);
    });
    const first = run();
    const second = run();
    assert.deepEqual(second, first);
});
function CHAPTER_ORDER() {
    return CHAPTER_SCENARIOS[CH1.id].map(s => s.id).reverse();
}

test('replay conditions: draws are per-quarter streams, so what the player does cannot shift later quarters', () => {
    const external = (preRoll) => {
        const e = start({ seed: 31337 });
        for (let q = 1; q <= 3; q++) {
            if (preRoll) e.prepareTurnCrisis();            // the UI pre-rolls the crisis; legacy callers don't
            e.processTurn({ ...base, orderQuantity: q * 300 });
            if (e.state.phase === GAME_PHASES.STORY) e.makeDecision(0);
        }
        return externals(e);
    };
    assert.deepEqual(external(true), external(false));
    const other = (() => { const e = start({ seed: 31338 }); playChapter(e, cautious); return externals(e); })();
    assert.notDeepEqual(other.map(x => x.variance), (() => { const e = start({ seed: 31337 }); playChapter(e, cautious); return externals(e).map(x => x.variance); })());
});

test('replay conditions: runs without a seed, and other industries, are unchanged and not replayable', () => {
    withSeed(61, () => {
        const plain = start({});
        playChapter(plain, cautious);
        assert.equal(plain.conditionsSpec(), null);
        assert.equal(canReplaySame(plain, CH1), false);
        assert.equal(replayStart(plain, CH1), null);
        const pharma = new GameEngine();
        pharma.init('pharma', true, 0);
        assert.equal(pharma.state.conditionsSeed, null);
        const unfinished = start({ seed: 5 });
        assert.equal(canReplaySame(unfinished, CH1), false, 'only a completed chapter can be replayed');
    });
});

test('replay conditions: an engine reused for another game never inherits the earlier run\'s seed or replay', () => {
    withSeed(71, () => {
        const e = new GameEngine();
        e.init('fmcg', true, 0, { seed: 5 });
        e.state.replay = { attempt: 2 };
        e.state.runKind = 'same_conditions';
        e.init('pharma', true, 0);
        assert.equal(e.state.conditionsSeed, null);
        assert.equal(e.state.replay, null);
        assert.equal(e.state.runKind, null);
        e.init('fmcg', true, 0, { seed: 5 });
        e.initEndless('fmcg');
        assert.equal(e.state.conditionsSeed, null);
    });
});

test('weekly challenge draws are untouched by the seeded streams', () => {
    const run = () => { const e = new GameEngine(); e.initEndless('fmcg', { seed: 2026 }); e.prepareTurnCrisis(); e.processTurn({ ...base, orderQuantity: 900 }); return e.state.history[0].demand; };
    assert.equal(run(), run());
});

// ── Comparison ──────────────────────────────────────────────────────────────

test('comparison: both values and the difference, in the game\'s own units, ties included', () => {
    const a = { quarters: 4, unitsShort: 500, stillWaiting: 120, endingStock: 300, profit: 10000 };
    const b = { quarters: 4, unitsShort: 200, stillWaiting: 0, endingStock: 900, profit: 8000 };
    const rows = compareOutcomes(a, b);
    assert.deepEqual(rows.map(r => [r.label, r.before, r.after, r.change]), [
        ['Units short', '500 units', '200 units', '300 fewer'],
        ['Still unfilled at the end', '120 units', '0 units', '120 fewer'],
        ['Stock at the end', '300 units', '900 units', '600 more'],
        ['Chapter profit', '$10,000', '$8,000', '$2,000 less'],
    ]);
    assert.ok(compareOutcomes(a, a).every(r => r.change === 'Same'));
    const neg = compareOutcomes({ ...a, profit: -5000 }, { ...a, profit: -2500 }).at(-1);
    assert.deepEqual([neg.before, neg.after, neg.change], ['−$5,000', '−$2,500', '$2,500 more']);
    assert.deepEqual(compareOutcomes(null, b), []);
});

test('comparison: the outcome is read from recorded quarters with the Units short definition', () => {
    withSeed(81, () => {
        const e = start({ seed: 8 });
        playChapter(e, cautious);
        const turns = e.state.history.filter(h => h.chapter === 1);
        const o = chapterOutcome(turns);
        assert.equal(o.unitsShort, turns.reduce((s, t) => s + t.missedSales, 0));
        assert.equal(o.endingStock, turns.at(-1).inventory);
        assert.equal(o.stillWaiting, turns.at(-1).backlog);
        assert.equal(o.profit, turns.reduce((s, t) => s + t.profit, 0));
        assert.equal(chapterOutcome([]), null);
    });
});

// ── "How stock flows": on hand vs due this quarter vs the new order ─────────
import { flowRowsHTML, flowSummaryText } from '../src/ui/procurement-workspace.js';
import { dueNow } from '../src/logic/order-timing.js';

const flowState = (o = {}) => ({ turn: 2, inventory: 704, history: [{}], inTransit: [], lastTurnResult: { demand: 900 }, ...o });
const flowEst = (o = {}) => ({ orderQuantity: 900, arrivesOnTurn: 3, leadTimeTurns: 1, expectedDemand: 850, arrivingThisTurn: 0, ...o });
const strip = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('stock flow: on hand and due-this-quarter are separate figures and the total adds them once', () => {
    const s = flowState({ inTransit: [{ usableUnits: 960, passedDefects: 12, arrivesOnTurn: 2, placedOnTurn: 1, orderedUnits: 1000 }] });
    const est = flowEst({ arrivingThisTurn: 972 });
    assert.equal(flowSummaryText(s, est), 'On hand now 704 + due this quarter 972 (your Q1 order) = 1,676 for this quarter\'s customers · new order expected Q3');
    const rows = strip(flowRowsHTML(s, est));
    assert.match(rows, /On hand now 704 units/);
    assert.match(rows, /Due this quarter 972 units from your Q1 order · added before customers buy/);
    assert.match(rows, /New order 900 units/);
    assert.match(rows, /Expected arrival Q3 in 1 quarter, after this quarter's customers/);
    assert.doesNotMatch(rows + flowSummaryText(s, est), /received|arrived|Stock available now/i, 'a due shipment is never called received');
    assert.doesNotMatch(rows, /1,676 units/, 'the total is not displayed as a stock-on-shelf figure');
});

test('stock flow: with nothing incoming the line stays short and accurate', () => {
    const s = flowState();
    assert.equal(flowSummaryText(s, flowEst()), 'On hand now 704 for this quarter\'s customers · nothing due · new order expected Q3');
    const rows = strip(flowRowsHTML(s, flowEst()));
    assert.match(rows, /On hand now 704 units nothing due this quarter/);
    assert.doesNotMatch(rows, /Due this quarter \d/);
    assert.equal(flowSummaryText(s, flowEst({ orderQuantity: 0 })), 'On hand now 704 for this quarter\'s customers · nothing due · no new order');
});

test('stock flow: the originating quarter is named only when every shipment record identifies it', () => {
    const ship = (o) => ({ usableUnits: 400, passedDefects: 0, arrivesOnTurn: 3, ...o });
    const est = flowEst({ arrivingThisTurn: 800 });
    const two = flowState({ turn: 3, inTransit: [ship({ placedOnTurn: 1 }), ship({ placedOnTurn: 2 })] });
    assert.match(flowSummaryText(two, est), /due this quarter 800 \(your Q1 and Q2 orders\) = 1,504/);
    const old = flowState({ turn: 3, inTransit: [ship({}), ship({ placedOnTurn: 2 })] });   // an older save: one shipment has no record of its order
    assert.match(flowSummaryText(old, est), /due this quarter 800 = 1,504/);
    assert.doesNotMatch(flowSummaryText(old, est), /your Q\d/);
    assert.doesNotMatch(strip(flowRowsHTML(old, est)), /from your Q\d/);
    assert.deepEqual(dueNow(old).quarters, []);
    assert.equal(dueNow(flowState()).units, 0);
});

test('stock flow: a shipment due later is not counted now, and a delayed one is still due only when its date is reached', () => {
    const later = flowState({ inTransit: [{ usableUnits: 500, passedDefects: 0, arrivesOnTurn: 4, placedOnTurn: 1 }] });
    assert.equal(dueNow(later).units, 0);
    assert.match(flowSummaryText(later, flowEst()), /nothing due/);
    const delayed = flowState({ inTransit: [{ usableUnits: 500, passedDefects: 0, arrivesOnTurn: 2, plannedArrival: 1, placedOnTurn: 1 }] });
    assert.equal(dueNow(delayed).units, 500);
});

test('stock flow: figures come from the engine (real order in Q1, then the Q2 decision) and match the quarter\'s receipt', () => {
    withSeed(55, () => {
        const e = start({ seed: 77 });
        e.prepareTurnCrisis();
        e.processTurn({ ...base, orderQuantity: 1000, supplierId: 'standard', shippingId: 'standard' });
        e.makeDecision(0);
        const s = e.state;
        const est = e.estimateTurn({ ...base, orderQuantity: 800 });
        const due = s.inTransit.filter(o => o.arrivesOnTurn <= s.turn).reduce((n, o) => n + o.usableUnits + o.passedDefects, 0);
        assert.equal(est.arrivingThisTurn, due);
        const summary = flowSummaryText(s, est);
        assert.ok(summary.includes(`On hand now ${s.inventory.toLocaleString('en-US')}`), summary);
        if (due > 0) assert.ok(summary.includes(`= ${(s.inventory + due).toLocaleString('en-US')} for this quarter's customers`), summary);
        // After the quarter resolves, the recorded receipt equals what was shown as due (and nothing is added twice)
        const before = s.inventory;
        e.prepareTurnCrisis();
        e.processTurn({ ...base, orderQuantity: 800 });
        const r = e.state.lastTurnResult;
        assert.equal(r.unitsReceived, due);
        assert.equal(r.sales + r.inventory, before + due, 'stock customers could buy = on hand + due');
    });
});
