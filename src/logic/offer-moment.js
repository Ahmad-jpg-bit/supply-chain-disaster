/**
 * Content for the moment after the free chapter: one observation about the
 * player's own run and an introduction to the next chapter.
 *
 * Pure functions over recorded history and the game's own data. Nothing here
 * invents numbers or claims a cause the records can't establish:
 *   · every figure is read from the history entries of the chapter;
 *   · a shortage and a later arrival are reported as two facts ("customers
 *     waited in Q1; your order reached you in Q2"), never as "X caused Y";
 *   · anything incomplete (older saves, missing fields) falls back to a
 *     neutral sentence.
 */

import { arrivalQuarter } from './beginner.js';
import { CHAPTER_SCENARIOS } from '../data/scenarios-expanded.js';
import { ACHIEVEMENT_DEFS } from './achievements.js';

const n = (x) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(x || 0);
const money = (x) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(Math.abs(x || 0));

const NEUTRAL = {
    kind: 'neutral',
    text: 'Every quarter of this chapter is saved. The next chapter builds on the same decisions — what to order, and when — under harder conditions.',
    learn: null,
};

const hasFacts = (t) => t && [t.turn, t.demand, t.sales, t.backlog, t.inventory].every(Number.isFinite);

/**
 * One meaningful observation from the chapter's recorded quarters.
 * @param {Array} turns — history entries of the finished chapter, in play order
 * @returns {{ kind: 'shortage_then_arrival'|'shortage'|'no_shortage'|'neutral', text: string, learn: string|null }}
 */
export function chapterObservation(turns) {
    if (!Array.isArray(turns) || turns.length < 2 || !turns.every(hasFacts)) return { ...NEUTRAL };
    const last = turns[turns.length - 1];
    const short = turns.find(t => t.backlog > 0);

    if (short) {
        const waiting = `In Q${short.turn}, ${n(short.backlog)} units of customer demand went unfilled`;
        // An order placed in or before the short quarter that only reached the warehouse afterwards
        const late = turns
            .filter(t => t.orderQuantity > 0 && t.turn <= short.turn)
            .map(t => ({ order: t, due: arrivalQuarter(t, turns) }))
            .find(o => o.due > short.turn && o.due <= last.turn);
        if (late) {
            return {
                kind: 'shortage_then_arrival',
                text: `${waiting}. The ${n(late.order.orderQuantity)} units you ordered in Q${late.order.turn} reached you in Q${late.due} — after that shortage.`,
                learn: 'Orders take at least a quarter to arrive, so only stock you already hold, or have on the way, can serve a quarter’s customers.',
            };
        }
        return {
            kind: 'shortage',
            text: `${waiting}, and ${n(last.backlog)} were still waiting at the end of Q${last.turn}.`,
            learn: 'Orders take at least a quarter to arrive, so the quantity you order now shapes later quarters, not this one.',
        };
    }

    const heaviest = turns.reduce((a, b) => (b.inventory > a.inventory ? b : a));
    if (Number.isFinite(heaviest.holdingCost) && heaviest.inventory > 0) {
        return {
            kind: 'no_shortage',
            text: `Every customer was served in all ${turns.length} quarters. In Q${heaviest.turn} you finished with ${n(heaviest.inventory)} units unsold, and holding stock cost ${money(heaviest.holdingCost)} that quarter.`,
            learn: 'Extra stock protects customers from surprises, but it costs money to keep — the balance is the skill.',
        };
    }
    return { ...NEUTRAL };
}

/**
 * Introduction to the chapter after the free one, from the chapter record and
 * the scenario data — never typed twice. `question` / `lead` are the written
 * hook for the chapters we offer next; any other chapter falls back to its own
 * description so nothing is ever blank or wrong.
 * @param {Object} chapter — an entry of CHAPTERS
 */
const HOOKS = {
    bullwhip_effect: {
        question: 'Can you control the bullwhip effect?',
        lead: 'Customer demand shifts. How much will you reorder, and what happens if you overreact?',
        example: { scenarioId: 'retailer_panic', gist: 'retailers rush-order about 3× their usual volume while consumer sell-through is up only 28%' },
        mechanic: () => `The chapter compares how much your orders swing with how much customer demand swings (the bullwhip ratio). Keep it under 1.5 and you earn the “${ACHIEVEMENT_DEFS.bullwhip_tamer.name}” badge.`,
    },
};

export function nextChallenge(chapter) {
    if (!chapter) return null;
    const hook = HOOKS[chapter.id];
    const title = `Chapter ${chapter.number}: ${chapter.title}`;
    if (!hook) return { kicker: 'Next chapter', title, question: chapter.title, lead: chapter.description, example: null, mechanic: null };
    const sc = (CHAPTER_SCENARIOS[chapter.id] || []).find(s => s.id === hook.example.scenarioId);
    return {
        kicker: 'Next challenge',
        title,
        question: hook.question,
        lead: hook.lead,
        example: sc ? { title: sc.title, gist: hook.example.gist } : null,
        mechanic: hook.mechanic(),
    };
}
