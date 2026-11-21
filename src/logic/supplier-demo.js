/**
 * Numbers for the optional Consumer Electronics decision preview on /play.
 *
 * Every figure comes from the real engine's pre-quarter estimate
 * (GameEngine.estimateTurn) and the real supplier table — nothing is typed
 * here. The engine is used as a calculator only: it is never initialised, no
 * scenario or debrief record is created, nothing is written to storage, so the
 * preview cannot touch a saved run, the free chapter, progress or access.
 *
 * "Expected" figures are the model's estimate for this one order before any
 * random event (the same numbers the decision screen shows). The result of a
 * real quarter — the "observed" outcome — can differ, because events such as
 * supplier quality problems change defect rates; the preview says so.
 */

import { GameEngine, getDefaultProcurementChoices } from './engine.js';
import { INDUSTRIES } from './industries.js';
import { SUPPLIERS } from '../data/procurement-options.js';

export const DEMO_INDUSTRY_ID = 'electronics';

/** The three real Electronics suppliers for one 1,000-unit order (default shipping and inspection). */
export function compareSuppliers() {
    const engine = new GameEngine();
    engine.state.industry = Object.values(INDUSTRIES).find(i => i.id === DEMO_INDUSTRY_ID);
    const base = getDefaultProcurementChoices();
    return SUPPLIERS[DEMO_INDUSTRY_ID].map((s) => {
        const e = engine.estimateTurn({ ...base, supplierId: s.id });
        return {
            id: s.id,
            name: s.name,
            tier: s.tier,
            quantity: e.orderQuantity,
            unitCost: e.unitCost,
            purchaseCost: e.purchaseCost,            // goods + shipping + inspection + disposal of caught defects
            leadQuarters: e.leadTimeTurns,
            defectRate: s.defectRate,                // expected rate (a model parameter, not an outcome)
            expectedDefective: e.totalDefective,
            expectedCaught: e.caughtDefects,
            expectedReachCustomers: e.passedDefects,
            goodUnits: e.usableUnits,
            costPerGoodUnit: e.purchaseCost / e.usableUnits,
            inspection: e.inspection.name,
        };
    });
}

const money = (x) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(Math.abs(x));
const n = (x) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(x);
const bare = (name) => name.replace(/\.$/, '');   // "Ltd." at the end of a sentence
const plural = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`;

/**
 * What choosing `id` means compared with the standard supplier — expected values only.
 * @returns {string[]} two or three short sentences
 */
export function describeChoice(rows, id) {
    const pick = rows.find(r => r.id === id);
    const std = rows.find(r => r.id === 'standard');
    if (!pick || !std) return [];
    if (pick.id === std.id) {
        return [`${pick.name} is the reference point: expected ${n(pick.expectedDefective)} faulty units of ${n(pick.quantity)} (${(pick.defectRate * 100).toFixed(0)}%), ${plural(pick.leadQuarters, 'quarter')} to arrive, ${money(pick.costPerGoodUnit)} per good unit.`];
    }
    const spend = pick.purchaseCost - std.purchaseCost;
    const faulty = pick.expectedDefective - std.expectedDefective;
    const late = pick.leadQuarters - std.leadQuarters;
    const spendText = spend < 0 ? `${money(spend)} less` : `${money(spend)} more`;
    const faultyText = faulty > 0 ? `${n(faulty)} more faulty units` : `${n(-faulty)} fewer faulty units`;
    const lateText = late === 0 ? 'arrives in the same quarter' : late > 0 ? `arrives ${plural(late, 'quarter')} later` : `arrives ${plural(-late, 'quarter')} sooner`;
    const unit = pick.costPerGoodUnit < std.costPerGoodUnit
        ? `Even so, per good unit it costs ${money(pick.costPerGoodUnit)} against ${money(std.costPerGoodUnit)}.`
        : `Per good unit it costs ${money(pick.costPerGoodUnit)} against ${money(std.costPerGoodUnit)} for ${bare(std.name)}.`;
    return [
        `Compared with ${std.name}, ${pick.name} costs ${spendText} for this order, is expected to deliver ${faultyText}, and ${lateText}.`,
        unit,
    ];
}
