/**
 * On-time service level, defined once.
 *
 * What the engine records (GameEngine.processTurn): aggregate units only.
 *   sales   = min(stock on hand, demand + units already waiting)
 *   backlog = demand + units already waiting − sales
 * It does not say which orders a shipment filled: nothing is tracked by the quarter the demand arose in.
 *
 * So the figure rests on one stated rule, the one the game describes to players: waiting orders are served first.
 *
 *   on-time units (quarter) = min(demand, max(0, sales − units already waiting))
 *   service level (quarter) = on-time units ÷ demand
 *   service level (many quarters) = Σ on-time units ÷ Σ demand        ← volume-weighted, NOT a mean of percentages
 *
 * Under any other allocation the on-time share would be the same or higher, so this is the lowest share consistent with the
 * recorded totals. Unmet demand is not lost in this simulation: it is added to later quarters' demand. Units are conserved:
 * Σ sales + final backlog = Σ demand.
 *
 * No value (null) means "nothing to measure": a quarter with no new demand, or a saved quarter without enough history.
 */

import { ratioStatus } from './bullwhip.js';

export const SERVICE_BASIS = 'waiting-first';
export const SERVICE_LABEL = 'On-time service (waiting orders first)';
export const SERVICE_NOTE = 'On-time service counts each quarter’s shipments against waiting orders first, then new demand. The game records only total units sold, not which orders they filled, so this is the lowest on-time share those totals allow. Unmet demand is delayed, not lost. Multi-quarter figures divide total on-time units by total new demand.';
export const SERVICE_GAP_NOTE = '— means there is no figure: the quarter had no new demand, or it was saved without the history needed to calculate it.';

const num = (x) => typeof x === 'number' && Number.isFinite(x);

/** Units waiting at the start of a quarter: recorded, or derived from the closing backlog. null when neither is possible. */
export function waitingBefore(r) {
    if (!r) return null;
    if (num(r.backlogBefore)) return r.backlogBefore;
    return num(r.backlog) && num(r.sales) && num(r.demand) ? Math.max(0, r.backlog + r.sales - r.demand) : null;
}

/** On-time units under the waiting-first rule; null when the record cannot support it. */
export function onTimeUnits(r) {
    const waiting = waitingBefore(r);
    if (waiting === null || !num(r.sales) || !num(r.demand)) return null;
    return Math.min(r.demand, Math.max(0, r.sales - waiting));
}

export function quarterServiceLevel(r) {
    const units = onTimeUnits(r);
    return units === null || !(r.demand > 0) ? null : units / r.demand;
}

/** Volume-weighted service level over quarters; null with no new demand, or if any quarter cannot be calculated. */
export function chapterServiceLevel(turns) {
    let onTime = 0, demand = 0;
    for (const t of turns) {
        const units = onTimeUnits(t);
        if (units === null) return null;
        onTime += units;
        demand += t.demand;
    }
    return demand > 0 ? onTime / demand : null;
}

/** Mean of per-quarter values weighted by each quarter's demand volume (quarters with unequal demand count in proportion). */
export function weightedMean(values, weights) {
    let total = 0, den = 0;
    values.forEach((v, i) => {
        const w = num(weights[i]) && weights[i] > 0 ? weights[i] : 0;
        if (num(v)) { total += v * w; den += w; }
    });
    return den > 0 ? total / den : null;
}

export const round3 = (x) => (num(x) ? Math.round(x * 1000) / 1000 : null);

/**
 * Chapters saved before the ratio recorded why it was undefined are recalculated from the saved turns (older code made
 * up a number when demand was constant). Without the full history the recorded value is left as it is.
 */
export function upgradeRatios(debrief, history = []) {
    if (!debrief) return debrief;
    const turns = Array.isArray(history) ? history : [];
    const chapters = (debrief.chapters || []).map(c => {
        if (c.bullwhipUndefined !== undefined) return c;
        const own = turns.filter(h => h.chapter === c.chapter && num(h.demand) && num(h.orderQuantity));
        if (!own.length || own.length < (c.decisionsTotal || 0)) return c;
        const { ratio, reason } = ratioStatus(own.map(h => h.demand), own.map(h => h.orderQuantity));
        const bullwhipRatio = ratio === null ? null : Math.round(ratio * 100) / 100;
        const next = { ...c, bullwhipRatio, bullwhipUndefined: reason };
        if (bullwhipRatio !== (c.bullwhipRatio ?? null)) next.legacyBullwhipRatio = c.bullwhipRatio ?? null;
        return next;
    });
    return { ...debrief, chapters };
}

/**
 * Re-reads a saved debrief under the current definition. Records written before it carry a different measure
 * (sales ÷ (sales + missed)), so they are recalculated from the saved turn history, or left without a value when the
 * history cannot support it. The originally recorded number is kept under `legacy…`; nothing else changes.
 */
export function upgradeServiceLevels(debrief, history = []) {
    if (!debrief) return debrief;
    const turns = Array.isArray(history) ? history : [];
    const quarters = (debrief.quarters || []).map(q => {
        if (q.serviceBasis === SERVICE_BASIS) return q;
        const turn = turns.find(h => h.turn === q.quarter && h.chapter === q.chapter);
        return { ...q, serviceLevel: round3(quarterServiceLevel(turn)), serviceBasis: SERVICE_BASIS, legacyServiceLevel: q.serviceLevel ?? null };
    });
    const chapters = (debrief.chapters || []).map(c => {
        if (c.serviceBasis === SERVICE_BASIS) return c;
        const own = turns.filter(h => h.chapter === c.chapter);
        const complete = own.length > 0 && own.length >= (c.decisionsTotal || 0);
        return { ...c, avgServiceLevel: complete ? round3(chapterServiceLevel(own)) : null, serviceBasis: SERVICE_BASIS, legacyAvgServiceLevel: c.avgServiceLevel ?? null };
    });
    return { ...debrief, quarters, chapters };
}
