// Regenerates src/data/sample-report.json — the data behind the "Sample report"
// preview. It is the REAL debrief report (DebriefCollector.getFullReport()) of a
// scripted example run of the real engine with a fixed random seed, so it can be
// reproduced byte for byte:  node scripts/make-sample-report.mjs
// tests/sample-report.test.mjs fails if the committed file and this script disagree.
//
// The example is NOT a real player: two chapters (8 quarters) of the FMCG campaign
// played by a fixed policy that reacts to last quarter's demand.

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { withSeed } from '../tests/helpers.mjs';   // seeded Math.random + in-memory localStorage
import { GameEngine, GAME_PHASES } from '../src/logic/engine.js';
import { DebriefCollector } from '../src/game/debrief-collector.js';

export const SAMPLE_SEED = 20261121;
export const SAMPLE_TURNS = 8;   // Chapters 1 and 2

/** The scripted decision-maker: the default 1,000 units through Chapter 1, then 1.4 × last quarter's demand (an over-reaction). */
function orderFor(engine) {
    const h = engine.state.history;
    return h.length < 4 ? 1000 : Math.round(h[h.length - 1].demand * 1.4);
}

export function buildSampleReport() {
    return withSeed(SAMPLE_SEED, () => {
        const engine = new GameEngine();
        engine.init('fmcg', true, 0);
        let guard = 0;
        while (engine.state.history.length < SAMPLE_TURNS && guard++ < 200) {
            const { phase } = engine.state;
            if (phase === GAME_PHASES.CHAPTER_INTRO) engine.advanceFromChapterIntro();
            else if (phase === GAME_PHASES.STORY) engine.makeDecision(0);
            else if (phase === GAME_PHASES.PROCUREMENT) {
                engine.prepareTurnCrisis();
                engine.processTurn({ supplierId: 'standard', shippingId: 'standard', pricingId: 'standard', inspectionId: 'standard', safetyStockTarget: 500, orderQuantity: orderFor(engine) });
            } else if (phase === GAME_PHASES.CHAPTER_SUMMARY) engine.advanceFromChapterSummary();
            else if (phase === GAME_PHASES.GAME_OVER) break;
        }
        const report = DebriefCollector.getFullReport();
        const overall = engine.mastery.getOverallScore();
        const strip = (v) => (Array.isArray(v) ? v.map(strip)
            : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => !/(At|Time|timestamp)$/.test(k)).map(([k, x]) => [k, strip(x)]))
            : v);
        return { seed: SAMPLE_SEED, policy: 'orders 1,000 units a quarter in Chapter 1, then 1.4 × the previous quarter’s demand in Chapter 2; standard supplier, shipping and inspection', industry: 'fmcg', overall, report: strip(report) };
    });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const data = buildSampleReport();
    writeFileSync(new URL('../src/data/sample-report.json', import.meta.url), JSON.stringify(data, null, 2) + '\n');
    console.log(`sample-report.json: ${data.report.quarters.length} quarters, ${data.report.chapters.length} chapters`);
}
