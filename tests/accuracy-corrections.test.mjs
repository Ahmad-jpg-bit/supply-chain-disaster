// Accuracy corrections: the bullwhip ratio, on-time service level, report conclusions, concept cards and public copy.
// Each case is one where the OLD wording or math gave a wrong or misleading answer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { withSeed } from './helpers.mjs';
import { GameEngine, GAME_PHASES } from '../src/logic/engine.js';
import { DebriefCollector } from '../src/game/debrief-collector.js';
import { variance, bullwhipRatio, ordersVaried, meanRatio, readRatio } from '../src/logic/bullwhip.js';
import { onTimeUnits, quarterServiceLevel, chapterServiceLevel, weightedMean } from '../src/logic/service-level.js';
import { buildInsights, buildNarrative, bullwhipSummary, weightedServiceLevel, BENCHMARK_NOTE } from '../src/logic/report-content.js';
import { getConceptInsight } from '../src/logic/concept-insights.js';
import { checkChapterAchievements, ACHIEVEMENT_DEFS } from '../src/logic/achievements.js';
import { CSCP_DEFINITIONS } from '../src/data/cscp-definitions.js';
import { RECALL_QUESTIONS } from '../src/data/recall-questions.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≉ ${b}`);

// ── Bullwhip ratio ──────────────────────────────────────────────────────────

test('constant demand: the ratio is undefined, never "order variance ÷ 1"', () => {
    // Old code: variance(orders) / (variance(demand) || 1) → a huge made-up number (or a made-up 1.0)
    assert.equal(bullwhipRatio([1000, 1000, 1000, 1000], [500, 2000, 800, 1200]), null);
    assert.equal(bullwhipRatio([1000, 1000, 1000, 1000], [1000, 1000, 1000, 1000]), null);
    assert.equal(bullwhipRatio([1000], [1000]), null, 'one quarter is not enough');
    assert.equal(bullwhipRatio([900, 1100], [1, 2, 3]), null, 'mismatched series');
});

test('varying demand with zero orders: a valid ratio of 0 that says "orders did not vary", not "orders were good"', () => {
    const demand = [900, 1100, 1000, 1200];
    const r = bullwhipRatio(demand, [0, 0, 0, 0]);
    assert.equal(r, 0);
    assert.equal(ordersVaried([0, 0, 0, 0]), false);
    const reading = readRatio(r);
    assert.equal(reading.band, 'constant');
    assert.doesNotMatch(reading.detail + reading.label, /excellent|well-calibrated|track demand|disciplined|stable/i);
    assert.match(reading.detail, /only measures variation/);
});

test('a valid zero in a multi-chapter average counts (the old insight dropped it, the old narrative kept it)', () => {
    const chapters = [{ bullwhipRatio: 0 }, { bullwhipRatio: 9.68 }, { bullwhipRatio: null }];
    const s = bullwhipSummary(chapters);
    near(s.mean, 4.84);
    assert.equal(s.n, 2, 'the undefined chapter is excluded, the zero is not');
    assert.equal(s.anyZero, true);
    assert.equal(bullwhipSummary([{ bullwhipRatio: 0 }, { bullwhipRatio: 0 }]).allZero, true);
    assert.equal(bullwhipSummary([{ bullwhipRatio: null }]), null);
    assert.equal(meanRatio([]), null);
});

test('the insight, the narrative and the summary figure use the same average', () => {
    const report = {
        quarters: [{ quarter: 1, serviceLevel: 1, demandActual: 1000, orderDeviation: '+0.0%' }],
        chapters: [{ chapter: 1, bullwhipRatio: 0, totalStockouts: 0, decisionsTotal: 4 }, { chapter: 2, bullwhipRatio: 9.68, totalStockouts: 0, decisionsTotal: 4 }],
        crisisEvents: [],
    };
    const overall = { percentage: 60, masteredCount: 1, totalConcepts: 2 };
    const insight = buildInsights(report, overall).find(i => /bullwhip/i.test(i.headline));
    const para = buildNarrative(report, overall, { grade: 'B' }, 'FMCG').find(p => /Bullwhip/.test(p.heading || ''));
    assert.match(insight.headline, /Average bullwhip ratio 4\.84/);
    assert.match(para.body, /those ratios was 4\.84/);
    assert.match(insight.detail + para.body, /counts as 0\.00/);
    assert.match(insight.detail, /in 1 of 2 measured chapters/);
    assert.match(insight.detail, /does not show that every chapter amplified demand/);
    assert.doesNotMatch(insight.headline + para.body, /9\.68/ , 'the dropped-zero average (9.68) must not appear');
});

test('a player who orders nothing sees that their orders did not vary, with no praise for serving customers', () => {
    const quarters = [1, 2, 3, 4].map(q => ({ quarter: q, playerOrder: 0, optimalOrder: 1000, orderDeviation: '-100.0%', demandActual: 1000, serviceLevel: q === 1 ? 1 : 0, cashPosition: 1 }));
    const report = { quarters, chapters: [{ chapter: 1, bullwhipRatio: 0, totalStockouts: 3, totalOverstock: 0, decisionsTotal: 4, avgServiceLevel: 0.25 }], crisisEvents: [] };
    const overall = { percentage: 40, masteredCount: 0, totalConcepts: 1 };
    const insights = buildInsights(report, overall);
    const text = insights.map(i => `${i.headline} ${i.detail}`).join(' ');
    assert.match(insights[0].headline, /order sizes did not change/i);
    assert.equal(insights[0].accent, 'amber');
    assert.doesNotMatch(text, /Strong demand smoothing|disciplined|Near-perfect|Zero stockouts|proactive safety stock/i);
    near(weightedServiceLevel(quarters), 0.25);
    const narrative = buildNarrative(report, overall, { grade: 'D' }, 'FMCG').map(p => p.body).join(' ');
    assert.match(narrative, /did not change from quarter to quarter/);
    assert.doesNotMatch(narrative, /closely tracked demand|disciplined, demand-anchored/);
});

test('badge: constant, zero or undefined-ratio chapters do not earn Bullwhip Tamer; a responsive, non-amplifying one does; unlocks are kept', () => {
    const q = (turn, demand, orderQuantity) => ({ turn, demand, orderQuantity, sales: 0, missedSales: 1 });
    globalThis.localStorage.clear();
    assert.deepEqual(checkChapterAchievements([q(1, 900, 0), q(2, 1100, 0), q(3, 1000, 0), q(4, 1200, 0)]).map(a => a.id), [], 'orders never changed');
    assert.deepEqual(checkChapterAchievements([q(1, 1000, 500), q(2, 1000, 900), q(3, 1000, 100), q(4, 1000, 700)]).map(a => a.id), [], 'demand never varied: ratio undefined');
    const earned = checkChapterAchievements([q(1, 900, 950), q(2, 1100, 1050), q(3, 1000, 1000), q(4, 1200, 1150)]).map(a => a.id);
    assert.ok(earned.includes('bullwhip_tamer'), 'orders followed demand without amplifying it');
    // Existing earned badges are preserved: the stored unlock stays and is not re-announced
    const before = globalThis.localStorage.getItem('scd_achievements');
    assert.deepEqual(checkChapterAchievements([q(1, 900, 950), q(2, 1100, 1050), q(3, 1000, 1000), q(4, 1200, 1150)]).map(a => a.id).filter(id => id === 'bullwhip_tamer'), []);
    assert.equal(globalThis.localStorage.getItem('scd_achievements'), before);
    assert.match(ACHIEVEMENT_DEFS.bullwhip_tamer.desc, /varied/);
    globalThis.localStorage.setItem('scd_achievements', JSON.stringify({ bullwhip_tamer: 123 }));   // an unlock from before this change
    assert.equal(JSON.parse(globalThis.localStorage.getItem('scd_achievements')).bullwhip_tamer, 123);
});

test('in-game bullwhip insight: no ratio when demand was constant; wording states what is measured', () => {
    const base = { missedSales: 0, backlog: 0, defectsPassed: 0, holdingCost: 0, shippingCost: 0, orderCost: 1, totalCost: 1, profit: -1, demand: 1000 };
    const mk = (d, o) => d.map((demand, i) => ({ ...base, turn: i + 1, demand, orderQuantity: o[i] }));
    const constantDemand = mk([1000, 1000, 1000, 1000], [100, 3000, 50, 4000]);
    assert.equal(getConceptInsight(constantDemand.at(-1), constantDemand), null, 'old code reported an absurd ratio here');
    const varying = mk([900, 1100, 1000, 1000], [100, 3000, 50, 4000]);
    const ins = getConceptInsight(varying.at(-1), varying);
    assert.equal(ins.term, 'Bullwhip Effect');
    assert.match(ins.text, /varied [\d.]+× as much as demand did/);
    assert.doesNotMatch(ins.text, /reacting to your own past orders/);
});

// ── On-time service level ───────────────────────────────────────────────────

test('backlog fulfilled later is delayed demand, not "served" demand: the homepage example quarter', () => {
    // Q2 of the recorded example: 674 units waiting, 1,588 new demand, 972 sold
    const q2 = { demand: 1588, sales: 972, backlogBefore: 674, backlog: 1290, missedSales: 616 };
    assert.equal(onTimeUnits(q2), 298, 'backlog is served first, so only 298 units served this quarter\'s new customers');
    near(quarterServiceLevel(q2), 298 / 1588);
    const oldFormula = q2.sales / (q2.sales + q2.missedSales);   // what the report used to show
    assert.ok(oldFormula > 0.6 && quarterServiceLevel(q2) < 0.2, `old ${oldFormula.toFixed(2)} vs new ${quarterServiceLevel(q2).toFixed(2)}`);
});

test('a quarter whose stock all goes to old backlog has an on-time service level of 0, and clearing the backlog never exceeds 100%', () => {
    assert.equal(quarterServiceLevel({ demand: 1000, sales: 500, backlogBefore: 500 }), 0);
    assert.equal(quarterServiceLevel({ demand: 1000, sales: 5000, backlogBefore: 0 }), 1);
    assert.equal(quarterServiceLevel({ demand: 0, sales: 0, backlogBefore: 0 }), null, 'no new demand: no figure');
    assert.equal(quarterServiceLevel({ demand: 1000, sales: 1200, backlogBefore: 100 }), 1);
});

test('unequal quarterly volumes: the average is weighted by demand, not a plain mean of percentages', () => {
    const quarters = [{ serviceLevel: 1.0, demandActual: 100 }, { serviceLevel: 0.0, demandActual: 900 }];
    near(weightedMean(quarters.map(q => q.serviceLevel), quarters.map(q => q.demandActual)), 0.1);
    near(weightedServiceLevel(quarters), 0.1);
    const plain = (1.0 + 0.0) / 2;
    assert.notEqual(plain, weightedServiceLevel(quarters), 'a plain mean would say 50%');
    const turns = [{ demand: 100, sales: 100, backlogBefore: 0 }, { demand: 900, sales: 0, backlogBefore: 0 }];
    near(chapterServiceLevel(turns), 0.1);
    assert.equal(weightedMean([0.5], [0]), null);
});

test('delayed is not lost: units are conserved in the engine (Σ sales + final backlog = Σ demand)', () => {
    withSeed(5, () => {
        const e = new GameEngine();
        e.init('fmcg', true, 0, { archetypeId: 'cash_surplus_inventory_crisis' });
        e.advanceFromChapterIntro(); e.makeDecision(0);
        let guard = 0;
        while (e.state.phase !== GAME_PHASES.CHAPTER_SUMMARY && guard++ < 10) {
            e.prepareTurnCrisis();
            e.processTurn({ supplierId: 'standard', shippingId: 'standard', pricingId: 'standard', inspectionId: 'standard', safetyStockTarget: 500, orderQuantity: 1000 });
            if (e.state.phase === GAME_PHASES.STORY) e.makeDecision(0);
        }
        const h = e.state.history;
        assert.ok(h.some(t => t.missedSales > 0), 'the case has real shortages');
        const sales = h.reduce((s, t) => s + t.sales, 0), demand = h.reduce((s, t) => s + t.demand, 0);
        assert.equal(sales + h.at(-1).backlog, demand, 'nothing is lost: it is either sold or still waiting');
        // the report records the corrected definitions
        const report = DebriefCollector.getFullReport();
        near(report.chapters[0].avgServiceLevel, Math.round(chapterServiceLevel(h) * 1000) / 1000, 1e-9);
        const ratio = bullwhipRatio(h.map(t => t.demand), h.map(t => t.orderQuantity));
        assert.equal(report.chapters[0].bullwhipRatio, 0, 'constant 1,000-unit orders: a valid zero');
        assert.equal(ratio, 0);
        report.quarters.forEach((q, i) => near(q.serviceLevel, Math.round(quarterServiceLevel(h[i]) * 1000) / 1000, 1e-9));
    });
});

test('report wording: delayed demand is described as delayed, never as lost revenue', () => {
    const lowSvc = { quarters: [1, 2, 3, 4].map(q => ({ quarter: q, serviceLevel: 0.2, demandActual: 1000, orderDeviation: '+0.0%' })), chapters: [{ chapter: 1, bullwhipRatio: 1, totalStockouts: 4, totalOverstock: 0, decisionsTotal: 4 }], crisisEvents: [] };
    const overall = { percentage: 50, masteredCount: 1, totalConcepts: 1 };
    const ins = buildInsights(lowSvc, overall).map(i => `${i.headline} ${i.detail}`).join(' ');
    const nar = buildNarrative(lowSvc, overall, { grade: 'C' }, 'FMCG').map(p => p.body).join(' ');
    for (const t of [ins, nar]) assert.doesNotMatch(t, /direct revenue loss|lost revenue|missed revenue|recover significant missed/i);
    assert.match(ins, /delayed, not lost|not lost/);
    // the stockout moment in the game says the same
    const stockout = getConceptInsight({ missedSales: 300, sales: 700, revenue: 80500, leadTimeTurns: 2, crisis: null }, []);
    assert.match(stockout.text, /not lost/);
    assert.doesNotMatch(stockout.text, /≈ \$[\d,]+ lost/);
});

test('the ordering benchmark is described as a reference rule, not an optimum', () => {
    const report = { quarters: [1, 2, 3, 4].map(q => ({ quarter: q, playerOrder: 2000, optimalOrder: 1000, orderDeviation: '+100.0%', serviceLevel: 1, demandActual: 1000 })), chapters: [{ chapter: 1, bullwhipRatio: 0.9, totalStockouts: 0, totalOverstock: 4, decisionsTotal: 4 }], crisisEvents: [] };
    const overall = { percentage: 70, masteredCount: 1, totalConcepts: 1 };
    const text = [...buildInsights(report, overall).map(i => `${i.headline} ${i.detail}`), ...buildNarrative(report, overall, { grade: 'B' }, 'FMCG').map(p => `${p.heading} ${p.body}`)].join(' ');
    assert.doesNotMatch(text, /\boptimal\b|ideal solution/i);   // the old text called the benchmark "optimal" and "one ideal solution path"
    assert.match(text, /benchmark/);
    assert.match(BENCHMARK_NOTE, /reference point rather than an optimum/);
    const screen = read('src/ui/debrief-screen.js');
    assert.doesNotMatch(screen, /'Optimal Order'|Optimal = demand forecast/);
    assert.match(screen, /Benchmark Order/);
});

// ── Learner-facing definitions ──────────────────────────────────────────────

const cards = Object.values(CSCP_DEFINITIONS);
const allCardText = cards.map(c => [c.definition, c.whyItMatters, c.examTip, c.memoryHook].join(' ')).join('\n');
const recallText = Object.values(RECALL_QUESTIONS).map(r => `${r.question} ${r.options.join(' ')} ${r.explanation}`).join('\n');

test('free Chapter 1 card: MAPE is the size of the typical miss, not "1 in 5 units" or a miss rate', () => {
    const c = CSCP_DEFINITIONS.demand_forecasting;
    const t = [c.definition, c.whyItMatters, c.examTip, c.memoryHook].join(' ');
    assert.doesNotMatch(t, /1 in 5|miss rate|embarrassingly wrong|most widely used/i);
    assert.match(c.memoryHook, /size of your miss/);
    assert.match(c.whyItMatters, /not how often/);
    // worked example: gaps of 100 on 1,000 twice → 10%
    const mape = (pairs) => pairs.reduce((s, [a, f]) => s + Math.abs(a - f) / a, 0) / pairs.length * 100;
    near(mape([[1000, 900], [1000, 1100]]), 10);
    assert.match(c.examTip, /900 and 1,100 against actual demand of 1,000 and 1,000.*MAPE = 10%/);
    assert.doesNotMatch(recallText, /1 in 5 units|every fifth unit/i);
});

test('reorder point card: safety stock is part of the reorder point, and the worked example adds up', () => {
    const c = CSCP_DEFINITIONS.jit_safety_stock;
    assert.doesNotMatch(c.definition, /above the ROP|above the reorder point/i);
    assert.match(c.definition, /Safety stock is included in the reorder point, not held on top of it/);
    assert.match(c.definition, /inventory position/);
    assert.doesNotMatch(c.whyItMatters, /guaranteed|millions/i);
    // ROP = 100 × 10 + 1.65 × 30 = 1,049.5 ≈ 1,050
    near(100 * 10 + 1.65 * 30, 1049.5);
    assert.match(c.examTip, /1\.65 × 30 ≈ 1,050/);
    assert.match(c.examTip, /cycle service level/);
    const q = RECALL_QUESTIONS.jit_safety_stock;
    assert.equal(q.options[q.correctIndex].startsWith('1,050'), true);
});

test('bullwhip card: origin and causes are stated accurately and without exam-frequency claims', () => {
    const c = CSCP_DEFINITIONS.bullwhip_effect;
    assert.match(c.definition, /Forrester/);
    assert.match(c.definition, /Lee, Padmanabhan and Whang published an analysis of its causes in 1997/);
    assert.doesNotMatch(c.definition, /first described by Procter|formally modelled by Hau Lee/);
    assert.match(c.examTip, /No single measure addresses all four/);
    assert.match(RECALL_QUESTIONS.bullwhip_effect.question, /hypothetical/);
    assert.match(RECALL_QUESTIONS.bullwhip_effect.explanation, /invented for the question/);
});

test('no concept card or recall question claims exam frequency, guarantees, or unsupported figures', () => {
    for (const text of [allCardText, recallText]) {
        assert.doesNotMatch(text, /most tested|frequently tested|tested heavily|guaranteed to appear|exam frequently|more exam-relevant|highest-difficulty/i);
        assert.doesNotMatch(text, /\b85% of original value\b|35–50% higher|\$3 billion|always the most expensive|Prevention is always/i);
    }
    assert.match(CSCP_DEFINITIONS.quality_management.whyItMatters, /A defect caught before shipment may avoid rework at the customer or a return/);
    assert.match(CSCP_DEFINITIONS.total_cost_strategy.memoryHook, /Galaxy Note7 recall in 2016/);
    assert.match(CSCP_DEFINITIONS.sustainability_circular.whyItMatters, /Extended Producer Responsibility/);
});

test('guide and certificate do not predict careers or imply an external credential', () => {
    assert.doesNotMatch(read('src/ui/digital-guide.js'), /prepared for senior supply chain leadership roles/);
    assert.match(read('src/ui/digital-guide.js'), /not a professional assessment/);
    assert.match(read('src/ui/certificate.js'), /not an ASCM\/APICS credential/);
});

// ── Public copy ─────────────────────────────────────────────────────────────

test('public copy: no "2.5 hours", no $300 billion, no "5% → 40%+" in llms.txt, the talent-gap article, the calculator, or the homepage', () => {
    const files = ['public/llms.txt', 'supply-chain-talent-gap.html', 'bullwhip-effect-calculator.html', 'src/bullwhip-effect-calculator.js', 'index.html', 'about.html'];
    for (const f of files) {
        const t = read(f);
        assert.doesNotMatch(t, /2\.5 hours/, `${f}: completion time`);
        assert.doesNotMatch(t, /\$300 billion/, `${f}: unsupported economy-wide cost`);
        assert.doesNotMatch(t, /40%\+|40% or more overordering|13–25% of total supply chain costs|fluctuated four times more/, `${f}: unsupported bullwhip figures`);
    }
    assert.match(read('public/llms.txt'), /Lee, Padmanabhan and Whang described it and four main causes in a 1997/);
    assert.match(read('supply-chain-talent-gap.html'), /a simulation for practising exactly that/);
});

test('calculator: FAQ structured data is valid JSON, says the thresholds are a rule of thumb, and the ratio is undefined for constant demand', () => {
    const html = read('bullwhip-effect-calculator.html');
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
    const faq = blocks.find(b => b['@type'] === 'FAQPage');
    assert.ok(faq.mainEntity.length >= 4);
    const answers = faq.mainEntity.map(q => q.acceptedAnswer.text).join(' ');
    assert.match(answers, /rule of thumb used by this calculator \(not an industry standard\)/);
    assert.match(answers, /undefined when consumer demand does not vary/);
    assert.match(read('src/bullwhip-effect-calculator.js'), /consumerVar === 0 \? null :/);
});

test('homepage worked example: waiting units and new demand are separate and the arithmetic is shown', () => {
    const home = read('index.html');
    const ex = JSON.parse(read('src/data/worked-example.json'));
    assert.equal(ex.q2.waitingBefore + ex.q2.demand - ex.q2.sales, ex.q2.unfilled, `${ex.q2.waitingBefore} + ${ex.q2.demand} − ${ex.q2.sales} = ${ex.q2.unfilled}`);
    assert.equal(ex.q2.waitingBefore, ex.q1.unfilled);
    assert.match(home, /Waiting from last quarter/);
    assert.match(home, /674 \+ 1,588 &minus; 972 = <strong>1,290 units still unfilled/);
    assert.match(home, /Unfilled units are not lost/);
});

test('sample report: the dialog says what its numbers mean and the committed data uses the corrected definitions', () => {
    const dlg = read('src/ui/sample-report.js');
    assert.match(dlg, /SERVICE_LABEL/);
    assert.match(dlg, /SERVICE_NOTE/);
    assert.doesNotMatch(dlg, /model’s optimal order/);
    const sample = JSON.parse(read('src/data/sample-report.json'));
    const s = bullwhipSummary(sample.report.chapters);
    near(s.mean, 4.84);
    assert.ok(weightedServiceLevel(sample.report.quarters) < 0.5, 'a run with backlog in most quarters is not "near-perfect"');
    const heads = buildInsights(sample.report, sample.overall).map(i => i.headline).join(' | ');
    assert.doesNotMatch(heads, /Near-perfect|Zero stockouts/);
    assert.match(heads, /Average bullwhip ratio 4\.84: above the game target of 1\.5/);
});

test('every touched learner-facing module still parses (text-only tests cannot catch a broken string literal)', async () => {
    const { execFileSync } = await import('node:child_process');
    for (const f of ['src/bullwhip-effect-calculator.js', 'src/data/cscp-definitions.js', 'src/data/recall-questions.js', 'src/logic/report-content.js', 'src/logic/concept-insights.js', 'src/ui/debrief-screen.js', 'src/ui/digital-guide.js', 'src/ui/certificate.js', 'src/ui/sample-report.js', 'src/dashboard.js']) {
        execFileSync(process.execPath, ['--check', fileURLToPath(new URL(`../${f}`, import.meta.url))], { stdio: 'pipe' });
    }
});

test('llms.txt: the safety-stock example is internally consistent and no unsupported "industry benchmark" is stated', () => {
    const t = read('public/llms.txt');
    assert.doesNotMatch(t, /Industry benchmark: A bullwhip ratio above 2\.0/);
    assert.match(t, /rule of thumb used by this tool, not an industry standard/);
    assert.match(t, /on-time share of new demand, counting waiting orders first/);
    // σ_LTD = 10 × √10 ≈ 31.6; SS = 1.65 × 31.6 ≈ 52; ROP = 100 × 10 + 52 = 1,052
    const sigmaLTD = 10 * Math.sqrt(10);
    assert.equal(Math.round(1.65 * sigmaLTD), 52);
    assert.equal(100 * 10 + Math.round(1.65 * sigmaLTD), 1052);
    assert.match(t, /standard deviation of 10 units a day/);
    assert.match(t, /reorder point, which includes the safety stock, is \(100 × 10\) \+ 52 = 1,052 units/);
    assert.doesNotMatch(t, /lead time standard deviation = 3 days/);
});

// ── CSCP claims ─────────────────────────────────────────────────────────────
// ASCM's current CSCP content (version 5.0) has eight modules; the three "domains" the site advertised are from an
// older version, so nothing may claim a mapping to them, or exam preparation.

test('no learner-facing surface claims the old three CSCP domains, an exam mapping, or unsupported CSCP statistics', () => {
    const files = ['index.html', 'pricing.html', 'about.html', 'public/llms.txt', 'public/rss.xml', 'src/i18n/pregame.js', 'src/ui/definition-card.js', 'src/data/cscp-definitions.js'];
    for (const f of files) {
        const t = read(f).replace(/domain:\s+'(SCD|SCPE|SCIBP)',/g, '').replace(/^\s*(SCD|SCPE|SCIBP):\s+\{.*$/gm, '').replace(/DOMAIN_COLORS\.SCPE/g, '');
        assert.doesNotMatch(t, /three (APICS )?CSCP (exam )?domains|all 3 APICS|SCIBP —|maps directly to|exam-ready|real APICS CSCP exam concepts|Real Exam Formulas/i, f);
        assert.doesNotMatch(t, /50,000 professionals|8–12% annually|gold standard certification|CSCP study tool|APICS CSCP prep knowledge/i, f);
        assert.doesNotMatch(t, /appears in the[^.]*exam domain|Why It Matters for CSCP|>Exam Tip</i, f);
    }
    assert.match(read('public/llms.txt'), /version 5\.0\) is organised into eight modules/);
    assert.match(read('public/llms.txt'), /not mapped to that outline and is not exam preparation material/);
    assert.match(read('index.html'), /not mapped to ASCM(&rsquo;|')s current CSCP exam content outline/);
    assert.doesNotMatch(read('public/llms.txt'), /Developer:\*\* NexTrack/, 'no unverified company relationship');
});

test('concept cards show a topic, and the career line uses it', () => {
    for (const [id, c] of Object.entries(CSCP_DEFINITIONS)) assert.ok(c.topic && !c.domainFull, id);
    assert.match(read('src/ui/definition-card.js'), /not\s+affiliated with or endorsed by ASCM\/APICS/);
    assert.match(read('src/dashboard.js'), /\?\.topic \|\| ''/);
});
