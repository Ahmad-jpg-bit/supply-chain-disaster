/**
 * Content builders for the Advanced Report — pure functions over the debrief
 * report object (DebriefCollector.getFullReport()). Shared by the PDF / debrief
 * screen and the on-demand "Sample report" preview, so the preview shows what
 * the real report computes, not a mock-up. No DOM, no jsPDF, no storage.
 *
 * What the report's numbers mean (and don't):
 *   · Bullwhip ratio = Var(orders) ÷ Var(demand) per chapter (logic/bullwhip.js). It measures how much order sizes VARIED
 *     compared with demand. Undefined (—) when demand did not vary; 0 is valid and means the orders never changed.
 *     Zeros count in averages. It never says whether orders were enough, so it is never praised on its own.
 *   · Service level = on-time service counting waiting orders first (logic/service-level.js). The engine records totals
 *     only, so this is a stated rule and the lowest share the totals allow. Weighted by demand volume; — when there is no
 *     figure. Unmet demand is DELAYED (carried into later quarters' demand), not lost.
 *   · The "benchmark order" is the game's simple order-up-to rule — a reference point, not an optimum.
 *   · Older saved service figures are recalculated when a save is restored (upgradeServiceLevels).
 */

import { meanRatio, undefinedText, GAME_TARGET } from './bullwhip.js';
import { weightedMean } from './service-level.js';

export function fmtPct(n) {
    if (typeof n !== 'number' || !Number.isFinite(n)) return '—';
    return (n * 100).toFixed(1) + '%';
}

export function avg(arr) {
    if (!arr.length) return 0;
    return arr.reduce((a, b) => a + b, 0) / arr.length;
}

/** How the benchmark order is computed (engine: GameEngine.processTurn → DebriefCollector.recordDecision). */
export const BENCHMARK_FORMULA = 'benchmark = max(0, expected demand + safety-stock target − stock on hand − stock on the way)';
export const BENCHMARK_NOTE = 'The benchmark is a simple order-up-to rule, a reference point rather than an optimum: it covers one quarter of expected demand and ignores backlog and longer lead times, so a sound order can sit well away from it.';

/** The PDF's built-in font has no minus sign, arrows or emoji: they print as garbage, so they are replaced or dropped. */
export function pdfText(s) {
    return String(s ?? '').replace(/−/g, '-').replace(/→/g, '->').replace(/[^\x20-\x7E\xA0-\xFF‘’“”–—•…\n]/g, '').trim();
}

/** Deviation from the benchmark as shown; no percentage exists when the benchmark order is 0 (older saves recorded +0.0%). */
export function deviationText(q) {
    return q.optimalOrder === 0 ? '—' : q.orderDeviation;
}

/** Mean bullwhip ratio over the chapters where it is defined; zeros count. null when no chapter has one. */
export function bullwhipSummary(chapters = []) {
    return meanRatio(chapters.map(c => c.bullwhipRatio));
}

/** One sentence per chapter whose ratio is undefined, saying why. '' when every chapter has one. */
export function ratioNotes(chapters = []) {
    return chapters.filter(c => !Number.isFinite(c.bullwhipRatio))
        .map(c => `Chapter ${c.chapter}: ${undefinedText(c.bullwhipUndefined)}`).join(' ');
}

/** "Orders varied more than demand in 1 of 2 measured chapters…" — an average alone does not show this. */
function chapterRatioCounts(chapters) {
    const valid = chapters.filter(c => Number.isFinite(c.bullwhipRatio));
    const above = valid.filter(c => c.bullwhipRatio > 1).length;
    const flat = valid.filter(c => c.bullwhipRatio === 0).length;
    return `Orders varied more than demand (ratio above 1) in ${above} of ${valid.length} measured chapter${valid.length === 1 ? '' : 's'}` +
        (flat ? `; in ${flat} your orders did not change, which counts as 0.00` : '') + '.';
}

/** Service level averaged across quarters, weighted by each quarter's demand volume. null when there is no data. */
export function weightedServiceLevel(quarters = []) {
    return weightedMean(quarters.map(q => q.serviceLevel), quarters.map(q => q.demandActual));
}

/** Says how many quarters a service average covers, when some have no figure. '' when all do. */
export function serviceCoverageText(quarters = []) {
    const n = quarters.filter(q => Number.isFinite(q.serviceLevel)).length;
    return n < quarters.length ? ` This covers the ${n} of ${quarters.length} quarters that have a figure.` : '';
}

// ── Debrief analytics helpers ─────────────────────────────────────────────────

/**
 * Build 2-3 short diagnostic insights from the debrief report.
 * Returns an array of { icon, headline, detail, accent } objects.
 * accent is a colour name ('red' | 'amber' | 'green') for the left-border stripe.
 */
export function buildInsights(report, overall) {
    const insights = [];
    const quarters = report?.quarters || [];
    const chapters = report?.chapters || [];

    if (!quarters.length) return insights;

    // 1. Order variation vs demand variation (bullwhip)
    const bw = bullwhipSummary(chapters);
    if (bw) {
        const mean = bw.mean;
        const chapterWord = `${bw.n} chapter${bw.n === 1 ? '' : 's'}`;
        if (bw.allZero) {
            insights.push({
                icon: '–',
                headline: 'Your order sizes did not change from quarter to quarter',
                detail:   `In ${chapterWord} your orders stayed the same while customer demand moved, so your orders did not ` +
                          'amplify demand (bullwhip ratio 0.00). That ratio only measures variation: it does not say whether ' +
                          'those orders were enough. Your stock and service level show that.',
                accent: 'amber',
            });
        } else {
            const over = mean > GAME_TARGET;
            insights.push({
                icon: over ? '↑↑' : '≈',
                headline: `Average bullwhip ratio ${mean.toFixed(2)}: ${over ? 'above' : 'within'} the game target of ${GAME_TARGET}`,
                detail:   `${chapterRatioCounts(chapters)} An average does not show that every chapter amplified demand. ` +
                          `${GAME_TARGET} is a target set by this game, not an industry standard. The ratio is about variation only: ` +
                          'read it together with the service level and stockouts.' +
                          (ratioNotes(chapters) ? ` Left out of the average — ${ratioNotes(chapters)}` : ''),
                accent: over ? 'red' : 'amber',
            });
        }
    } else if (ratioNotes(chapters)) {
        insights.push({ icon: '–', headline: 'No bullwhip ratio for this run', detail: ratioNotes(chapters), accent: 'amber' });
    }

    // 2. Stock-short quarters (a quarter where customers wanted more than the stock on hand)
    const totalStockouts  = chapters.reduce((s, c) => s + (c.totalStockouts  || 0), 0);
    const totalChapterTurns = chapters.reduce((s, c) => s + (c.decisionsTotal || 0), 0);
    if (totalChapterTurns > 0) {
        const stockoutRate = totalStockouts / totalChapterTurns;
        if (stockoutRate > 0.35) {
            insights.push({
                icon: '⚠',
                headline: `New demand exceeded your stock in ${totalStockouts} of ${totalChapterTurns} quarters`,
                detail:   'Customers repeatedly wanted more than you had. Those units were not lost: they waited as backlog and ' +
                          'were added to later quarters\' demand, which delays revenue and lowers customer satisfaction while they ' +
                          'wait. Check which shipments could arrive before those customers needed stock.',
                accent: 'red',
            });
        } else if (stockoutRate === 0) {
            insights.push({
                icon: '✓',
                headline: 'New demand never exceeded your stock on hand',
                detail:   'In every quarter your stock was at least as large as that quarter\'s new demand (orders still waiting ' +
                          'from earlier quarters can leave some unfilled even then). Weigh it against holding cost: stock that ' +
                          'is never needed also costs money.',
                accent: 'green',
            });
        }
    }

    // 3. Orders far above the benchmark
    const compared = quarters.filter(q => Number.isFinite(parseFloat(deviationText(q))));
    const overOrderTurns = compared.filter(q => parseFloat(deviationText(q)) > 25).length;
    if (compared.length > 0 && overOrderTurns / compared.length > 0.3) {
        const left = quarters.length - compared.length;
        insights.push({
            icon: '📦',
            headline: `Orders more than 25% above the benchmark in ${overOrderTurns} of ${compared.length} quarters with a benchmark above 0`,
            detail:   'Ordering well above the benchmark can build stock and holding cost. ' +
                      (left ? `In ${left} other quarter${left === 1 ? '' : 's'} the benchmark was 0, so no percentage exists. ` : '') +
                      BENCHMARK_NOTE,
            accent: 'amber',
        });
    }

    // 4. On-time service level, weighted by demand volume
    const meanSvc = weightedServiceLevel(quarters);
    if (meanSvc !== null) {
        if (meanSvc >= 0.97) {
            insights.push({
                icon: '★',
                headline: `Near-perfect on-time service (${fmtPct(meanSvc)}, waiting orders first)`,
                detail:   'Even with waiting orders counted first, almost all new demand shipped in its own quarter. The next ' +
                          'question is whether you achieved it at a sensible inventory cost.' + serviceCoverageText(quarters),
                accent: 'green',
            });
        } else if (meanSvc < 0.80) {
            insights.push({
                icon: '⚠',
                headline: `Low on-time service — ${fmtPct(meanSvc)} (waiting orders first)`,
                detail:   'Counting waiting orders first, less than 80% of new demand shipped in its own quarter. The rest was ' +
                          'delayed, not lost: it was carried into later quarters\' demand, which delays revenue and lowers ' +
                          'satisfaction. Any backlog still open when a chapter ended was not served within it. Check which shipments could ' +
                          'arrive before those customers needed stock.' + serviceCoverageText(quarters),
                accent: 'red',
            });
        }
    }

    // Cap at 3
    return insights.slice(0, 3);
}

/**
 * Build the Page 5 narrative paragraphs.
 * Returns an array of { heading, body } objects.
 */
export function buildNarrative(report, overall, grade, industryName) {
    const paras  = [];
    const qs     = report?.quarters || [];
    const chs    = report?.chapters || [];

    // Opening
    paras.push({
        heading: 'Overall Performance',
        body:    `You completed the ${industryName} simulation with a ${grade.grade} grade ` +
                 `(${overall.percentage}% concept score, ${overall.masteredCount} of ` +
                 `${overall.totalConcepts} scored chapters mastered). The score reflects how well your responses to each ` +
                 `chapter's briefings matched that chapter's concept; it is a learning indicator inside this simulation, ` +
                 `not a professional assessment. ` +
                 (overall.percentage >= 75
                     ? 'Your responses matched the chapter concepts well throughout.'
                     : 'Several chapters show concepts worth revisiting, and a replay is a good way to test other choices.'),
    });

    // Bullwhip — same averaging rule as the summary: zeros count, undefined chapters don't (and are explained)
    const bw = bullwhipSummary(chs);
    if (bw || ratioNotes(chs)) {
        paras.push({
            heading: 'Order Variation vs. Demand Variation (Bullwhip Effect)',
            body:    (!bw ? ''
                : bw.allZero
                    ? `Your order size did not change from quarter to quarter in the ${bw.n} chapter${bw.n === 1 ? '' : 's'} measured ` +
                      `(bullwhip ratio 0.00). Orders that never change cannot amplify demand, but they also do not respond to it. ` +
                      'The ratio measures variation only, so judge those orders by your stock and service level.'
                    : `Each chapter's ratio is the variance of your orders divided by the variance of customer demand. The average of ` +
                      `those ratios was ${bw.mean.toFixed(2)} (game target: ${GAME_TARGET}). ${chapterRatioCounts(chs)} ` +
                      'Causes include forecasting from orders, order batching, shortage gaming and price swings; each needs its own ' +
                      'remedy. The ratio does not say whether your orders were large enough.') +
                (ratioNotes(chs) ? `${bw ? ' Left out — ' : ''}${ratioNotes(chs)}` : ''),
        });
    }

    // Stock-short vs high-holding-cost quarters
    const totalSO = chs.reduce((s, c) => s + (c.totalStockouts  || 0), 0);
    const totalOS = chs.reduce((s, c) => s + (c.totalOverstock  || 0), 0);
    const totalTurns = chs.reduce((s, c) => s + (c.decisionsTotal || 0), 0);
    if (totalTurns > 0) {
        paras.push({
            heading: 'Inventory Balance',
            body:    `Across ${totalTurns} procurement quarters, new demand exceeded stock on hand in ${totalSO} ` +
                     `quarter${totalSO !== 1 ? 's' : ''} and holding cost was high (above 15% of revenue) in ${totalOS} ` +
                     `quarter${totalOS !== 1 ? 's' : ''}. ` +
                     (totalSO > totalOS
                         ? `Shortages came up more often than high holding cost. Units you could not supply were not lost: they waited as ` +
                           `backlog and were added to later quarters' demand, which delayed revenue and lowered satisfaction in the ` +
                           `meantime. Check which shipments could arrive before those customers needed stock.`
                         : totalOS > totalSO
                             ? `High holding cost came up more often than shortages. Compare each order with expected demand and with ` +
                               `what was already on the way.`
                             : `Shortage quarters and high-holding-cost quarters were equally frequent.`),
        });
    }

    // Order sizes vs the benchmark
    if (qs.length) {
        const deviations = qs.map(q => parseFloat(deviationText(q))).filter(v => !isNaN(v));
        const noBenchmark = qs.filter(q => q.optimalOrder === 0).length;
        if (deviations.length) {
            const meanAbsDev = avg(deviations.map(Math.abs));
            paras.push({
                heading: 'Orders vs. the Ordering Benchmark',
                body:    `The decision audit table compares each order with the game's order-up-to benchmark. On average your ` +
                         `orders were ${meanAbsDev.toFixed(1)}% away from it in absolute terms` +
                         (noBenchmark ? ` (leaving out ${noBenchmark} quarter${noBenchmark === 1 ? '' : 's'} where the benchmark was 0, so no percentage exists)` : '') +
                         `. ${BENCHMARK_FORMULA}. ` +
                         `${BENCHMARK_NOTE} Quarters more than ±20% away are highlighted: they are the best places to test a ` +
                         `different decision on a replay.`,
            });
        }
    }

    // Crisis resilience
    const crisisCount = (report?.crisisEvents || []).length;
    if (crisisCount > 0) {
        const crisisQs = qs.filter(q => (report.crisisEvents || []).some(c => c.turn === q.quarter));
        const crisisSvc = weightedServiceLevel(crisisQs);
        const overallSvc = weightedServiceLevel(qs);
        paras.push({
            heading: 'Crisis Resilience',
            body:    `You encountered ${crisisCount} micro-crisis event${crisisCount !== 1 ? 's' : ''} ` +
                     `across the simulation. ` +
                     (crisisSvc !== null && overallSvc !== null
                         ? `On-time service (waiting orders first) in crisis-affected quarters was ${fmtPct(crisisSvc)}, compared with ` +
                           `${fmtPct(overallSvc)} across all quarters (both weighted by demand).${serviceCoverageText(qs)} ` +
                           (crisisSvc >= overallSvc - 0.05
                               ? `The two figures are close. That alone does not show why.`
                               : `Service was lower in the crisis quarters. Check which shipments could arrive before those customers needed stock.`)
                         : `Holding a safety-stock buffer is a common way to absorb disruption events of this type.`),
        });
    }

    // Disclaimer
    paras.push({
        heading: null,  // no heading — rendered as italic disclaimer
        body:    'This report was generated from your Supply Chain Disaster simulation session. ' +
                 'The benchmark orders shown are a simple reference rule, not the best possible orders; ' +
                 'many strategies can be valid depending on your industry, risk tolerance, and the specific ' +
                 'crisis conditions encountered. The simulation\'s numbers are illustrative and are not forecasts of any real market.',
    });

    return paras;
}
