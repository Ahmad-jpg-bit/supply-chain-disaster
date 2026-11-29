// What the engine records about service, and what the report is allowed to say about it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withSeed, playCampaign } from './helpers.mjs';
import { GameEngine, GAME_PHASES } from '../src/logic/engine.js';
import { DebriefCollector } from '../src/game/debrief-collector.js';
import { buildSnapshot, restoreSnapshot } from '../src/logic/save-game.js';
import { SERVICE_BASIS, SERVICE_NOTE, waitingBefore, onTimeUnits, quarterServiceLevel, chapterServiceLevel, upgradeServiceLevels } from '../src/logic/service-level.js';
import { fmtPct, weightedServiceLevel, serviceCoverageText, buildInsights } from '../src/logic/report-content.js';

const near = (a, b, eps = 1e-3) => assert.ok(Math.abs(a - b) < eps, `${a} ≉ ${b}`);

/** One real engine quarter from a set starting position; nothing is due to arrive. */
function engineQuarter({ inventory, backlog }) {
    return withSeed(7, () => {
        const engine = new GameEngine();
        engine.init('fmcg', true, 0);
        engine.advanceFromChapterIntro();
        engine.makeDecision(0);
        Object.assign(engine.state, { inventory, backlog, inTransit: [] });
        engine.prepareTurnCrisis();
        engine.state.pendingCrisis = null;
        engine.processTurn({ supplierId: 'standard', shippingId: 'standard', pricingId: 'standard', inspectionId: 'standard', safetyStockTarget: 500, orderQuantity: 0 });
        return { r: engine.state.lastTurnResult, recorded: DebriefCollector.getFullReport().quarters.at(-1) };
    });
}

test('engine trace, opening backlog + new demand + short stock: totals only, no allocation by demand cohort', () => {
    const { r, recorded } = engineQuarter({ inventory: 900, backlog: 600 });
    assert.ok(r.demand > 300);
    assert.equal(r.sales, 900, 'sales = min(stock, new demand + waiting)');
    assert.equal(r.backlog, r.demand + 600 - 900, 'closing backlog is the aggregate remainder');
    assert.equal(r.missedSales, Math.max(0, r.demand - 900), 'the shortage figure compares new demand with ALL stock');
    const cohortKeys = Object.keys(r).filter(k => /onTime|cohort|backlogFilled|filledNew|servedNew|servedOld|allocation/i.test(k));
    assert.deepEqual(cohortKeys, [], 'if the engine starts recording who was served, report that instead of the rule');
    // Waiting-first rule: 600 of the 900 go to waiting orders, 300 to new demand
    assert.equal(onTimeUnits(r), 300);
    near(recorded.serviceLevel, 300 / r.demand);
    assert.equal(recorded.serviceBasis, SERVICE_BASIS);
    // The rule gives the LOWEST on-time share the totals allow (new-first would give min(demand, sales))
    assert.equal(onTimeUnits(r), Math.max(0, r.sales - r.backlogBefore));
    assert.ok(onTimeUnits(r) <= Math.min(r.demand, r.sales));
    assert.match(SERVICE_NOTE, /records only total units sold/);
    assert.match(SERVICE_NOTE, /lowest on-time share/);
});

test('some new demand is served after the backlog clears; all of it when stock is ample', () => {
    const part = engineQuarter({ inventory: 700, backlog: 200 }).r;
    assert.equal(onTimeUnits(part), 500);
    assert.ok(quarterServiceLevel(part) > 0 && quarterServiceLevel(part) < 1);
    const ample = engineQuarter({ inventory: 20000, backlog: 600 }).r;
    assert.equal(onTimeUnits(ample), ample.demand);
    assert.equal(quarterServiceLevel(ample), 1);
    assert.equal(ample.backlog, 0);
});

test('a zero-new-demand quarter has no service figure (not 100%) and carries no weight', () => {
    const zero = { demand: 0, sales: 400, backlogBefore: 400, backlog: 0 };
    assert.equal(quarterServiceLevel(zero), null);
    assert.equal(fmtPct(quarterServiceLevel(zero)), '—');
    assert.equal(chapterServiceLevel([zero]), null);
    near(chapterServiceLevel([zero, { demand: 1000, sales: 500, backlogBefore: 0 }]), 0.5);
    near(weightedServiceLevel([{ serviceLevel: null, demandActual: 0 }, { serviceLevel: 0.5, demandActual: 1000 }]), 0.5);
});

test('multi-quarter figure is total on-time units ÷ total new demand', () => {
    const turns = [
        { demand: 100, sales: 100, backlogBefore: 0 },      // 100 on time
        { demand: 900, sales: 300, backlogBefore: 0 },      // 300 on time, 600 wait
        { demand: 1000, sales: 800, backlogBefore: 600 },   // 200 on time
    ];
    near(chapterServiceLevel(turns), 600 / 2000);
    const quarters = turns.map(t => ({ serviceLevel: quarterServiceLevel(t), demandActual: t.demand }));
    near(weightedServiceLevel(quarters), 600 / 2000);
});

test('waiting units are derived from the closing backlog when a saved turn did not record them', () => {
    assert.equal(waitingBefore({ demand: 954, sales: 875, backlog: 1526 }), 1447);
    assert.equal(onTimeUnits({ demand: 954, sales: 875, backlog: 1526 }), 0);
    assert.equal(waitingBefore({ demand: 954, sales: 875 }), null);
    assert.equal(quarterServiceLevel({ demand: 954, sales: 875 }), null, 'unknown waiting units are not treated as zero');
});

const OLD_QUARTER = { quarter: 5, chapter: 2, demandActual: 954, serviceLevel: 0.917, orderDeviation: '+0.0%' };
const OLD_CHAPTER = { chapter: 2, decisionsTotal: 1, avgServiceLevel: 0.978, totalStockouts: 1, bullwhipRatio: 1 };

test('older save with enough history: the old measure is recalculated and the recorded number is kept', () => {
    const history = [{ turn: 5, chapter: 2, demand: 954, sales: 875, backlog: 1526 }];
    const up = upgradeServiceLevels({ quarters: [OLD_QUARTER], chapters: [OLD_CHAPTER] }, history);
    assert.equal(up.quarters[0].serviceLevel, 0);
    assert.equal(up.quarters[0].legacyServiceLevel, 0.917);
    assert.equal(up.chapters[0].avgServiceLevel, 0);
    assert.equal(up.chapters[0].legacyAvgServiceLevel, 0.978);
    assert.deepEqual(upgradeServiceLevels(up, history), up, 'idempotent');
    assert.equal(OLD_QUARTER.serviceLevel, 0.917, 'input untouched');
});

test('older save with insufficient history: shown as —, never the old number under the new label', () => {
    for (const history of [[], undefined, [{ turn: 5, chapter: 2, demand: 954, sales: 875 }]]) {
        const up = upgradeServiceLevels({ quarters: [OLD_QUARTER], chapters: [OLD_CHAPTER] }, history);
        assert.equal(up.quarters[0].serviceLevel, null);
        assert.equal(up.chapters[0].avgServiceLevel, null);
        assert.equal(fmtPct(up.chapters[0].avgServiceLevel), '—');
        assert.equal(weightedServiceLevel(up.quarters), null);
        assert.ok(!buildInsights(up, { percentage: 50 }).some(i => /on-time/i.test(i.headline)), 'no service conclusion without a figure');
    }
    // A chapter with only some of its quarters in the history gets no chapter figure
    const partial = upgradeServiceLevels({ quarters: [], chapters: [{ ...OLD_CHAPTER, decisionsTotal: 4 }] }, [{ turn: 5, chapter: 2, demand: 954, sales: 875, backlog: 1526 }]);
    assert.equal(partial.chapters[0].avgServiceLevel, null);
    assert.equal(serviceCoverageText([{ serviceLevel: null }, { serviceLevel: 0.5 }]), ' This covers the 1 of 2 quarters that have a figure.');
    assert.equal(serviceCoverageText([{ serviceLevel: 0.5 }]), '');
});

test('restoring a real snapshot: current records are unchanged; stripped legacy records are rebuilt to the same figures', () => {
    withSeed(11, () => {
        const engine = playCampaign(GameEngine, GAME_PHASES, { industryId: 'fmcg' });
        const current = JSON.parse(JSON.stringify(DebriefCollector.getFullReport()));
        const gs = JSON.parse(JSON.stringify(buildSnapshot(engine, {})));   // as storage would keep it
        const again = new GameEngine();
        again.init('fmcg', true, 0);
        restoreSnapshot(again, gs);
        assert.deepEqual(DebriefCollector.getFullReport(), current);

        const legacy = JSON.parse(JSON.stringify(gs));
        for (const q of legacy.snapshot.debrief.quarters) { delete q.serviceBasis; q.serviceLevel = 0.999; }
        for (const c of legacy.snapshot.debrief.chapters) { delete c.serviceBasis; c.avgServiceLevel = 0.999; }
        for (const h of legacy.history) delete h.backlogBefore;
        restoreSnapshot(again, legacy);
        const rebuilt = DebriefCollector.getFullReport();
        assert.deepEqual(rebuilt.quarters.map(q => q.serviceLevel), current.quarters.map(q => q.serviceLevel));
        assert.deepEqual(rebuilt.chapters.map(c => c.avgServiceLevel), current.chapters.map(c => c.avgServiceLevel));
    });
});

test('PDF text keeps no symbol the built-in font cannot print; a 0 benchmark has no deviation percentage', async () => {
    const { pdfText, deviationText, buildInsights, buildNarrative, BENCHMARK_FORMULA } = await import('../src/logic/report-content.js');
    assert.equal(pdfText(`↑↑ ${BENCHMARK_FORMULA} ⚡`).includes('−'), false);
    assert.match(pdfText(BENCHMARK_FORMULA), /expected demand \+ safety-stock target - stock on hand/);
    assert.equal(pdfText('— the quarter’s 25% …'), '— the quarter’s 25% …');
    const quarters = [1, 2, 3].map(q => ({ quarter: q, optimalOrder: 0, orderDeviation: '+0.0%', playerOrder: 2000, serviceLevel: 1, demandActual: 1000 }));
    assert.equal(deviationText(quarters[0]), '—', 'older saves recorded +0.0% against a 0 benchmark');
    const report = { quarters: [...quarters, { quarter: 4, optimalOrder: 1000, orderDeviation: '+10.0%', playerOrder: 1100, serviceLevel: 1, demandActual: 1000 }], chapters: [], crisisEvents: [] };
    assert.ok(!buildInsights(report, { percentage: 50 }).some(i => /above the benchmark/.test(i.headline)));
    const body = buildNarrative(report, { percentage: 50, masteredCount: 0, totalConcepts: 1 }, { grade: 'C' }, 'FMCG').map(p => p.body).join(' ');
    assert.match(body, /10\.0% away from it[\s\S]*leaving out 3 quarters where the benchmark was 0/);
    withSeed(20261121, () => {
        playCampaign(GameEngine, GAME_PHASES, { industryId: 'fmcg' });
        for (const q of DebriefCollector.getFullReport().quarters) assert.equal(q.orderDeviation === '—', q.optimalOrder === 0);
    });
});
