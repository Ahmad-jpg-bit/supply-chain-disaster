/**
 * On-time service level, defined once.
 *
 * Every quarter customers want `demand` new units. Units still waiting from earlier quarters (`backlogBefore`) are served
 * FIRST from stock, so only the stock left after them (`sales − backlogBefore`) serves this quarter's new customers on time.
 *
 *   on-time units (quarter) = min(demand, max(0, sales − backlogBefore))
 *   service level (quarter) = on-time units ÷ demand
 *   service level (many quarters) = Σ on-time units ÷ Σ demand        ← volume-weighted, NOT a mean of percentages
 *
 * Unmet demand is not lost in this simulation: it becomes backlog and is served from later stock, so it is DELAYED. The
 * cost shows up as waiting customers, a satisfaction penalty and revenue that arrives late — and any backlog still open
 * when a chapter ends is demand that was not served within it. Units are conserved: Σ sales + final backlog = Σ demand.
 *
 * The older measure, sales ÷ (sales + missedSales), counted units served late as "served" while also counting them as
 * missed, so it could not tell delayed demand from on-time service.
 */

export function onTimeUnits(r) {
    if (!r || !(r.demand > 0)) return 0;
    return Math.min(r.demand, Math.max(0, (r.sales || 0) - (r.backlogBefore || 0)));
}

export function quarterServiceLevel(r) {
    if (!r || !(r.demand > 0)) return 1;
    return onTimeUnits(r) / r.demand;
}

/** Volume-weighted service level over quarters; 1 when there was no demand. */
export function chapterServiceLevel(turns) {
    const demand = turns.reduce((s, t) => s + (t.demand || 0), 0);
    if (!(demand > 0)) return 1;
    return turns.reduce((s, t) => s + onTimeUnits(t), 0) / demand;
}

/** Mean of per-quarter values weighted by each quarter's demand volume (quarters with unequal demand count in proportion). */
export function weightedMean(values, weights) {
    let num = 0, den = 0;
    values.forEach((v, i) => {
        const w = Number.isFinite(weights[i]) && weights[i] > 0 ? weights[i] : 0;
        if (typeof v === 'number' && Number.isFinite(v)) { num += v * w; den += w; }
    });
    return den > 0 ? num / den : null;
}

export const round3 = (x) => Math.round(x * 1000) / 1000;
