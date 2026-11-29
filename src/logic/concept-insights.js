/**
 * Concept insights — names the CSCP concept behind what just happened.
 *
 * getConceptInsight(result, history) inspects the turn result (and recent
 * history for variance-based patterns) and returns the single most relevant
 * concept with the player's actual numbers woven in, or null.
 * Rendered by TurnSummaryCard as the "Concept in action" block.
 */

import { bullwhipRatio } from './bullwhip.js';

const fmt = (n) =>
    new Intl.NumberFormat('en-US', {
        style: 'currency', currency: 'USD', maximumFractionDigits: 0,
    }).format(Math.abs(n));

/**
 * @param {Object} result  — engine lastTurnResult
 * @param {Array}  history — engine state.history (includes this result)
 * @returns {{ term: string, text: string } | null}
 */
export function getConceptInsight(result, history = []) {
    const r = result;
    if (!r) return null;

    // Crisis fired → risk management framing
    if (r.crisis && r.crisis.severity !== 'positive') {
        return {
            term: 'Supply Chain Risk Management (SCRM)',
            text: `"${r.crisis.name}" was outside your control — but your exposure to it wasn't. SCRM means paying small premiums (dual sourcing, buffers, flexible routing) so single events can't break the chain.`,
        };
    }

    // Stockout → reorder point / safety stock
    if (r.missedSales > 0) {
        // Unmet demand is not lost in this game: it waits as backlog and is added to later quarters' demand
        const delayedRev = r.sales > 0 ? Math.round(r.missedSales * (r.revenue / r.sales)) : r.missedSales * 120;
        return {
            term: 'Reorder Point & Safety Stock',
            text: `${r.missedSales.toLocaleString()} units short. They are not lost: they wait as backlog and are added to next quarter's demand, so about ${fmt(delayedRev)} of sales arrives late and the waiting customers cost you satisfaction. The reorder point is the stock level that triggers an order: expected demand over the lead time + safety stock. With a ${r.leadTimeTurns}-quarter lead time, stock for a quarter has to be ordered at least ${r.leadTimeTurns} quarter${r.leadTimeTurns === 1 ? '' : 's'} ahead.`,
        };
    }

    // Order variance far exceeding demand variance → bullwhip
    const recent = history.slice(-4);
    if (recent.length >= 3) {
        // Undefined (null) when demand did not vary: there is nothing to amplify, so no insight is claimed
        const ratio = bullwhipRatio(recent.map(t => t.demand), recent.map(t => t.orderQuantity));
        if (ratio !== null && ratio >= 2) {
            return {
                term: 'Bullwhip Effect',
                text: `Over your last ${recent.length} quarters your order sizes varied ${ratio.toFixed(1)}× as much as demand did (variance ratio). Orders that swing more than demand amplify it — the bullwhip effect. Ordering closer to what customers actually buy keeps the swings from growing.`,
            };
        }
    }

    // Defects reached customers → cost of quality
    if (r.defectsPassed > 30) {
        return {
            term: 'Cost of Quality (COQ)',
            text: `${r.defectsPassed.toLocaleString()} defects reached customers — in Cost of Quality terms that is external failure. The ${fmt(r.inspectionCost)} you ${r.inspectionCost > 0 ? 'spent on inspection did not catch them all' : 'saved by skipping inspection has to be weighed against it'}.`,
        };
    }

    // Holding cost dominated → carrying cost / JIT trade-off
    if (r.holdingCost > 30000 && r.holdingCost > r.shippingCost * 1.5) {
        return {
            term: 'Inventory Carrying Cost',
            text: `${fmt(r.holdingCost)} went to warehousing stock that earned nothing this quarter. Carrying cost is why JIT exists — every unit on the shelf is cash paying rent. Order closer to real demand.`,
        };
    }

    // Shipping-heavy turn → total cost of ownership
    if (r.shippingCost > 20000 && r.shippingCost > r.orderCost * 0.3) {
        const pct = Math.round((r.shippingCost / r.totalCost) * 100);
        return {
            term: 'Total Cost of Ownership (TCO)',
            text: `Freight was ${pct}% of your total cost this quarter. TCO thinking prices the whole journey — a cheap unit price plus premium shipping is often dearer than a costlier local source on slower freight.`,
        };
    }

    // Backlog carried → service level
    if (r.backlog > 0) {
        return {
            term: 'Service Level & Backorders',
            text: `${r.backlog.toLocaleString()} units are backordered into next quarter. Every backordered unit is a customer waiting — service level measures the demand you fill on time, and yours just slipped.`,
        };
    }

    // Default: forecast accuracy framing (MAPE) when demand deviated notably
    const deviation = Math.abs(r.demand - 1000) / 1000;
    if (deviation >= 0.15) {
        return {
            term: 'Forecast Error (MAPE)',
            text: `Actual demand of ${r.demand.toLocaleString()} was ${Math.round(deviation * 100)}% ${r.demand > 1000 ? 'above' : 'below'} the game's 1,000-unit base demand. Forecast error — the gap between a forecast and what actually sells — works the same way, and MAPE averages that gap, as a percentage of actual demand, over many quarters. It is why safety stock exists: to absorb a forecast that turns out wrong.`,
        };
    }

    // Quiet, well-run quarter — reinforce the order-up-to logic
    if (r.profit > 0) {
        return {
            term: 'Order-Up-To Level',
            text: `Demand covered, no backlog, buffer intact. This is the order-up-to model working: on-hand + on-order raised to expected demand plus safety stock — nothing more, nothing less.`,
        };
    }

    return null;
}
