// The Chapter 1 debrief offer: the observation comes only from recorded
// quarters, never claims a cause the records can't show, and the Chapter 2
// introduction is derived from the game's own data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withSeed } from './helpers.mjs';
import { chapterObservation, nextChallenge } from '../src/logic/offer-moment.js';
import { GameEngine, GAME_PHASES } from '../src/logic/engine.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { CHAPTER_SCENARIOS } from '../src/data/scenarios-expanded.js';
import { ACHIEVEMENT_DEFS } from '../src/logic/achievements.js';

/** Minimal recorded quarter with every field the observation reads. */
const q = (turn, o = {}) => ({
    turn, chapter: 1, demand: 1000, sales: 1000, backlog: 0, missedSales: 0, inventory: 200, holdingCost: 8000,
    orderQuantity: 0, arrivesOnTurn: turn + 1, unitsReceived: 0, ...o,
});

test('a shortage followed by an arrival is reported as two facts, not as a cause', () => {
    const turns = [q(1, { backlog: 300, missedSales: 300, inventory: 0, orderQuantity: 1000, arrivesOnTurn: 2 }), q(2), q(3), q(4)];
    const o = chapterObservation(turns);
    assert.equal(o.kind, 'shortage_then_arrival');
    assert.match(o.text, /In Q1, 300 units of customer demand went unfilled\./);
    assert.match(o.text, /1,000 units you ordered in Q1 reached you in Q2 — after that shortage\./);
    assert.doesNotMatch(o.text, /because|caused|your mistake|should have/i);
    assert.match(o.learn, /at least a quarter/);
});

test('an order delayed by a transit-delay event is reported at its real arrival quarter', () => {
    const turns = [
        q(1, { backlog: 100, orderQuantity: 800, arrivesOnTurn: 2, crisis: { effects: { transitDelay: 1 } } }),   // fires while the order is on the way
        q(2), q(3), q(4),
    ];
    // due Q2, pushed back one quarter by the event (the engine delays in-transit orders at the end of the event's quarter)
    const o = chapterObservation(turns);
    assert.equal(o.kind, 'shortage_then_arrival');
    assert.match(o.text, /reached you in Q3/);
});

test('a shortage with no later arrival states only the outcome', () => {
    const turns = [q(1, { backlog: 50, inventory: 0 }), q(2, { backlog: 40, inventory: 0 }), q(3, { backlog: 30, inventory: 0 }), q(4, { backlog: 20, inventory: 0 })];
    const o = chapterObservation(turns);
    assert.equal(o.kind, 'shortage');
    assert.match(o.text, /In Q1, 50 units of customer demand went unfilled, and 20 were still waiting at the end of Q4\./);
    assert.doesNotMatch(o.text, /ordered/);
});

test('no shortage: reports the heaviest stock quarter and what holding it cost', () => {
    const turns = [q(1, { inventory: 100, holdingCost: 4000 }), q(2, { inventory: 900, holdingCost: 36000 }), q(3, { inventory: 50, holdingCost: 2000 }), q(4)];
    const o = chapterObservation(turns);
    assert.equal(o.kind, 'no_shortage');
    assert.match(o.text, /all 4 quarters/);
    assert.match(o.text, /Q2 you finished with 900 units unsold, and holding stock cost \$36,000/);
});

test('incomplete or older saves fall back to a neutral sentence (no invented numbers)', () => {
    for (const bad of [undefined, null, [], [q(1)], [{ turn: 1 }, { turn: 2 }], [q(1), { turn: 2, demand: 1 }]]) {
        const o = chapterObservation(bad);
        assert.equal(o.kind, 'neutral');
        assert.doesNotMatch(o.text, /\d/);
    }
});

test('on a real seeded Chapter 1 run, every number in the observation is read from the history', () => {
    for (const seed of [3, 11, 29, 101]) {
        withSeed(seed, () => {
            const e = new GameEngine();
            e.init('fmcg', true, 0);
            while (e.state.history.length < 4) {
                const { phase } = e.state;
                if (phase === GAME_PHASES.CHAPTER_INTRO) e.advanceFromChapterIntro();
                else if (phase === GAME_PHASES.STORY) e.makeDecision(0);
                else if (phase === GAME_PHASES.PROCUREMENT) { e.prepareTurnCrisis(); e.processTurn({ supplierId: 'standard', shippingId: 'standard', pricingId: 'standard', inspectionId: 'standard', safetyStockTarget: 500, orderQuantity: 900 }); }
                else break;
            }
            const turns = e.state.history.filter(h => h.chapter === 1);
            const o = chapterObservation(turns);
            const facts = new Set(turns.flatMap(t => [t.backlog, t.orderQuantity, t.inventory, Math.round(t.holdingCost)]).map(x => Math.abs(Math.round(x)).toLocaleString('en-US')));
            const nums = (o.text.replace(/Q\d/g, '').match(/\d[\d,]*\d|\d/g) || []).filter(x => x.length > 1);
            for (const num of nums) assert.ok(facts.has(num), `seed ${seed}: "${num}" in "${o.text}" is not a recorded value`);
            if (o.kind === 'shortage_then_arrival') assert.ok(turns.some(t => t.backlog > 0));
        });
    }
});

test('Chapter 2 introduction uses the real chapter, scenario and mechanic', () => {
    const ch2 = CHAPTERS[1];
    const c = nextChallenge(ch2);
    assert.equal(c.title, `Chapter 2: ${ch2.title}`);
    assert.equal(c.question, 'Can you control the bullwhip effect?');
    assert.equal(c.lead, 'Customer demand shifts. How much will you reorder, and what happens if you overreact?');
    // the example is a real scenario of that chapter and its claims are in the scenario text
    const sc = CHAPTER_SCENARIOS[ch2.id].find(s => s.title === c.example.title);
    assert.ok(sc, 'example scenario exists');
    assert.ok(sc.text.includes('3×') && sc.text.includes('28%'), 'the gist ("3×", "28%") matches the scenario text');
    // the mechanic is the real badge and threshold
    assert.ok(c.mechanic.includes(ACHIEVEMENT_DEFS.bullwhip_tamer.name));
    assert.ok(/under 1\.5/.test(ACHIEVEMENT_DEFS.bullwhip_tamer.desc) && c.mechanic.includes('1.5'));
});

test('a chapter without a written hook falls back to its own description (never blank, never wrong)', () => {
    const c = nextChallenge(CHAPTERS[2]);
    assert.equal(c.title, `Chapter 3: ${CHAPTERS[2].title}`);
    assert.equal(c.lead, CHAPTERS[2].description);
    assert.equal(c.example, null);
    assert.equal(nextChallenge(null), null);
});
