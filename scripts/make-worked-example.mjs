// Generates src/data/worked-example.json: one order followed through two quarters of a scripted run of the
// game's own engine (FMCG Chapter 1, fixed seed and starting position, fixed decisions). The homepage shows this
// recorded output; tests/worked-example.test.mjs re-runs the engine and fails if the file or the page drifts.
//   node scripts/make-worked-example.mjs            → writes the file
import fs from 'node:fs';
// The engine's debrief collector reads localStorage; scripts and tests give it an in-memory one
globalThis.localStorage ||= { getItem: () => null, setItem() {}, removeItem() {} };
const { GameEngine } = await import('../src/logic/engine.js');
const { CHAPTER_SCENARIOS } = await import('../src/data/scenarios-expanded.js');
const { FREE_INTRO } = await import('../src/data/packages.js');

// A clean sample: the "Cash Surplus / Inventory Deficit" start (thin stock at the start), standard options throughout,
// first response in each briefing, and the chapter's briefings in their source order (their responses shift demand, so the
// order is part of the recorded conditions). Seed chosen (see pickSeed) so that neither quarter has a surprise event.
export const EXAMPLE = Object.freeze({
    archetypeId: 'cash_surplus_inventory_crisis',
    order: { supplierId: 'standard', shippingId: 'standard', pricingId: 'standard', inspectionId: 'standard', safetyStockTarget: 500 },
    q1Units: 1000,
    q2Units: 1000,
});

export function runExample(seed) {
    const _random = Math.random;
    const e = new GameEngine();
    try {
        e.init('fmcg', true, 0, { seed, archetypeId: EXAMPLE.archetypeId, scenarioOrder: { [FREE_INTRO.chapterId]: CHAPTER_SCENARIOS[FREE_INTRO.chapterId].map(sc => sc.id) } });
        e.advanceFromChapterIntro();
        e.makeDecision(0);
        const start = { stock: e.state.inventory, cash: e.state.cash, archetype: e.state.startingArchetype.label };
        const est1 = e.estimateTurn({ ...EXAMPLE.order, orderQuantity: EXAMPLE.q1Units });
        e.prepareTurnCrisis();
        e.processTurn({ ...EXAMPLE.order, orderQuantity: EXAMPLE.q1Units });
        const q1 = e.state.history[0];
        e.makeDecision(0);
        const est2 = e.estimateTurn({ ...EXAMPLE.order, orderQuantity: EXAMPLE.q2Units });
        e.prepareTurnCrisis();
        e.processTurn({ ...EXAMPLE.order, orderQuantity: EXAMPLE.q2Units });
        const q2 = e.state.history[1];
        const pick = (r) => ({ turn: r.turn, waitingBefore: r.backlogBefore, demand: r.demand, sales: r.sales, unfilled: r.backlog, unitsReceived: r.unitsReceived, endingStock: r.inventory, crisis: r.crisis?.id ?? null, ordered: r.orderQuantity, dueQuarter: r.arrivesOnTurn });
        return {
            seed, archetype: start.archetype, startingStock: start.stock, briefings: e.state.shuffledScenarios[FREE_INTRO.chapterId].slice(0, 2).map(sc => sc.title),
            decision: { quarter: 1, ordered: EXAMPLE.q1Units, expectedReachStock: est1.arrivingUnits, expectedArrival: est1.arrivesOnTurn, supplier: est1.supplier.name, shipping: est1.shippingMethod.name },
            q1: pick(q1), q2: pick(q2), q2Estimate: { expectedArrival: est2.arrivesOnTurn },
        };
    } finally { Math.random = _random; }
}

/** First seed whose Q1 and Q2 have no surprise event and where Q1 demand really went unfilled. */
export function pickSeed() {
    for (let seed = 1; seed < 500; seed++) {
        const r = runExample(seed);
        if (!r.q1.crisis && !r.q2.crisis && r.q1.unfilled > 0 && r.q2.unitsReceived === r.decision.expectedReachStock && r.decision.expectedArrival === 2) return seed;
    }
    throw new Error('no suitable seed');
}

if (process.argv[1]?.endsWith('make-worked-example.mjs')) {
    const seed = pickSeed();
    const out = runExample(seed);
    fs.writeFileSync(new URL('../src/data/worked-example.json', import.meta.url), JSON.stringify(out, null, 2) + '\n');
    console.log(JSON.stringify(out, null, 2));
}
