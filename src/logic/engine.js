import { INDUSTRIES } from './industries.js';
import { CHAPTER_SCENARIOS } from '../data/scenarios-expanded.js';
import { EXPANSION_CHAPTER_SCENARIOS } from '../data/expansion-scenarios.js';
import { CHAPTERS } from '../data/chapters.js';
import { EXPANSION_CHAPTERS } from '../data/expansion-chapters.js';
import { MasteryTracker } from './mastery.js';
import { SUPPLIERS, SHIPPING_METHODS, PRICING_STRATEGIES, QUALITY_INSPECTIONS } from '../data/procurement-options.js';
import { CrisisEngine, STARTING_ARCHETYPES } from './crisis-engine.js';
import { DebriefCollector } from '../game/debrief-collector.js';
import { createWorldMemory, computeWorldEchoes, updateWorldMemory } from './world-memory.js';
import { evaluateContract, contractTerms } from './negotiation.js';
import { mulberry32 } from './seeded-rng.js';
import { bullwhipRatio, ratioStatus } from './bullwhip.js';
import { SERVICE_BASIS, quarterServiceLevel, chapterServiceLevel, round3 } from './service-level.js';

export const GAME_PHASES = {
    CHAPTER_INTRO: 'PHASE_CHAPTER_INTRO',
    STORY: 'PHASE_STORY',
    DECISION: 'PHASE_DECISION',
    PROCUREMENT: 'PHASE_PROCUREMENT',
    RESULTS: 'PHASE_RESULTS',
    CHAPTER_SUMMARY: 'PHASE_CHAPTER_SUMMARY',
    GAME_OVER: 'PHASE_GAME_OVER',
    ENDLESS_DEATH: 'PHASE_ENDLESS_DEATH',
};

// Industry-specific holding cost rate (per unit-value held per turn)
export const HOLDING_RATES = { electronics: 0.07, fmcg: 0.04, pharma: 0.09 };

// Base order lead time per industry, in turns (before supplier/shipping/story modifiers)
export const BASE_LEAD_TURNS = { electronics: 2, fmcg: 1, pharma: 3 };

// Quarterly demand volatility per industry: ±swing around base demand; pharma
// additionally has a chance of a regulatory demand spike (+spikeMin…+spikeMin+spikeRange).
export const DEMAND_PROFILES = {
    electronics: { swing: 0.25 },
    fmcg:        { swing: 0.08 },
    pharma:      { swing: 0.05, spikeChance: 0.15, spikeMin: 0.4, spikeRange: 0.2 },
};

/**
 * Seeded per-quarter random streams (opt-in, see state.conditionsSeed). Each
 * external draw is keyed by (seed, quarter, channel) instead of consumed from
 * one shared stream, so what the player does can never change which random
 * numbers a later quarter gets.
 */
const STREAM = { crisis: 0, demand: 1 };
function streamSeed(seed, turn, channel) {
    let h = seed >>> 0;
    h = Math.imul(h ^ ((turn + 0x9E3779B9) | 0), 0x85EBCA6B);
    h ^= h >>> 13;
    h = Math.imul(h ^ ((channel + 0xC2B2AE35) | 0), 0xC2B2AE35);
    h ^= h >>> 16;
    return h >>> 0;
}

export function getDefaultProcurementChoices() {
    return {
        supplierId: 'standard',
        shippingId: 'standard',
        orderQuantity: 1000,
        pricingId: 'standard',
        inspectionId: 'standard',
        safetyStockTarget: 500
    };
}

export class GameEngine {
    constructor() {
        this.state = {
            // Core State
            turn: 1,
            maxTurns: 32,
            phase: GAME_PHASES.CHAPTER_INTRO,

            // Chapter tracking
            currentChapter: null,
            chapterIndex: 0,
            scenarioIndex: 0,

            // Financials
            cash: 0,
            inventory: 0,
            backlog: 0,
            // In-transit pipeline: orders placed but not yet arrived
            // Each entry: { usableUnits, passedDefects, orderQuantity, arrivesOnTurn, supplierName, shippingName,
            //               placedOnTurn, plannedArrival, orderedUnits }  (last three: bookkeeping, absent in older saves)
            inTransit: [],

            // Global Modifiers
            modifiers: {
                leadTime: 0,
                unitCost: 1.0,
                customerSatisfaction: 100
            },

            // Procurement choices (persisted between turns)
            procurementChoices: getDefaultProcurementChoices(),

            // Current Context
            industry: null,
            currentScenario: null,
            lastTurnResult: null,
            lastStoryChoice: null,   // { scenarioTitle, optionLabel, alignment }
            history: [],

            // Crisis Engine
            startingArchetype: null,    // archetype rolled at game start
            archetypeModifiers: {},     // persists across all turns (unlike story modifiers)
            lastCrisisId: null,         // prevents back-to-back same event
            activeCrisis: null,         // crisis that fired this turn (cleared each turn)

            // Endless Survival Mode
            isEndless: false,
            endlessWave: 1,
            endlessTurn: 0,
            endlessSatisfaction: 100,
            endlessScore: 0,
            endlessDeathCause: null,    // 'bankruptcy' | 'satisfaction' | null
        };

        this._allChapters = CHAPTERS;
        this._expansionActivated = false;
        this.mastery = new MasteryTracker();
        // RNG used for crises + demand variance. Math.random for normal play;
        // a seeded stream for the weekly challenge so runs are comparable.
        this._rng = Math.random;
    }

    /**
     * @param {string} industryId
     * @param {boolean} [expansionActive=false] - true if the user has the Expansion Bundle.
     * @param {number} [startChapterIndex=0]
     * @param {{ seed?: number, archetypeId?: string, scenarioOrder?: Object }} [conditions] — external conditions
     *        (random draws, starting position, event order) to use instead of fresh random ones. `seed` makes
     *        crisis/demand draws per-quarter streams (see conditionsSeed); the rest reproduces an earlier run's start.
     */
    init(industryId, expansionActive = false, startChapterIndex = 0, conditions = null) {
        const industry = Object.values(INDUSTRIES).find(i => i.id === industryId);
        if (!industry) throw new Error('Invalid Industry');

        this._expansionActivated = false;
        this._allChapters = CHAPTERS;
        this._rng = Math.random; // campaign play uses real randomness

        if (expansionActive) {
            this.activateExpansion();
        }

        const clampedStart = Math.max(0, Math.min(startChapterIndex, this._allChapters.length - 1));
        const startChapter  = this._allChapters[clampedStart];

        this.state.industry = industry;

        // Roll a starting archetype (only for a fresh game from chapter 1;
        // mid-game chapter jumps get a balanced baseline scaled for chapter depth).
        const given = conditions?.archetypeId && STARTING_ARCHETYPES.find(a => a.id === conditions.archetypeId);
        const archetype = given || (clampedStart === 0
            ? CrisisEngine.rollStartingConditions()
            : { id: 'balanced', cashMultiplier: 1.0, inventoryMultiplier: 1.0, modifiers: {} });

        // Base capital + inventory scales for mid-game chapter unlocks
        const baseCash      = Math.round(industry.metrics.initialCapital * (1 + clampedStart * 0.2));
        const baseInventory = 1500 + clampedStart * 300;

        this.state.startingArchetype  = archetype;
        this.state.archetypeModifiers = { ...archetype.modifiers };
        this.state.cash      = Math.round(baseCash      * archetype.cashMultiplier);
        this.state.inventory = Math.round(baseInventory * archetype.inventoryMultiplier);
        this.state.inTransit = [];
        this.state.backlog   = 0;
        this.state.turn      = startChapter.turnsRange[0];
        this.state.maxTurns  = expansionActive ? 40 : 32;
        this.state.history   = [];
        this.state.chapterIndex   = clampedStart;
        this.state.scenarioIndex  = 0;
        this.state.currentChapter = startChapter;
        this.state.procurementChoices = getDefaultProcurementChoices();
        this.state.lastCrisisId  = null;
        this.state.activeCrisis  = null;
        this.state.pendingCrisis = undefined;
        this.state.worldMemory   = createWorldMemory();
        this.state.boardConfidence = 70;
        this.state.activeContract = null;
        this.state.activeRoute   = null;
        this.state.careerRankIndex = 0;

        // Shuffle scenarios for this playthrough to ensure uniqueness
        this._shuffleScenarios();

        // Opt-in fixed external conditions (same-conditions replay; new Guided FMCG Chapter 1 runs)
        this.state.conditionsSeed = Number.isInteger(conditions?.seed) ? conditions.seed >>> 0 : null;
        this.state.replay = null;
        this.state.runKind = null;   // 'free_replay' | 'same_conditions' | null (a run started from the start page); analytics only
        if (conditions?.scenarioOrder) this._applyScenarioOrder(conditions.scenarioOrder);

        this.mastery = new MasteryTracker();

        // ── Debrief: start a fresh collection session ──
        DebriefCollector.init({
            industry:          industry.id,
            chapterIndex:      clampedStart,
            startTime:         new Date().toISOString(),
            initialCash:       this.state.cash,
            initialInventory:  this.state.inventory,
            startingArchetype: archetype.id,
            expansionActive,
        });

        // Start with chapter intro
        this.state.phase = GAME_PHASES.CHAPTER_INTRO;
    }

    /**
     * Extends the game to include expansion chapters 9-10 (turns 33-40).
     * Safe to call multiple times — idempotent.
     */
    activateExpansion() {
        if (this._expansionActivated) return;
        this._allChapters = [...CHAPTERS, ...EXPANSION_CHAPTERS];
        this.state.maxTurns = 40;
        this._expansionActivated = true;
        // Shuffle expansion scenarios into the existing shuffled map
        for (const [chapterId, scenarios] of Object.entries(EXPANSION_CHAPTER_SCENARIOS)) {
            const shuffled = [...scenarios];
            for (let i = shuffled.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
            }
            if (!this.state.shuffledScenarios) this.state.shuffledScenarios = {};
            this.state.shuffledScenarios[chapterId] = shuffled;
        }
    }

    /**
     * Initialise an Endless Survival session.
     * No chapters, no story — pure procurement loop until cash < 0 or satisfaction reaches 0.
     * @param {string} industryId
     * @param {object} [opts] - { seed, weekId } for a deterministic weekly challenge
     */
    initEndless(industryId, opts = {}) {
        const industry = Object.values(INDUSTRIES).find(i => i.id === industryId);
        if (!industry) throw new Error('Invalid Industry');

        // Weekly challenge: seed the RNG so all players face the same run.
        this._rng = (opts.seed != null) ? mulberry32(opts.seed) : Math.random;
        this.state.isWeekly = opts.seed != null;
        this.state.weekId   = opts.weekId ?? null;

        const archetype = CrisisEngine.rollStartingConditions(this._rng);
        const baseCash      = Math.round(industry.metrics.initialCapital);
        const baseInventory = 1500;

        this.state.industry           = industry;
        this.state.isEndless          = true;
        this.state.endlessWave        = 1;
        this.state.endlessTurn        = 0;
        this.state.endlessSatisfaction = 100;
        this.state.endlessScore       = 0;
        this.state.endlessDeathCause  = null;

        this.state.conditionsSeed     = null;
        this.state.replay             = null;
        this.state.runKind            = null;
        this.state.startingArchetype  = archetype;
        this.state.archetypeModifiers = { ...archetype.modifiers };
        this.state.cash               = Math.round(baseCash      * archetype.cashMultiplier);
        this.state.inventory          = Math.round(baseInventory * archetype.inventoryMultiplier);
        this.state.inTransit          = [];
        this.state.backlog            = 0;
        this.state.turn               = 1;
        this.state.maxTurns           = Infinity;
        this.state.history            = [];
        this.state.chapterIndex       = 0;
        this.state.scenarioIndex      = 0;
        this.state.currentChapter     = null;
        this.state.currentScenario    = null;
        this.state.shuffledScenarios  = {};
        this.state.procurementChoices = getDefaultProcurementChoices();
        this.state.modifiers          = { leadTime: 0, unitCost: 1.0, customerSatisfaction: 100 };
        this.state.lastCrisisId       = null;
        this.state.activeCrisis       = null;
        this.state.pendingCrisis      = undefined;
        this.state.lastTurnResult     = null;
        this.state.lastStoryChoice    = null;
        this.state.worldMemory        = createWorldMemory();
        this.state.boardConfidence    = 70;
        this.state.activeContract     = null;
        this.state.activeRoute        = null;

        this.mastery = new MasteryTracker();

        // ── Debrief: start a fresh collection session (endless mode) ──
        DebriefCollector.init({
            industry:          industry.id,
            chapterIndex:      0,
            startTime:         new Date().toISOString(),
            initialCash:       this.state.cash,
            initialInventory:  this.state.inventory,
            startingArchetype: archetype.id,
            isEndless:         true,
        });

        // Begin immediately in procurement — no intros, no stories
        this.state.phase = GAME_PHASES.PROCUREMENT;
    }

    /** Compute current endless survival score. */
    _computeEndlessScore() {
        const turns = this.state.endlessTurn;
        const wave  = this.state.endlessWave;
        const cash  = Math.max(0, this.state.cash);
        const sat   = Math.max(0, this.state.endlessSatisfaction);
        return Math.round(turns * 100 + (wave - 1) * 500 + Math.floor(cash / 1000) * 5 + sat * 20);
    }

    _shuffleScenarios() {
        this.state.shuffledScenarios = {};
        const allScenarios = this._expansionActivated
            ? { ...CHAPTER_SCENARIOS, ...EXPANSION_CHAPTER_SCENARIOS }
            : CHAPTER_SCENARIOS;
        for (const [chapterId, scenarios] of Object.entries(allScenarios)) {
            // Fisher-Yates shuffle
            const shuffled = [...scenarios];
            for (let i = shuffled.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
            }
            this.state.shuffledScenarios[chapterId] = shuffled;
        }
    }

    /** Put the listed chapters' scenarios in the given id order (unknown ids are ignored; the rest follow). */
    _applyScenarioOrder(order) {
        const all = this._expansionActivated ? { ...CHAPTER_SCENARIOS, ...EXPANSION_CHAPTER_SCENARIOS } : CHAPTER_SCENARIOS;
        for (const [chapterId, ids] of Object.entries(order)) {
            const pool = all[chapterId];
            if (!pool || !Array.isArray(ids)) continue;
            const picked = ids.map(id => pool.find(sc => sc.id === id)).filter(Boolean);
            if (picked.length !== ids.length) continue;   // data changed since the order was recorded: keep the shuffle
            this.state.shuffledScenarios[chapterId] = [...picked, ...pool.filter(sc => !ids.includes(sc.id))];
        }
    }

    /**
     * The external conditions of this run — everything a same-conditions replay
     * must reproduce: the seed behind crisis/demand draws, the starting
     * position and the order of this chapter's events. Null when the run was
     * not started with a seed (older saves, other modes).
     */
    conditionsSpec() {
        const s = this.state;
        if (s.conditionsSeed == null || !s.startingArchetype || !s.currentChapter) return null;
        const chapterId = s.currentChapter.id;
        const order = (s.shuffledScenarios?.[chapterId] || []).map(sc => sc.id);
        return { seed: s.conditionsSeed, archetypeId: s.startingArchetype.id, scenarioOrder: { [chapterId]: order } };
    }

    /** Random source for one external draw: this quarter's own seeded stream when the run has a seed, else the shared one. */
    _externalRng(channel) {
        const seed = this.state.conditionsSeed;
        return seed == null ? (this._rng || Math.random) : mulberry32(streamSeed(seed, this.state.turn, STREAM[channel]));
    }

    // --- Internal chapter lookup (uses _allChapters to support expansion) ---
    _getChapterIndex(turn) {
        return this._allChapters.findIndex(ch => turn >= ch.turnsRange[0] && turn <= ch.turnsRange[1]);
    }

    _isLastTurnOfChapter(turn) {
        return this._allChapters.some(ch => ch.turnsRange[1] === turn);
    }

    // --- Get current chapter's scenarios ---
    getCurrentChapterScenarios() {
        const chapter = this.state.currentChapter;
        if (!chapter) return [];
        return this.state.shuffledScenarios[chapter.id] || [];
    }

    // --- PHASE: CHAPTER INTRO ---
    advanceFromChapterIntro() {
        this.state.phase = GAME_PHASES.STORY;
        this.triggerStoryPhase();
        return this.state;
    }

    // --- PHASE: STORY ---
    triggerStoryPhase() {
        this.state.phase = GAME_PHASES.STORY;

        // Determine current chapter from turn (supports base + expansion chapters)
        const chapterIdx = this._getChapterIndex(this.state.turn);
        if (chapterIdx >= 0) {
            this.state.chapterIndex = chapterIdx;
            this.state.currentChapter = this._allChapters[chapterIdx];
        }

        // Get scenario sequentially within the chapter using SHUFFLED list
        const chapter = this.state.currentChapter;
        const scenarios = this.state.shuffledScenarios[chapter.id] || [];
        const turnWithinChapter = this.state.turn - chapter.turnsRange[0];
        this.state.scenarioIndex = turnWithinChapter;

        const scenario = scenarios[turnWithinChapter];
        if (scenario) {
            this.state.currentScenario = scenario;
        } else {
            // Fallback: use first scenario if index out of bounds (shouldn't happen if data aligns)
            this.state.currentScenario = scenarios[0];
        }

        return this.state;
    }

    // --- PHASE: DECISION ---
    makeDecision(optionIndex) {
        if (this.state.phase !== GAME_PHASES.STORY) throw new Error('Not in Story Phase');

        const scenario = this.state.currentScenario;
        const choice = scenario.options[optionIndex];
        if (!choice) throw new Error('Invalid Option');

        // Apply Modifiers
        this.state.modifiers = { ...choice.modifiers };

        // Store story choice for procurement context banner
        this.state.lastStoryChoice = {
            scenarioTitle: scenario.title,
            optionLabel: choice.label,
            alignment: choice.conceptAlignment,
        };

        // Record mastery alignment
        if (choice.conceptAlignment && this.state.currentChapter) {
            this.mastery.recordDecision(this.state.currentChapter.id, choice.conceptAlignment);
        }

        // ── Debrief: persist story decision before it is overwritten next turn ──
        DebriefCollector.recordStoryDecision({
            turn:          this.state.turn,
            chapter:       this.state.currentChapter?.number ?? 0,
            scenarioId:    scenario.id,
            scenarioTitle: scenario.title,
            optionIndex,
            optionLabel:   choice.label,
            optionText:    choice.outcomeText,
            alignment:     choice.conceptAlignment,
        });

        this.state.phase = GAME_PHASES.PROCUREMENT;
        return {
            outcome: choice.outcomeText,
            alignment: choice.conceptAlignment,
            newState: this.state
        };
    }

    /**
     * Generate demand variance multiplier based on industry characteristics.
     * Returns { multiplier: number, event: string|null }
     *
     * Electronics: ±25%  — volatile consumer demand, seasonal spikes
     * FMCG:        ±8%   — steady replenishment, predictable
     * Pharma:      ±5%   baseline, but 15% chance of +40–60% regulatory demand spike
     */
    _generateDemandVariance(industryId) {
        const rng = this._externalRng('demand');
        const p = DEMAND_PROFILES[industryId] || { swing: 0.1 };
        if (p.spikeChance && rng() < p.spikeChance) {
            // Regulatory/emergency demand spike: +40% to +60%
            return { multiplier: 1 + p.spikeMin + rng() * p.spikeRange, event: 'regulatory_spike' };
        }
        return { multiplier: 1 + (rng() * (2 * p.swing) - p.swing), event: null };
    }

    /**
     * Compute how many turns an order will take to arrive.
     * Base lead time comes from the industry; supplier and shipping modifiers
     * (stored as weeks in the data) are converted at ~2 weeks per turn.
     * The scenario story modifier (storyLeadMod, also in weeks) is included too.
     * Minimum 1 turn — no same-turn delivery, even with premium + charter.
     */
    _computeLeadTimeTurns(supplier, shippingMethod, storyLeadMod, industryId) {
        const base = BASE_LEAD_TURNS[industryId] ?? 2;
        // Positive delays round up; negative reductions round down
        const weekToTurn = (w) => w > 0 ? Math.ceil(w / 2) : Math.floor(w / 2);
        const total = base
            + weekToTurn(supplier.leadTimeModifier)
            + weekToTurn(shippingMethod.leadTimeModifier)
            + weekToTurn(storyLeadMod || 0);
        return Math.max(1, total);
    }

    /**
     * Pre-roll this turn's micro-crisis so the UI can show it as an inbox
     * interrupt (with mitigation options) BEFORE the quarter resolves.
     * The event template is cloned so mitigations can safely mutate effects.
     * Idempotent per turn; processTurn() consumes and clears it.
     * @returns {Object|null} the pending crisis (cloned), or null
     */
    prepareTurnCrisis() {
        if (this.state.pendingCrisis !== undefined) return this.state.pendingCrisis;
        const depth = this.state.isEndless
            ? Math.max(0, this.state.endlessWave - 1)
            : this.state.chapterIndex;
        const event = CrisisEngine.rollMicroCrisis(this.state, depth, this._externalRng('crisis'));
        this.state.pendingCrisis = event
            ? { ...event, effects: { ...event.effects } }
            : null;
        return this.state.pendingCrisis;
    }

    /** Story-decision modifiers merged with persistent archetype modifiers (+ endless wave scaling). */
    _effectiveModifiers() {
        const { modifiers, archetypeModifiers } = this.state;
        const effectiveMods = {
            leadTime:             (modifiers.leadTime || 0)         + (archetypeModifiers?.leadTime || 0),
            unitCost:             (modifiers.unitCost ?? 1.0)        * (archetypeModifiers?.unitCost ?? 1.0),
            customerSatisfaction:  modifiers.customerSatisfaction ?? 100,
            demandMultiplier:     (modifiers.demandMultiplier ?? 1.0) * (archetypeModifiers?.demandMultiplier ?? 1.0),
        };

        // Endless mode: scale difficulty by wave
        if (this.state.isEndless && this.state.endlessWave > 1) {
            const wave = this.state.endlessWave;
            effectiveMods.demandMultiplier *= (1 + (wave - 1) * 0.05);  // +5% demand per wave
            effectiveMods.unitCost         *= (1 + (wave - 1) * 0.04);  // +4% cost per wave
        }
        return effectiveMods;
    }

    /** Resolve choice ids to option objects (falls back to the standard option). */
    _resolveProcurementOptions(choices) {
        const suppliers = SUPPLIERS[this.state.industry.id] || SUPPLIERS.electronics;
        return {
            supplier:        suppliers.find(s => s.id === choices.supplierId) || suppliers[1],
            shippingMethod:  SHIPPING_METHODS.find(s => s.id === choices.shippingId) || SHIPPING_METHODS[2],
            pricingStrategy: PRICING_STRATEGIES.find(p => p.id === choices.pricingId) || PRICING_STRATEGIES[1],
            inspection:      QUALITY_INSPECTIONS.find(q => q.id === choices.inspectionId) || QUALITY_INSPECTIONS[1],
        };
    }

    /**
     * Pre-resolution estimate of a procurement decision, for the decision UI.
     * Mirrors processTurn() for everything knowable before the quarter
     * resolves. It deliberately EXCLUDES what is unknown or random at decision
     * time: this quarter's micro-crisis, demand variance, and world-memory
     * echoes (requalification premiums, loyalty shields, quality-debt demand).
     * Pure — never mutates state.
     * @param {Object} choices — same shape as processTurn(choices)
     */
    estimateTurn(choices) {
        const s = this.state;
        const { supplier, shippingMethod, pricingStrategy, inspection } = this._resolveProcurementOptions(choices);
        const effectiveMods = this._effectiveModifiers();
        const orderQuantity = choices.orderQuantity || 0;
        const baseCost = 100;

        const contract = contractTerms(s.activeContract, supplier.id, orderQuantity);
        const unitCost = baseCost * supplier.costMultiplier * effectiveMods.unitCost * contract.costFactor;
        const routeCostFactor = s.activeRoute?.shippingCostFactor ?? 1.0;
        const orderCost = orderQuantity * unitCost;
        const shippingCost = orderQuantity * shippingMethod.costPerUnit * routeCostFactor;
        const inspectionCost = orderQuantity * inspection.costPerUnit;

        const waveDefectBonus = s.isEndless ? (s.endlessWave - 1) * 0.015 : 0;
        const defectRate = supplier.defectRate + waveDefectBonus;
        const totalDefective = Math.floor(orderQuantity * defectRate);
        const caughtDefects = Math.floor(totalDefective * inspection.defectCatchRate);
        const passedDefects = totalDefective - caughtDefects;
        const usableUnits = orderQuantity - totalDefective;
        const defectDisposalCost = caughtDefects * (baseCost * 0.3);

        // Holding cost is charged on stock on hand after this turn's arrivals
        const arrivingThisTurn = s.inTransit
            .filter(o => o.arrivesOnTurn <= s.turn)
            .reduce((sum, o) => sum + o.usableUnits + o.passedDefects, 0);
        const holdingCost = ((s.inventory + arrivingThisTurn) * baseCost) * (HOLDING_RATES[s.industry.id] ?? 0.05);

        const leadTimeTurns = Math.max(1,
            this._computeLeadTimeTurns(supplier, shippingMethod, effectiveMods.leadTime, s.industry.id)
            + (s.activeRoute?.leadTimeMod ?? 0));

        const purchaseCost = orderCost + shippingCost + inspectionCost + defectDisposalCost + contract.fee;
        return {
            supplier, shippingMethod, pricingStrategy, inspection,
            orderQuantity,
            unitCost,
            landedUnitCost: orderQuantity > 0 ? purchaseCost / orderQuantity : unitCost + shippingMethod.costPerUnit * routeCostFactor + inspection.costPerUnit,
            orderCost, shippingCost, inspectionCost, defectDisposalCost,
            contractFee: contract.fee,
            contractApplies: contract.applies,
            contractHonoured: contract.honoured,
            purchaseCost,
            holdingCost,
            totalDefective, caughtDefects, passedDefects, usableUnits,
            // Units that land in inventory on arrival (engine receives usable + passed defects)
            arrivingUnits: usableUnits + passedDefects,
            arrivingThisTurn,
            leadTimeTurns,
            arrivesOnTurn: s.turn + leadTimeTurns,
            // Deterministic demand forecast (same basis as the debrief's demandForecast)
            expectedDemand: Math.floor(1000 * effectiveMods.demandMultiplier * pricingStrategy.demandMultiplier),
            unitPrice: baseCost * (1 + s.industry.metrics.baseMargin) * pricingStrategy.priceMultiplier,
            effectiveMods,
        };
    }

    // --- PHASE: PROCUREMENT & RESULTS ---
    processTurn(choices) {
        if (this.state.phase !== GAME_PHASES.PROCUREMENT) throw new Error('Not in Procurement Phase');

        // Support legacy call: processTurn(number)
        if (typeof choices === 'number') {
            choices = { ...this.state.procurementChoices, orderQuantity: choices };
        }

        // Save choices for next turn defaults
        this.state.procurementChoices = { ...choices };

        // Clear last turn's crisis
        this.state.activeCrisis = null;

        // ── Debrief: capture inventory + pipeline BEFORE any receiving ──
        // These represent what the player saw when making the ordering decision.
        const _snapInventory = this.state.inventory;
        const _snapInTransit = this.state.inTransit.reduce(
            (sum, o) => sum + o.usableUnits + o.passedDefects, 0
        );
        const _snapBacklog = this.state.backlog;

        const { industry } = this.state;
        const industryId = industry.id;

        const effectiveMods = this._effectiveModifiers();

        // Use the crisis pre-rolled for the inbox interrupt if one exists;
        // otherwise roll now (endless mode, legacy callers).
        const crisis = this.state.pendingCrisis !== undefined
            ? this.state.pendingCrisis
            : this.prepareTurnCrisis();
        this.state.pendingCrisis = undefined;
        if (crisis) {
            this.state.activeCrisis = crisis;
            this.state.lastCrisisId = crisis.id;
            // ── Debrief: log crisis event ──
            DebriefCollector.recordCrisisEvent({
                turn:      this.state.turn,
                chapter:   this.state.currentChapter?.number ?? 0,
                id:        crisis.id,
                name:      crisis.name,
                severity:  crisis.severity,
                effects:   { ...crisis.effects },
                timestamp: new Date().toISOString(),
            });
        } else {
            this.state.lastCrisisId = null;
        }

        // Resolve procurement options
        const { supplier, shippingMethod, pricingStrategy, inspection } = this._resolveProcurementOptions(choices);
        const orderQuantity = choices.orderQuantity || 0;

        // World memory: past behaviour echoes into this turn's economics.
        // Evaluated before cost/demand math (reads pre-turn relationship state).
        const worldFx = computeWorldEchoes(this.state, supplier, crisis);

        // 0. Receive any in-transit orders arriving this turn
        const arrivingOrders = this.state.inTransit.filter(o => o.arrivesOnTurn <= this.state.turn);
        this.state.inTransit = this.state.inTransit.filter(o => o.arrivesOnTurn > this.state.turn);
        const unitsReceived = arrivingOrders.reduce((sum, o) => sum + o.usableUnits + o.passedDefects, 0);
        // Which orders these units came from (bookkeeping fields are absent on orders from older saves)
        const receipts = arrivingOrders.map(o => ({
            placedOnTurn:   o.placedOnTurn ?? null,
            ordered:        o.orderedUnits ?? null,
            units:          o.usableUnits + o.passedDefects,
            plannedArrival: o.plannedArrival ?? null,
        }));
        this.state.inventory = Math.max(0, this.state.inventory + unitsReceived);

        // Active supply contract: volume-commitment discount or shortfall fee
        const contractFx = evaluateContract(this.state.activeContract, supplier.id, orderQuantity);

        // 1. Calculate Costs with Modifiers (+ crisis overlays)
        // Loyalty shield softens harmful crisis cost spikes; re-onboarding
        // premiums from world memory land in worldFx.costMultiplier.
        const baseCost = 100;
        const crisisCostMult = 1 + ((crisis?.effects?.costMultiplier ?? 1.0) - 1) * worldFx.crisisShield;
        const unitCost = baseCost * supplier.costMultiplier * effectiveMods.unitCost
            * crisisCostMult * worldFx.costMultiplier * contractFx.costFactor;
        const orderCost = orderQuantity * unitCost;
        // Chapter lane (route planner) scales the base shipping cost
        const routeCostFactor = this.state.activeRoute?.shippingCostFactor ?? 1.0;
        const shippingCost = orderQuantity * shippingMethod.costPerUnit
            * (crisis?.effects?.shippingCostBoost ?? 1.0) * routeCostFactor;
        const inspectionCost = orderQuantity * inspection.costPerUnit;

        // 2. Defect handling — crisis can boost effective defect rate; endless wave scales it further
        const waveDefectBonus = this.state.isEndless ? (this.state.endlessWave - 1) * 0.015 : 0;
        const effectiveDefectRate = supplier.defectRate + (crisis?.effects?.defectRateBoost ?? 0) + waveDefectBonus;
        const totalDefective = Math.floor(orderQuantity * effectiveDefectRate);
        const caughtDefects = Math.floor(totalDefective * inspection.defectCatchRate);
        const passedDefects = totalDefective - caughtDefects;
        const usableUnits = orderQuantity - totalDefective;
        const defectDisposalCost = caughtDefects * (baseCost * 0.3);

        // 3. Demand Generation (Base + Industry Volatility + Story Modifier + Pricing + Crisis)
        const demandBase = 1000;
        const { multiplier: demVolMult, event: demandEvent } = this._generateDemandVariance(industryId);
        const demand = Math.floor(
            demandBase
            * demVolMult
            * effectiveMods.demandMultiplier
            * pricingStrategy.demandMultiplier
            * (crisis?.effects?.demandMultiplier ?? 1.0)
            * worldFx.demandMultiplier
        );

        // 3b. Crisis inventory loss (cold chain failure, recall) — applied before sales
        let crisisInventoryLost = 0;
        if (crisis?.effects?.inventoryLoss) {
            crisisInventoryLost = Math.floor(this.state.inventory * crisis.effects.inventoryLoss);
            this.state.inventory = Math.max(0, this.state.inventory - crisisInventoryLost);
        }

        // 3c. Supplier capacity cut — reduces effective order quantity dispatched
        // (loyalty shield halves the cut for long-standing supplier relationships)
        const effectiveCapacityCut = (crisis?.effects?.capacityCut ?? 0) * worldFx.crisisShield;
        const effectiveOrderQty = effectiveCapacityCut > 0
            ? Math.floor(orderQuantity * (1 - effectiveCapacityCut))
            : orderQuantity;

        // 4. Fulfill Demand (including backlog carry-over from previous turn)
        const effectiveDemand = demand + this.state.backlog;
        const sales = Math.min(this.state.inventory, effectiveDemand);
        const missedSales = Math.max(0, demand - this.state.inventory);
        const newBacklog = Math.max(0, effectiveDemand - sales);
        const backlogSatisfactionPenalty = newBacklog > 0 ? Math.min(25, newBacklog * 0.01) : 0;

        // 5. Revenue & Financials
        const basePrice = baseCost * (1 + industry.metrics.baseMargin);
        const revenue = sales * basePrice * pricingStrategy.priceMultiplier;
        // Option 7: industry-specific holding costs
        const holdingRate = HOLDING_RATES[industryId] ?? 0.05;
        const holdingCost = (this.state.inventory * baseCost) * holdingRate;

        const totalCost = orderCost + shippingCost + inspectionCost + defectDisposalCost + holdingCost + contractFx.fee;
        const profit = revenue - totalCost;

        // 6. Customer satisfaction: defects + backlog + safety stock breach
        const defectSatisfactionPenalty = passedDefects > 0 ? Math.min(passedDefects * 0.5, 20) : 0;
        const postSaleInventory = Math.max(0, this.state.inventory - sales);
        const safetyStockTarget = choices.safetyStockTarget ?? 500;
        const safetyBreach = postSaleInventory < safetyStockTarget;
        const safetyBreachPenalty = safetyBreach
            ? Math.min(15, (safetyStockTarget - postSaleInventory) * 0.015)
            : 0;
        const netSatisfaction = (effectiveMods.customerSatisfaction || 0)
            - defectSatisfactionPenalty
            - backlogSatisfactionPenalty
            - safetyBreachPenalty;

        // 7. Compute lead time and dispatch new order (with crisis capacity cut applied)
        // The chapter lane (route planner) adds/removes whole turns on top.
        const leadTimeTurns = Math.max(1,
            this._computeLeadTimeTurns(supplier, shippingMethod, effectiveMods.leadTime, industryId)
            + (this.state.activeRoute?.leadTimeMod ?? 0));
        const arrivesOnTurn = this.state.turn + leadTimeTurns;
        if (effectiveOrderQty > 0) {
            this.state.inTransit.push({
                usableUnits:   Math.floor(usableUnits   * (effectiveOrderQty / (orderQuantity || 1))),
                passedDefects: Math.floor(passedDefects * (effectiveOrderQty / (orderQuantity || 1))),
                orderQuantity: effectiveOrderQty,
                arrivesOnTurn,
                supplierName: supplier.name,
                shippingName: shippingMethod.name,
                placedOnTurn: this.state.turn,
                plannedArrival: arrivesOnTurn,
                orderedUnits: orderQuantity,
            });
        }

        // 7b. Transit delay crisis — delays all pending in-transit orders
        if (crisis?.effects?.transitDelay) {
            this.state.inTransit.forEach(o => {
                o.arrivesOnTurn += crisis.effects.transitDelay;
            });
        }

        // 8. Update state — inventory decreases by sales only; new order is in transit, not on shelf yet
        this.state.cash += profit;

        // 8b. Crisis cash adjustments (penalty or windfall)
        if (crisis?.effects?.cashPenalty) this.state.cash -= crisis.effects.cashPenalty;
        if (crisis?.effects?.cashBonus)   this.state.cash += crisis.effects.cashBonus;

        this.state.inventory = Math.max(0, this.state.inventory - sales);
        this.state.backlog = newBacklog;

        // 9. Record Result
        const result = {
            turn: this.state.turn,
            chapter: this.state.currentChapter ? this.state.currentChapter.number : 0,
            scenario: this.state.currentScenario?.title ?? `Wave ${this.state.endlessWave}`,
            demand,
            demandEvent,
            sales,
            missedSales,
            backlog: newBacklog,
            safetyBreach,
            safetyStockTarget,
            orderQuantity,
            usableUnits,
            // Cost breakdown
            orderCost,
            shippingCost,
            inspectionCost,
            defectDisposalCost,
            holdingCost,
            totalCost,
            revenue,
            profit,
            cash: this.state.cash,
            inventory: this.state.inventory,
            satisfaction: netSatisfaction,
            // Quality metrics
            defectsFound: caughtDefects,
            defectsPassed: passedDefects,
            // Lead time data
            leadTimeTurns,
            arrivesOnTurn,
            unitsReceived,
            receipts,
            demandVariance: demVolMult,
            unitsInTransit: this.state.inTransit.reduce((sum, o) => sum + o.usableUnits + o.passedDefects, 0),
            // Choices made
            supplier: supplier.name,
            shipping: shippingMethod.name,
            pricing: pricingStrategy.name,
            inspection: inspection.name,
            // Turn-start snapshots (counterfactual replay + debrief)
            startingInventory: _snapInventory,
            backlogBefore: _snapBacklog,
            industryId,
            // Active-contract outcome this quarter (null when no contract applied)
            contractNote: contractFx.note,
            contractHonoured: contractFx.honoured,
            // Active chapter lane (route planner), null when none
            routeLabel: this.state.activeRoute?.label ?? null,
            // World-memory echoes that shaped this turn (empty when none fired)
            worldEchoes: worldFx.echoes,
            // Active crisis (null if none fired this turn)
            crisis: crisis ? {
                id:              crisis.id,
                name:            crisis.name,
                ticker:          crisis.ticker,
                severity:        crisis.severity,
                consequenceText: crisis.consequenceText,
                effects:         crisis.effects,
                crisisInventoryLost,
            } : null,
        };

        this.state.history.push(result);
        this.state.lastTurnResult = result;

        // World memory: record this turn's behaviour for future echoes
        updateWorldMemory(this.state, result, supplier);

        // ── Debrief: quarter decision record ──
        // optimalOrder uses the order-up-to formula against the deterministic
        // demand forecast (no random variance, no crisis multiplier — unknowable
        // at the time the player places the order).
        {
            const _demandForecast = Math.floor(
                1000 * effectiveMods.demandMultiplier * pricingStrategy.demandMultiplier
            );
            const _optimalOrder = Math.max(
                0,
                _demandForecast + safetyStockTarget - _snapInventory - _snapInTransit
            );
            // No percentage exists against a benchmark of 0
            const _rawDev = _optimalOrder > 0
                ? (orderQuantity - _optimalOrder) / _optimalOrder * 100
                : null;
            DebriefCollector.recordDecision({
                quarter:                  result.turn,
                chapter:                  result.chapter,
                playerOrder:              orderQuantity,
                optimalOrder:             _optimalOrder,
                orderDeviation:           _rawDev === null ? '—' : (_rawDev >= 0 ? '+' : '') + _rawDev.toFixed(1) + '%',
                inventoryLevel:           result.inventory,
                demandActual:             result.demand,
                demandForecast:           _demandForecast,
                // On-time service level, counting waiting orders first (the engine records totals only, not which
                // orders were filled) — see logic/service-level.js. null when there was no new demand.
                serviceLevel:             round3(quarterServiceLevel(result)),
                serviceBasis:             SERVICE_BASIS,
                cashPosition:             result.cash,
                supplierSelected:         supplier.name,
                qualityInspectionEnabled: inspection.id !== 'none',
                inspectionTier:           inspection.name,
                shippingMethod:           shippingMethod.name,
                pricingStrategy:          pricingStrategy.name,
                timestamp:                new Date().toISOString(),
            });
        }

        // 9. Advance Turn
        this.state.turn++;

        if (this.state.isEndless) {
            // Update cumulative satisfaction (carries over between turns)
            const totalPenalty = defectSatisfactionPenalty + backlogSatisfactionPenalty + safetyBreachPenalty;
            const baseRecovery = 2; // small per-turn recovery
            this.state.endlessSatisfaction = Math.min(100, Math.max(0,
                this.state.endlessSatisfaction - totalPenalty + baseRecovery
            ));

            // Advance endless turn counter and derive wave
            this.state.endlessTurn++;
            this.state.endlessWave = Math.floor((this.state.endlessTurn - 1) / 5) + 1;

            // Update score
            this.state.endlessScore = this._computeEndlessScore();

            // Patch result with live endless state
            result.endlessWave          = this.state.endlessWave;
            result.endlessTurn          = this.state.endlessTurn;
            result.endlessSatisfaction  = this.state.endlessSatisfaction;
            result.endlessScore         = this.state.endlessScore;

            // Death conditions
            if (this.state.cash < 0) {
                this.state.endlessDeathCause = 'bankruptcy';
                this.state.phase = GAME_PHASES.ENDLESS_DEATH;
            } else if (this.state.endlessSatisfaction <= 0) {
                this.state.endlessDeathCause = 'satisfaction';
                this.state.phase = GAME_PHASES.ENDLESS_DEATH;
            } else {
                // Loop straight back to procurement — no story phases
                this.state.phase = GAME_PHASES.PROCUREMENT;
            }
        } else {
            const wasLastTurnOfChapter = this._isLastTurnOfChapter(this.state.turn - 1);
            if (this.state.turn > this.state.maxTurns) {
                this.state.phase = GAME_PHASES.GAME_OVER;
            } else if (wasLastTurnOfChapter) {
                this.state.phase = GAME_PHASES.CHAPTER_SUMMARY;
                // ── Debrief: chapter-end aggregate snapshot ──
                {
                    const _chNum    = this.state.currentChapter.number;
                    const _chId     = this.state.currentChapter.id;
                    const _chTitle  = this.state.currentChapter.title;
                    const _chTurns  = this.state.history.filter(h => h.chapter === _chNum);
                    const _cashEnd  = this.state.cash;
                    const _cashStart = _cashEnd - _chTurns.reduce((s, t) => s + (t.profit || 0), 0);
                    const _avgSvc    = round3(chapterServiceLevel(_chTurns));   // volume-weighted on-time service level
                    const _chOrders  = _chTurns.map(t => t.orderQuantity);
                    const _chDemands = _chTurns.map(t => t.demand);
                    // Var(orders) ÷ Var(demand); null when demand did not vary (undefined, never "÷ 1"); 0 is a valid value
                    const _bwRaw     = bullwhipRatio(_chDemands, _chOrders);
                    const _bwRatio   = _bwRaw === null ? null : Math.round(_bwRaw * 100) / 100;
                    const _ms = this.mastery.getChapterSummary(_chId);
                    const _chCrises = _chTurns
                        .filter(t => t.crisis)
                        .map(t => ({ ...t.crisis, turn: t.turn }));
                    DebriefCollector.recordChapterEnd({
                        chapter:           _chNum,
                        chapterId:         _chId,
                        chapterTitle:      _chTitle,
                        industry:          this.state.industry.id,
                        finalScore:        _ms.score,
                        mastered:          _ms.mastered,
                        decisionsTotal:    _chTurns.length,
                        decisionsOptimal:  _ms.decisions.optimal,
                        decisionsCautious: _ms.decisions.cautious,
                        decisionsRisky:    _ms.decisions.risky,
                        avgServiceLevel:   _avgSvc,
                        serviceBasis:      SERVICE_BASIS,
                        totalStockouts:    _chTurns.filter(t => (t.missedSales || 0) > 0).length,
                        totalOverstock:    _chTurns.filter(t => (t.holdingCost || 0) > (t.revenue || 0) * 0.15).length,
                        cashStart:         _cashStart,
                        cashEnd:           _cashEnd,
                        cashDelta:         _cashEnd - _cashStart,
                        bullwhipRatio:     _bwRatio,
                        bullwhipUndefined: ratioStatus(_chDemands, _chOrders).reason,
                        crisisEvents:      _chCrises,
                        completedAt:       new Date().toISOString(),
                    });
                }
            } else {
                this.triggerStoryPhase();
            }
        }

        return this.state;
    }

    // --- PHASE: CHAPTER SUMMARY ---
    advanceFromChapterSummary() {
        // Move to next chapter's intro (supports base + expansion chapters)
        const nextChapterIdx = this.state.chapterIndex + 1;

        // Expire any supply contract that only covered the chapter just finished
        if (this.state.activeContract &&
            nextChapterIdx > this.state.activeContract.activeThroughChapter) {
            this.state.activeContract = null;
        }
        // Expire the chapter lane too
        if (this.state.activeRoute &&
            nextChapterIdx > this.state.activeRoute.activeThroughChapter) {
            this.state.activeRoute = null;
        }

        if (nextChapterIdx < this._allChapters.length) {
            this.state.chapterIndex = nextChapterIdx;
            this.state.currentChapter = this._allChapters[nextChapterIdx];
            this.state.phase = GAME_PHASES.CHAPTER_INTRO;
        } else {
            this.state.phase = GAME_PHASES.GAME_OVER;
        }
        return this.state;
    }
}
