/**
 * The bullwhip ratio, defined once.
 *
 *   ratio = Var(orders) ÷ Var(customer demand)      over the same quarters (population variance)
 *
 * What it measures: how much your order sizes VARIED compared with how much demand varied. Above 1 your orders swing
 * more than demand does (amplification). Below 1 they swing less. It says nothing about whether the orders were large
 * enough, whether customers were served, or whether stock was sensible — those are separate measures.
 *
 * Edge cases the older code got wrong:
 *   · constant demand        → the ratio is UNDEFINED (there is no demand swing to amplify). It is `null`, never
 *                              "orderVariance ÷ 1" and never a made-up 1.0.
 *   · constant orders        → a VALID ratio of exactly 0 (including never ordering). It is a real data point in an
 *                              average, but it means "your orders did not vary", not "your orders tracked demand".
 *   · fewer than 2 quarters  → undefined.
 * `ratioStatus` says which of the two "undefined" cases applies, so the player is told why.
 */

export const DEMAND_CONSTANT_TEXT = 'Demand did not vary, so this ratio cannot be calculated.';
export const TOO_FEW_TEXT = 'There are not enough quarters yet to calculate this ratio.';
/** 1.5 is the line this game uses for its badge and report. It is not an industry standard. */
export const GAME_TARGET = 1.5;

/** @returns {string} the sentence for an undefined ratio */
export const undefinedText = (reason) => (reason === 'constant_demand' ? DEMAND_CONSTANT_TEXT
    : reason === 'too_few' ? TOO_FEW_TEXT : 'This ratio could not be calculated.');

export function variance(arr) {
    if (!arr.length) return 0;
    const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
    return arr.reduce((s, x) => s + (x - mean) ** 2, 0) / arr.length;
}

/** @returns {number|null} null when undefined (constant or too little demand data) */
export function bullwhipRatio(demands, orders) {
    if (!Array.isArray(demands) || !Array.isArray(orders) || demands.length < 2 || demands.length !== orders.length) return null;
    const vd = variance(demands);
    if (!(vd > 0)) return null;
    return variance(orders) / vd;
}

/** @returns {{ ratio: number|null, reason: null|'too_few'|'constant_demand' }} */
export function ratioStatus(demands, orders, minQuarters = 2) {
    if (!Array.isArray(demands) || !Array.isArray(orders) || demands.length < Math.max(2, minQuarters) || demands.length !== orders.length) {
        return { ratio: null, reason: 'too_few' };
    }
    if (!(variance(demands) > 0)) return { ratio: null, reason: 'constant_demand' };
    return { ratio: bullwhipRatio(demands, orders), reason: null };
}

/** True when the order sizes were not all the same. */
export const ordersVaried = (orders) => variance(orders) > 0;

/** Mean of the defined ratios; zeros count (they are valid), nulls do not. */
export function meanRatio(ratios) {
    const valid = ratios.filter(r => typeof r === 'number' && Number.isFinite(r));
    if (!valid.length) return null;
    return { mean: valid.reduce((a, b) => a + b, 0) / valid.length, n: valid.length, allZero: valid.every(r => r === 0), anyZero: valid.some(r => r === 0) };
}

/**
 * Plain-language reading of a ratio, for the dashboard. Never praises a ratio of 0: that only says the orders did not change.
 * @returns {{ band: 'undefined'|'constant'|'dampening'|'steady'|'amplifying'|'severe', label: string, detail: string }}
 */
export function readRatio(ratio, reason = null) {
    if (ratio === null || ratio === undefined) {
        return { band: 'undefined', label: reason === 'too_few' ? 'Not defined yet' : 'Not defined', detail: undefinedText(reason) };
    }
    if (ratio === 0) {
        return { band: 'constant', label: 'Orders did not change', detail: 'Your order size stayed the same while demand moved, so your orders did not amplify demand. This ratio only measures variation: check stock and customer service to see whether those orders were enough.' };
    }
    if (ratio > 2.5) return { band: 'severe', label: 'Severe amplification', detail: 'Your orders swing far more than demand does. That is the bullwhip effect.' };
    if (ratio > 1.2) return { band: 'amplifying', label: 'Amplifying', detail: 'Order variance exceeds demand variance — your orders swing more than customer demand does.' };
    if (ratio >= 0.8) return { band: 'steady', label: 'About as variable as demand', detail: 'Your orders vary about as much as demand does. They are not amplifying its swings.' };
    return { band: 'dampening', label: 'Smoother than demand', detail: 'Your orders swing less than demand does, so they are not amplifying it. Check stock and service too: smooth orders are only good if they keep customers supplied.' };
}
