/**
 * Content builders for the Advanced Report — pure functions over the debrief
 * report object (DebriefCollector.getFullReport()). Shared by the PDF / debrief
 * screen and the on-demand "Sample report" preview, so the preview shows what
 * the real report computes, not a mock-up. No DOM, no jsPDF, no storage.
 */

export function fmtPct(n) {
    return (n * 100).toFixed(1) + '%';
}

export function avg(arr) {
    if (!arr.length) return 0;
    return arr.reduce((a, b) => a + b, 0) / arr.length;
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

    // 1. Bullwhip pattern
    const validBW = chapters.filter(c => c.bullwhipRatio !== null && c.bullwhipRatio > 0);
    if (validBW.length) {
        const meanBW = avg(validBW.map(c => c.bullwhipRatio));
        if (meanBW > 1.5) {
            insights.push({
                icon: '↑↑',
                headline: `Bullwhip amplification detected (avg ratio ${meanBW.toFixed(2)})`,
                detail:   'Your order variance was consistently larger than demand variance. ' +
                          'This is the bullwhip effect in action — small demand signals caused ' +
                          'disproportionately large ordering swings, inflating holding costs and ' +
                          'stockout risk.',
                accent: 'red',
            });
        } else if (meanBW <= 1.15) {
            insights.push({
                icon: '✓',
                headline: `Strong demand smoothing (avg bullwhip ${meanBW.toFixed(2)})`,
                detail:   'Your ordering stayed close to actual demand, keeping the bullwhip ' +
                          'effect in check. This reflects disciplined use of demand data rather ' +
                          'than reactive panic-ordering.',
                accent: 'green',
            });
        }
    }

    // 2. Stockout pattern
    const totalStockouts  = chapters.reduce((s, c) => s + (c.totalStockouts  || 0), 0);
    const totalChapterTurns = chapters.reduce((s, c) => s + (c.decisionsTotal || 0), 0);
    if (totalChapterTurns > 0) {
        const stockoutRate = totalStockouts / totalChapterTurns;
        if (stockoutRate > 0.35) {
            insights.push({
                icon: '⚠',
                headline: `Recurring stockouts in ${totalStockouts} of ${totalChapterTurns} turns`,
                detail:   'Demand repeatedly outstripped available inventory. This typically signals ' +
                          'under-ordering relative to your safety stock target or slow reaction to ' +
                          'demand spikes. Raising your order quantity or safety stock buffer in ' +
                          'volatile chapters would recover significant missed revenue.',
                accent: 'red',
            });
        } else if (stockoutRate === 0) {
            insights.push({
                icon: '✓',
                headline: 'Zero stockouts across the full run',
                detail:   'You maintained enough inventory to fulfil every unit of demand in every ' +
                          'turn — a strong signal of proactive safety stock discipline.',
                accent: 'green',
            });
        }
    }

    // 3. Overordering pattern
    const overOrderTurns = quarters.filter(q => {
        const dev = parseFloat(q.orderDeviation);
        return !isNaN(dev) && dev > 25;
    }).length;
    if (quarters.length > 0 && overOrderTurns / quarters.length > 0.3) {
        insights.push({
            icon: '📦',
            headline: `Overordering in ${overOrderTurns} of ${quarters.length} quarters (>25% above optimal)`,
            detail:   'In more than a third of turns you ordered substantially more than the ' +
                      'order-up-to target, accumulating excess inventory and elevated holding costs. ' +
                      'Tightening order quantities to match demand forecasts plus your safety stock ' +
                      'buffer would materially improve margin.',
            accent: 'amber',
        });
    }

    // 4. Service level
    const allSvc = quarters.map(q => q.serviceLevel).filter(v => typeof v === 'number');
    if (allSvc.length) {
        const meanSvc = avg(allSvc);
        if (meanSvc >= 0.97) {
            insights.push({
                icon: '★',
                headline: `Near-perfect service level (${fmtPct(meanSvc)} average)`,
                detail:   'You fulfilled almost all customer demand across every quarter. ' +
                          'Maintaining this level at lower inventory cost is the next ' +
                          'optimisation frontier.',
                accent: 'green',
            });
        } else if (meanSvc < 0.80) {
            insights.push({
                icon: '⚠',
                headline: `Low average service level — ${fmtPct(meanSvc)}`,
                detail:   'Across all quarters you fulfilled fewer than 80% of units demanded. ' +
                          'Each unfulfilled unit represents direct revenue loss and compounds ' +
                          'customer satisfaction penalties into the next turn.',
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
                 `(${overall.percentage}% mastery, ${overall.masteredCount} of ` +
                 `${overall.totalConcepts} chapters mastered). ` +
                 (overall.percentage >= 75
                     ? 'Your strategic decision-making was strong throughout, demonstrating ' +
                       'real command of core supply chain concepts.'
                     : 'Several chapters highlighted areas where sharper procurement and ' +
                       'risk management instincts would improve outcomes significantly.'),
    });

    // Bullwhip
    const validBW = chs.filter(c => c.bullwhipRatio !== null);
    if (validBW.length >= 2) {
        const meanBW = avg(validBW.map(c => c.bullwhipRatio));
        paras.push({
            heading: 'Order Amplification (Bullwhip Effect)',
            body:    meanBW > 1.5
                ? `Your average bullwhip ratio of ${meanBW.toFixed(2)} indicates that your orders ` +
                  `amplified demand signals by ${((meanBW - 1) * 100).toFixed(0)}% on average. ` +
                  `The bullwhip effect occurs when each player in the supply chain overreacts to ` +
                  `demand information, placing orders that swing far wider than actual demand. ` +
                  `Sharing real-time demand data, using consistent order policies, and avoiding ` +
                  `panic-ordering in crisis turns are the primary mitigations.`
                : `Your average bullwhip ratio of ${meanBW.toFixed(2)} shows your ordering ` +
                  `closely tracked demand. Ratios close to 1.0 indicate disciplined, ` +
                  `demand-anchored procurement — one of the core skills tested in this simulation.`,
        });
    }

    // Stockout vs. overstock tension
    const totalSO = chs.reduce((s, c) => s + (c.totalStockouts  || 0), 0);
    const totalOS = chs.reduce((s, c) => s + (c.totalOverstock  || 0), 0);
    const totalTurns = chs.reduce((s, c) => s + (c.decisionsTotal || 0), 0);
    if (totalTurns > 0) {
        paras.push({
            heading: 'Inventory Balance',
            body:    `Across ${totalTurns} procurement turns you experienced ${totalSO} stockout ` +
                     `quarter${totalSO !== 1 ? 's' : ''} and ${totalOS} overstock ` +
                     `quarter${totalOS !== 1 ? 's' : ''}. ` +
                     (totalSO > totalOS
                         ? `The data suggests your safety stock targets were set too low relative to ` +
                           `demand volatility. Each stockout eroded customer satisfaction and generated ` +
                           `a backlog that cascaded into the following turn.`
                         : totalOS > totalSO
                             ? `You erred on the side of excess inventory, which kept stockouts low ` +
                               `but inflated holding costs. Tighter order quantities calibrated against ` +
                               `the demand forecast would recover margin without materially raising ` +
                               `stockout risk.`
                             : `You balanced stockout and overstock risk well — a mark of mature ` +
                               `inventory policy.`),
        });
    }

    // Order accuracy
    if (qs.length) {
        const deviations = qs.map(q => parseFloat(q.orderDeviation)).filter(v => !isNaN(v));
        if (deviations.length) {
            const meanAbsDev = avg(deviations.map(Math.abs));
            paras.push({
                heading: 'Order Accuracy vs. Optimal',
                body:    `The decision audit table shows your orders deviated from the order-up-to ` +
                         `optimum by an average of ${meanAbsDev.toFixed(1)}% in absolute terms. ` +
                         `The optimal order each turn is calculated as: ` +
                         `max(0, demand forecast + safety stock target − current inventory − in-transit pipeline). ` +
                         `Turns where deviation exceeds ±20% are highlighted in the audit table — these ` +
                         `are the highest-leverage moments for improving your results on a replay.`,
            });
        }
    }

    // Crisis resilience
    const crisisCount = (report?.crisisEvents || []).length;
    if (crisisCount > 0) {
        const avgSvcAfterCrisis = qs
            .filter(q => (report.crisisEvents || []).some(c => c.turn === q.quarter))
            .map(q => q.serviceLevel);
        const crisisSvc = avgSvcAfterCrisis.length ? avg(avgSvcAfterCrisis) : null;
        paras.push({
            heading: 'Crisis Resilience',
            body:    `You encountered ${crisisCount} micro-crisis event${crisisCount !== 1 ? 's' : ''} ` +
                     `across the simulation. ` +
                     (crisisSvc !== null
                         ? `Your average service level in crisis-affected turns was ` +
                           `${fmtPct(crisisSvc)}, compared to an overall average across all turns. ` +
                           (crisisSvc >= 0.85
                               ? `This shows solid crisis buffering — your safety stock absorbed the ` +
                                 `disruptions without severe customer impact.`
                               : `Crisis turns measurably degraded your fulfilment rate, suggesting ` +
                                 `your safety stock buffers were too thin to absorb disruption.`)
                         : `Building a safety stock buffer of 1–2 turns of demand is the standard ` +
                           `mitigation for disruption events of this type.`),
        });
    }

    // Disclaimer
    paras.push({
        heading: null,  // no heading — rendered as italic disclaimer
        body:    'This report was generated from your Supply Chain Disaster simulation session. ' +
                 'The optimal decisions shown represent one ideal solution path; multiple valid ' +
                 'strategies exist depending on your industry, risk tolerance, and the specific ' +
                 'crisis conditions encountered.',
    });

    return paras;
}

