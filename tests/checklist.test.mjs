// One test per requirement of the accuracy checklist (23 November 2026), asserting the rendered wording or the number.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { withSeed } from './helpers.mjs';
import { GameEngine, GAME_PHASES } from '../src/logic/engine.js';
import { DebriefCollector } from '../src/game/debrief-collector.js';
import { CSCP_DEFINITIONS as C } from '../src/data/cscp-definitions.js';
import { RECALL_QUESTIONS as Q } from '../src/data/recall-questions.js';
import { bullwhipRatio, ratioStatus, readRatio, meanRatio, DEMAND_CONSTANT_TEXT, TOO_FEW_TEXT } from '../src/logic/bullwhip.js';
import { upgradeRatios, upgradeServiceLevels, quarterServiceLevel, chapterServiceLevel, weightedMean, SERVICE_NOTE } from '../src/logic/service-level.js';
import { buildInsights, buildNarrative, ratioNotes } from '../src/logic/report-content.js';
import { checkChapterAchievements, ACHIEVEMENT_DEFS } from '../src/logic/achievements.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const card = (id) => Object.values(C[id]).join(' ');
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≉ ${b}`);

// ── Learner-facing content ────────────────────────────────────────────────
test('demand_forecasting: MAPE wording, the 100/120 example, stock caveat and zero actual demand', () => {
    const t = card('demand_forecasting');
    assert.doesNotMatch(t + Q.demand_forecasting.explanation, /1 in 5 units|miss rate/i);
    assert.match(t, /average size of a forecast error as a percentage of actual demand/);
    assert.match(t, /If demand is 100 and you forecast 120, the absolute percentage error for that period is 20%\. Whether you run short depends on stock and deliveries\./);
    assert.match(t, /zero actual demand has no percentage error/);
    near(Math.abs(120 - 100) / 100, 0.2);
    assert.match(read('src/dashboard.js'), /typeof forecastCall === 'number' && result\.demand > 0/, 'the game leaves a zero-demand quarter out of the score');
});

test('jit_safety_stock: continuous review, inventory position, 100 + 20 = 120, assumptions, and the quarterly mechanic', () => {
    const t = card('jit_safety_stock');
    assert.match(t, /In continuous review, you reorder when inventory position reaches expected demand during the lead time plus safety stock/);
    assert.match(t, /stock on hand plus stock on order, minus backorders/);
    assert.match(t, /use 100 units before the replenishment arrives and want a 20-unit buffer, your reorder point is 120/);
    assert.match(t, /roughly normally distributed/);
    assert.match(t, /cycle service level/);
    assert.match(t, /This game works differently from continuous review: you decide one order each quarter/);
    near(100 * 10 + 1.65 * 30, 1049.5);
    assert.match(Q.jit_safety_stock.explanation, /inventory position/);
});

test('bullwhip_effect: authors, Pampers, four causes, a countermeasure per cause, no exam prediction or blanket cure', () => {
    const t = card('bullwhip_effect');
    for (const re of [/Lee, Padmanabhan and Whang/, /Pampers/, /demand forecast updating/, /order batching/, /shortage gaming/, /price variation/, /Order batching: make smaller, more frequent orders practical/, /Shortage gaming: allocate scarce supply by past sales/]) assert.match(t, re);
    assert.doesNotMatch(t, /exam|first (discovered|described)|the cure/i);
});

test('quality and total cost: four categories, the inspection example, no 1:10:100 or "always"', () => {
    const t = card('quality_management');
    for (const k of ['Prevention', 'Appraisal', 'Internal Failure', 'External Failure']) assert.ok(t.includes(k), k);
    assert.match(t, /Inspection costs money now\. A defect caught before shipment may avoid rework at the customer or a return\./);
    const both = t + card('total_cost_strategy') + Q.quality_management.explanation + Q.quality_management.options.join(' ');
    assert.doesNotMatch(both, /1-10-100|1:10:100|ten times|hundred times|always|most expensive|far greater|often cost more/i);
    assert.doesNotMatch(read('src/data/scenarios-expanded.js') + read('src/logic/concept-insights.js'), /10x more|typically the most expensive/);
    assert.doesNotMatch(read('src/data/chapters.js'), /10x cheaper|cheaper than detection/);
});

test('sustainability_circular: repair/recycle wording, no 85/15', () => {
    const t = card('sustainability_circular');
    assert.match(t, /A repair may preserve a product’s function\. Recycling can recover some of its materials\. Compare recoverable value, processing cost and demand for the recovered output\./);
    assert.doesNotMatch(t + Q.sustainability_circular.explanation, /85%|15%/);
});

test('global_crisis_management: RPO wording with the four-hour case; physical stock kept separate', () => {
    const t = card('global_crisis_management');
    assert.match(t, /Recovery point objective \(RPO\) describes how far back in time your restored records may reach: a four-hour RPO allows for up to four hours of missing updates after an outage\./);
    assert.match(t, /Physical stock lost in a fire or flood is a separate loss/);
});

test('risk, logistics and network: no exam claims; likelihood or impact; route-dependent freight; either direction; calculable cases', () => {
    const t = ['risk_management', 'logistics_transportation', 'multi_regional_networks'].map(card).join(' ');
    assert.doesNotMatch(t, /exam (question|often|tests|frequently)|Air > Truck|justifies paying more|don\\?'t go bankrupt/i);
    assert.match(card('risk_management'), /likelihood of a disruption or its impact/);
    assert.match(card('logistics_transportation'), /Freight prices and transit times depend on the route, the shipment and the service/);
    assert.match(card('multi_regional_networks'), /can change cost and lead time in either direction/);
    near((0.15 - 0.05) * 200000, 20000);
    assert.equal(3000 - 2300, 700);
    assert.equal((44 - 40) * 10000, 40000);
    assert.doesNotMatch(read('src/data/expansion-chapters.js'), /Nearshoring reduces lead times but increases per-unit costs/);
});

// ── Personalized output: ratio ────────────────────────────────────────────
const DEMAND = [90, 110, 90, 110];

test('orders [0,0,0,0] with demand [90,110,90,110]: ratio 0, "orders did not change", no praise', () => {
    assert.equal(bullwhipRatio(DEMAND, [0, 0, 0, 0]), 0);
    assert.deepEqual(ratioStatus(DEMAND, [0, 0, 0, 0]), { ratio: 0, reason: null });
    const r = readRatio(0);
    assert.equal(r.label, 'Orders did not change');
    assert.doesNotMatch(r.detail, /excellent|tracking|well buffered/i);
});

test('constant demand and too little history are different, each with its sentence', () => {
    assert.deepEqual(ratioStatus([100, 100, 100], [1, 2, 3]), { ratio: null, reason: 'constant_demand' });
    assert.deepEqual(ratioStatus([100], [1]), { ratio: null, reason: 'too_few' });
    assert.deepEqual(ratioStatus([90, 110], [1, 2], 3), { ratio: null, reason: 'too_few' });
    assert.equal(readRatio(null, 'constant_demand').detail, 'Demand did not vary, so this ratio cannot be calculated.');
    assert.equal(DEMAND_CONSTANT_TEXT, 'Demand did not vary, so this ratio cannot be calculated.');
    assert.equal(readRatio(null, 'too_few').detail, TOO_FEW_TEXT);
});

test('an undefined chapter is left out of the average, explained in the report, and earns no badge; earned badges stay', () => {
    const chapters = [{ chapter: 1, bullwhipRatio: null, bullwhipUndefined: 'constant_demand' }, { chapter: 2, bullwhipRatio: 0 }, { chapter: 3, bullwhipRatio: 3 }];
    assert.deepEqual([meanRatio(chapters.map(c => c.bullwhipRatio)).mean, meanRatio(chapters.map(c => c.bullwhipRatio)).n], [1.5, 2]);
    assert.equal(ratioNotes(chapters), `Chapter 1: ${DEMAND_CONSTANT_TEXT}`);
    const report = { quarters: [{ quarter: 1, serviceLevel: 1, demandActual: 10, orderDeviation: '—', optimalOrder: 0 }], chapters, crisisEvents: [] };
    const insight = buildInsights(report, {}).find(i => /bullwhip/i.test(i.headline));
    assert.match(insight.headline, /Average bullwhip ratio 1\.50: within the game target of 1\.5/);
    assert.match(insight.detail, /in 1 of 2 measured chapters/);
    assert.ok(insight.detail.includes(DEMAND_CONSTANT_TEXT));
    assert.match(insight.detail, /1\.5 is a target set by this game, not an industry standard/);
    const body = buildNarrative(report, { percentage: 1, masteredCount: 0, totalConcepts: 1 }, { grade: 'C' }, 'FMCG').map(p => p.body).join(' ');
    assert.ok(body.includes(DEMAND_CONSTANT_TEXT));
    const turns = (orders, demand) => orders.map((q, i) => ({ orderQuantity: q, demand: demand[i], missedSales: 1 }));
    const earnedIds = (t) => checkChapterAchievements(t).map(a => a.id);
    globalThis.localStorage.clear();
    for (const t of [turns([1, 9, 1, 9], [100, 100, 100, 100]), turns([0, 0, 0, 0], DEMAND)]) assert.ok(!earnedIds(t).includes('bullwhip_tamer'));
    assert.ok(earnedIds(turns([95, 105, 95, 105], DEMAND)).includes('bullwhip_tamer'));
    // an unlock stored earlier survives chapters that would not earn it
    globalThis.localStorage.setItem('scd_achievements', JSON.stringify({ bullwhip_tamer: 123 }));
    earnedIds(turns([0, 0, 0, 0], DEMAND));
    assert.equal(JSON.parse(globalThis.localStorage.getItem('scd_achievements')).bullwhip_tamer, 123);
    assert.match(ACHIEVEMENT_DEFS.bullwhip_tamer.desc, /1\.5 \(a game target\)/);
});

test('the report states the count and the denominator once, and does not promise recovery from ordering more', () => {
    const quarters = [{ optimalOrder: 100, orderDeviation: '+50.0%' }, { optimalOrder: 100, orderDeviation: '+0.0%' }, { optimalOrder: 0, orderDeviation: '+0.0%' }]
        .map((q, i) => ({ quarter: i + 1, serviceLevel: 0.1, demandActual: 100, ...q }));
    const report = { quarters, chapters: [{ chapter: 1, bullwhipRatio: 1, totalStockouts: 3, totalOverstock: 0, decisionsTotal: 3 }], crisisEvents: [] };
    const insights = buildInsights(report, {});
    const over = insights.find(i => /above the benchmark/.test(i.headline));
    assert.equal(over?.headline ?? '', 'Orders more than 25% above the benchmark in 1 of 2 quarters with a benchmark above 0');
    assert.doesNotMatch(over.detail, /more than a third/);
    const all = JSON.stringify(insights) + buildNarrative(report, { percentage: 1, masteredCount: 0, totalConcepts: 1 }, { grade: 'C' }, 'F').map(p => p.body).join(' ');
    assert.match(all, /Check which shipments could arrive before those customers needed stock\./);
    assert.doesNotMatch(all, /would shorten|could recover|recover margin|optimal order/i);
    const ui = ['src/ui/turn-summary-card.js', 'src/dashboard.js', 'src/ui/consequence-overlay.js'].map(read).join(' ');
    assert.doesNotMatch(ui, /would have recovered|reduces this, at the cost|missed revenue|cuts this cost by/);
});

test('saved chapters from before the reason was stored are recalculated; a made-up ratio does not survive', () => {
    const history = [1, 2, 3].map(t => ({ turn: t, chapter: 1, demand: 100, orderQuantity: t * 10 }));
    const up = upgradeRatios({ chapters: [{ chapter: 1, decisionsTotal: 3, bullwhipRatio: 66.67 }] }, history);
    assert.deepEqual([up.chapters[0].bullwhipRatio, up.chapters[0].bullwhipUndefined, up.chapters[0].legacyBullwhipRatio], [null, 'constant_demand', 66.67]);
    assert.equal(upgradeRatios({ chapters: [{ chapter: 1, decisionsTotal: 4, bullwhipRatio: 2 }] }, history).chapters[0].bullwhipRatio, 2, 'incomplete history: left as recorded');
});

test('a played chapter records the reason field', () => {
    withSeed(3, () => {
        const e = new GameEngine();
        e.init('fmcg', true, 0);
        let g = 0;
        while (!DebriefCollector.getFullReport().chapters.length && g++ < 40) {
            if (e.state.phase === GAME_PHASES.CHAPTER_INTRO) e.advanceFromChapterIntro();
            else if (e.state.phase === GAME_PHASES.STORY) e.makeDecision(0);
            else { e.prepareTurnCrisis(); e.processTurn({ supplierId: 'standard', shippingId: 'standard', pricingId: 'standard', inspectionId: 'standard', safetyStockTarget: 500, orderQuantity: 1000 }); }
        }
        const c = DebriefCollector.getFullReport().chapters[0];
        assert.deepEqual([c.bullwhipRatio, c.bullwhipUndefined], [0, null]);
    });
});

// ── Service measure ───────────────────────────────────────────────────────
test('10 of 10 then 0 of 90: 50% average quarterly rate, 10% volume-weighted; the product uses 10% and says so', () => {
    const turns = [{ demand: 10, sales: 10, backlogBefore: 0 }, { demand: 90, sales: 0, backlogBefore: 0 }];
    const each = turns.map(quarterServiceLevel);
    near((each[0] + each[1]) / 2, 0.5);
    near(chapterServiceLevel(turns), 0.1);
    near(weightedMean(each, turns.map(t => t.demand)), 0.1);
    assert.match(SERVICE_NOTE, /Multi-quarter figures divide total on-time units by total new demand\./);
});

test('10 backordered, 20 new, 15 sold: 25% lower bound, with the allocation assumption on screen', () => {
    near(quarterServiceLevel({ demand: 20, sales: 15, backlogBefore: 10 }), 0.25);
    near(quarterServiceLevel({ demand: 20, sales: 15, backlog: 15 }), 0.25);
    assert.match(SERVICE_NOTE, /counts each quarter’s shipments against waiting orders first/);
    assert.match(SERVICE_NOTE, /lowest on-time share those totals allow/);
    assert.equal(quarterServiceLevel({ demand: 0, sales: 5, backlogBefore: 5 }), null);
    const old = { quarters: [{ quarter: 2, chapter: 1, serviceLevel: 0.9 }], chapters: [] };
    near(upgradeServiceLevels(old, [{ turn: 2, chapter: 1, demand: 20, sales: 15, backlog: 15 }]).quarters[0].serviceLevel, 0.25);
    assert.equal(upgradeServiceLevels(old, []).quarters[0].serviceLevel, null);
});

// ── Public pages and outputs ──────────────────────────────────────────────
test('guide, news feed and outbound mail carry no career claim, invented real-world headline or old wording', () => {
    assert.doesNotMatch(read('src/ui/digital-guide.js'), /VP-level|directly applicable|Supply Chain Professional|EXPANSION BUNDLE|[★✓]/);
    const feed = read('src/ui/crisis-ticker.js');
    const headlines = feed.slice(feed.indexOf('const BASE_HEADLINES'), feed.indexOf('const DECISION_PREFIX'));
    assert.doesNotMatch(headlines, /Maersk|CMA|Drewry|IPC|IHS|World Bank|Foxconn|Apple|WHO|DHL|Gartner|FDA|[0-9]/);
    assert.match(read('play.html'), /background headlines are fictional/);
    assert.doesNotMatch(read('api/recall-cron.js'), /every fifth unit|35–50%/);
});

test('paid outputs use the industry the game passes (an object), and only claim ten chapters when ten were played', () => {
    const cert = read('src/ui/certificate.js'), guide = read('src/ui/digital-guide.js'), dash = read('src/dashboard.js');
    assert.match(cert, /const industryName {2}= industryLabel\(industry\);/);
    assert.match(guide, /const industryId = typeof industry === 'object' \? industry\?\.id : industry;/);
    assert.doesNotMatch(guide, /realWorld(Example|Source)\[industry\]/);
    assert.match(dash, /const isExpansion = new Set\(history\.map\(h => h\.chapter\)\)\.size >= 10;/);
    assert.match(read('src/ui/debrief-screen.js'), /Concept score: this chapter is not scored/);
    assert.match(read('src/ui/debrief-screen.js'), /data\.pageNumber > 1/);
});

test('crisis messages attribute no invented event or figure to a real organisation', () => {
    const tickers = [...read('src/logic/crisis-engine.js').matchAll(/ticker: '([^']*)'/g)].map(m => m[1]).join(' ');
    assert.ok(tickers.length > 400);
    assert.doesNotMatch(tickers, /IHS|Markit|PMI|FDA|Gartner|Drewry|Maersk|World Bank|DHL/);
});
