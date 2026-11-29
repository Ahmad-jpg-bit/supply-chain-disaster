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

import { meanRatio } from './bullwhip.js';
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
        } else if (mean > 1.5) {
            insights.push({
                icon: '↑↑',
                headline: `Bullwhip amplification detected (avg ratio ${mean.toFixed(2)})`,
                detail:   `Across ${chapterWord}${bw.anyZero ? ' (including chapters where your orders did not change, which count as 0.00)' : ''}, ` +
                          'your order sizes varied more than customer demand did. That is the bullwhip effect: small ' +
                          'demand signals turned into larger ordering swings, which tends to raise holding costs and ' +
                          'stockout risk.',
                accent: 'red',
            });
        } else if (mean <= 1.15) {
            insights.push({
                icon: '✓',
                headline: `Orders varied no more than demand did (avg ratio ${mean.toFixed(2)})`,
                detail:   'Your order sizes did not swing more than customer demand did, so your ordering did not amplify it. ' +
                          (bw.anyZero
                              ? 'In some chapters your orders did not change at all, which also gives a ratio of 0.00; check those chapters\' stock and service. '
                              : '') +
                          'The ratio is about variation only: read it together with the service level and stockouts.',
                accent: 'green',
            });
        }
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
                          'wait. Ordering earlier or holding a larger safety-stock buffer in volatile chapters would shorten that wait.',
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
    const overOrderTurns = quarters.filter(q => {
        const dev = parseFloat(deviationText(q));
        return !isNaN(dev) && dev > 25;
    }).length;
    if (quarters.length > 0 && overOrderTurns / quarters.length > 1 / 3) {
        insights.push({
            icon: '📦',
            headline: `Orders more than 25% above the benchmark in ${overOrderTurns} of ${quarters.length} quarters`,
            detail:   'In more than a third of quarters you ordered well above the game\'s order-up-to benchmark, which tends to ' +
                      'build excess stock and holding cost. ' + BENCHMARK_NOTE,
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
                          'satisfaction. Any backlog still open when a chapter ended was not served within it.' + serviceCoverageText(quarters),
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
                 `${overall.totalConcepts} chapters mastered). The score reflects how well your responses to each ` +
                 `chapter's briefings matched that chapter's concept; it is a learning indicator inside this simulation, ` +
                 `not a professional assessment. ` +
                 (overall.percentage >= 75
                     ? 'Your responses matched the chapter concepts well throughout.'
                     : 'Several chapters show concepts worth revisiting, and a replay is a good way to test other choices.'),
    });

    // Bullwhip — same averaging rule as the summary: zeros count, undefined chapters don't
    const bw = bullwhipSummary(chs);
    if (bw && (bw.n >= 2 || bw.allZero)) {
        const m = bw.mean;
        paras.push({
            heading: 'Order Variation vs. Demand Variation (Bullwhip Effect)',
            body:    bw.allZero
                ? `Your order size did not change from quarter to quarter in the ${bw.n} chapter${bw.n === 1 ? '' : 's'} measured ` +
                  `(bullwhip ratio 0.00), while customer demand did. Orders that never change cannot amplify demand, but they also ` +
                  `do not respond to it. The ratio measures variation only, so judge those orders by your stock and service level.`
                : m > 1.5
                    ? `Your average bullwhip ratio of ${m.toFixed(2)} means the variance of your orders was ${m.toFixed(1)} times the ` +
                      `variance of customer demand${bw.anyZero ? ' (averaging in chapters where orders did not change, which count as 0.00)' : ''}. ` +
                      `That amplification is the bullwhip effect. Well-known remedies include sharing demand information, ` +
                      `smoothing order sizes, and avoiding panic-ordering in crisis quarters.`
                    : `Your average bullwhip ratio of ${m.toFixed(2)} means your order sizes varied ` +
                      `${m < 0.8 ? 'less than' : 'about as much as'} customer demand did, so your orders did not amplify demand. ` +
                      (bw.anyZero ? 'In some chapters your orders did not change at all, which also gives 0.00. ' : '') +
                      `The ratio does not say whether your orders were large enough; read it with the service level.`,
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
                         ? `Running short more often than carrying heavy stock can mean your safety-stock targets were low for the ` +
                           `demand variation you faced. Units you could not supply were not lost: they waited as backlog and were ` +
                           `added to later quarters' demand, which delayed revenue and lowered satisfaction in the meantime.`
                         : totalOS > totalSO
                             ? `You leaned toward extra stock, which kept shortages rare but raised holding costs. Smaller orders ` +
                               `matched to expected demand could recover margin, at some risk of more shortages.`
                             : `Shortage and heavy-stock quarters were equally frequent, a sign of a balanced policy.`),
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
                               ? `Service held up in the crisis quarters, so the stock you carried absorbed the disruptions.`
                               : `Crisis quarters were measurably worse than the rest, which suggests the buffers in place were thin for those disruptions.`)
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
