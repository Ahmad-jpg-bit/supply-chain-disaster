/**
 * Order timing for the Guided FMCG Chapter 1: one factual line at each of
 * three moments, all built from the engine's own numbers.
 *
 *   before submitting → orderOutlook(est, state)   what the engine estimates (est.arrivesOnTurn, est.arrivingUnits)
 *   at the results    → resultTiming(r, lastTurn)  what the resolved quarter recorded (r.receipts, r.backlog, r.arrivesOnTurn)
 *   next decision     → incomingNow(state)         what is due now (state.inTransit) or arrived last quarter (lastTurnResult)
 *
 * Engine timing these lines rely on (GameEngine.processTurn): every quarter
 *   1. shipments due this quarter arrive,  2. customers buy from the stock (waiting demand first),
 *   3. the new order leaves the supplier. Lead time is never under one quarter, so an order never helps the quarter it
 *   is placed in. Shipments due this quarter are NOT in stock yet while the decision screen is open — they are "due".
 *
 * Nouns: an order is `orderQuantity` units; "reached your stock" is `unitsReceived` (usable units plus faulty ones that
 * passed inspection — the engine sells both); "unfilled" is `backlog`, a count of UNITS of customer demand (not orders).
 * Nothing here says an order, supplier or shipping choice would have prevented a shortage — the engine doesn't establish that.
 */

const n = (x) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(x || 0);
const units = (x) => `${n(x)} unit${x === 1 ? '' : 's'}`;
const known = (o) => Number.isFinite(o?.placedOnTurn);

/** "Q1", "Q1 and Q2", "Q1, Q2 and Q3" */
function quarterList(turns) {
    const q = [...new Set(turns)].sort((a, b) => a - b).map(t => `Q${t}`);
    return q.length <= 1 ? (q[0] || '') : `${q.slice(0, -1).join(', ')} and ${q[q.length - 1]}`;
}

/**
 * Next to the quantity, before the order is submitted.
 * @param {Object} est   — GameEngine.estimateTurn(choices)
 * @param {Object} state — engine state (turn, currentChapter)
 * @returns {{ headline: string, detail: string, arrivesOnTurn: number|null, quarters: number|null }}
 */
export function orderOutlook(est, state) {
    if (!(est.orderQuantity > 0)) {
        return { headline: 'No order this quarter', detail: 'Nothing new will be on the way.', arrivesOnTurn: null, quarters: null };
    }
    const lastTurn = state.currentChapter?.turnsRange?.[1];
    const reach = est.arrivingUnits < est.orderQuantity ? ` (about ${n(est.arrivingUnits)} reach your stock)` : '';
    const inTime = est.arrivesOnTurn <= state.turn;   // the engine never allows this (lead time ≥ 1); kept honest if rules change
    const parts = [
        inTime
            ? 'Arrives before this quarter\'s customers buy.'
            : 'Arrives after this quarter\'s customers, so it can\'t help them.',
    ];
    if (Number.isFinite(lastTurn) && est.arrivesOnTurn > lastTurn) parts.push(`That is after this chapter ends (Q${lastTurn}).`);
    parts.push('A delay event could push it later.');
    return {
        headline: `${n(est.orderQuantity)} units${reach} · Expected arrival Q${est.arrivesOnTurn}`,
        detail: parts.join(' '),
        arrivesOnTurn: est.arrivesOnTurn,
        quarters: est.leadTimeTurns,
    };
}

/** The sentence about what reached stock in a resolved quarter (recorded receipts), or null when nothing is known. */
function receivedSentence(r) {
    if (!(r.unitsReceived > 0)) return null;
    const rec = Array.isArray(r.receipts) ? r.receipts.filter(x => x.units > 0) : [];
    const total = rec.length ? rec.reduce((s, x) => s + x.units, 0) : r.unitsReceived;
    if (rec.length === 1 && known(rec[0]) && total === r.unitsReceived) {
        const x = rec[0];
        const how = Number.isFinite(x.ordered) && x.units < x.ordered
            ? `${n(x.units)} of the ${units(x.ordered)} ordered reached your stock`
            : `${units(x.units)} reached your stock`;
        return `Your Q${x.placedOnTurn} order arrived: ${how}.`;
    }
    if (rec.length > 1 && rec.every(known) && total === r.unitsReceived) {
        return `Orders from ${quarterList(rec.map(x => x.placedOnTurn))} arrived: ${units(total)} reached your stock.`;
    }
    return `${units(r.unitsReceived)} from earlier orders reached your stock.`;
}

/**
 * One short observation for the quarter that just resolved.
 * @param {Object} r — the recorded result (engine lastTurnResult)
 * @param {number} [lastTurn] — the chapter's last quarter, to flag orders that arrive after it
 * @returns {string|null}
 */
export function resultTiming(r, lastTurn) {
    if (!r || !Number.isFinite(r.turn)) return null;
    const out = [];
    if (r.backlog > 0) out.push(`${units(r.backlog)} of customer demand went unfilled in Q${r.turn}.`);
    const got = receivedSentence(r);
    if (got) out.push(got);
    else if (!(r.backlog > 0)) out.push('No earlier order was due this quarter.');

    if (r.orderQuantity > 0 && Number.isFinite(r.arrivesOnTurn)) {
        const due = r.arrivesOnTurn + (r.crisis?.effects?.transitDelay || 0);
        const cut = Boolean(r.crisis?.effects?.capacityCut);   // the supplier shipped less than ordered; the exact amount isn't recorded
        const late = due > r.arrivesOnTurn ? ` (delayed from Q${r.arrivesOnTurn})` : '';
        const after = Number.isFinite(lastTurn) && due > lastTurn ? ', after this chapter ends' : '';
        out.push(`Your Q${r.turn} order${cut ? '' : ` (${units(r.orderQuantity)})`} is due in Q${due}${late}${after} — after Q${r.turn}'s customers had bought.`);
    } else {
        out.push(`You didn't order in Q${r.turn}, so nothing new is on the way.`);
    }
    return out.join(' ');
}

/**
 * Shipments due this quarter (not yet received: the engine receives them when the quarter resolves), with
 * the originating quarters only when every shipment record identifies its order.
 * `state.inventory` never includes these units, so on hand + due is a plain sum.
 * @returns {{ units: number, quarters: number[], label: string|null }} label e.g. "your Q1 order", "your Q1 and Q2 orders"
 */
export function dueNow(state) {
    const due = (Array.isArray(state.inTransit) ? state.inTransit : []).filter(o => o.arrivesOnTurn <= state.turn);
    const units = due.reduce((s, o) => s + (o.usableUnits || 0) + (o.passedDefects || 0), 0);
    const quarters = due.length && due.every(known) ? [...new Set(due.map(o => o.placedOnTurn))].sort((a, b) => a - b) : [];
    return { units, quarters, label: quarters.length ? `your ${quarterList(quarters)} order${quarters.length > 1 ? 's' : ''}` : null };
}

/**
 * At the decision screen: what an earlier order means for THIS quarter's stock.
 * The engine receives due shipments when the quarter resolves, so a shipment
 * due now is labelled "due", never "arrived".
 * @param {Object} state — engine state (turn, inTransit, history, lastTurnResult)
 * @returns {{ kind: 'due'|'received'|'later'|'none', text: string }|null}
 */
export function incomingNow(state) {
    if (!state.history?.length) return null;   // first quarter: nothing has been ordered yet
    const transit = Array.isArray(state.inTransit) ? state.inTransit : [];
    const unitsOf = (o) => (o.usableUnits || 0) + (o.passedDefects || 0);
    const due = transit.filter(o => o.arrivesOnTurn <= state.turn);
    // "972 of the 1,000 units ordered" when some of the order won't reach stock (inspection or a supply cut), else "972 units"
    const shipText = (o) => (Number.isFinite(o.orderedUnits) && unitsOf(o) < o.orderedUnits ? `${n(unitsOf(o))} of the ${units(o.orderedUnits)} ordered` : units(unitsOf(o)));

    if (due.length) {
        const total = due.reduce((s, o) => s + unitsOf(o), 0);
        const delayed = (o) => Number.isFinite(o.plannedArrival) && o.arrivesOnTurn > o.plannedArrival;
        if (due.length === 1 && known(due[0])) {
            const o = due[0];
            return { kind: 'due', text: `Your Q${o.placedOnTurn} order is due this quarter${delayed(o) ? ` (delayed from Q${o.plannedArrival})` : ''}: ${shipText(o)} will reach your stock before customers buy.` };
        }
        if (due.every(known)) {
            return { kind: 'due', text: `Orders from ${quarterList(due.map(o => o.placedOnTurn))} are due this quarter: ${units(total)} will reach your stock before customers buy.` };
        }
        return { kind: 'due', text: `${units(total)} from earlier orders are due this quarter and will reach your stock before customers buy.` };
    }

    const last = state.lastTurnResult;
    const got = last && last.turn === state.turn - 1 ? receivedSentence(last) : null;
    if (got) return { kind: 'received', text: got.replace(/ arrived:/, ` arrived in Q${last.turn}:`) };

    const next = transit.slice().sort((a, b) => a.arrivesOnTurn - b.arrivesOnTurn)[0];
    if (next) {
        return { kind: 'later', text: known(next)
            ? `Nothing is due this quarter. Your Q${next.placedOnTurn} order (${shipText(next)}) is due in Q${next.arrivesOnTurn}.`
            : `Nothing is due this quarter. ${units(unitsOf(next))} are on the way, due in Q${next.arrivesOnTurn}.` };
    }
    return { kind: 'none', text: 'Nothing is on the way, so this quarter\'s customers can only buy the stock you already have.' };
}
