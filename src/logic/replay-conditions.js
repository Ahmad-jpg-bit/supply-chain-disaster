/**
 * "Replay the same conditions" for the Guided FMCG Chapter 1.
 *
 * What is the same in a replay (and why that is fair): the starting position
 * (archetype → cash, stock, standing modifiers), the order of the chapter's
 * story events, and every external random draw — each quarter's surprise
 * event and demand variation come from a stream keyed by (run seed, quarter),
 * so nothing the player does can change them (GameEngine._externalRng).
 * What differs is whatever the player decides, and what follows from it.
 *
 * The replay stores the first attempt's outcome in its own save
 * (state.replay), so the comparison survives a reload and does not depend on
 * the earlier run still existing on the device.
 */

const n = (x) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.abs(x || 0));
const money = (x) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(Math.abs(x || 0));

export const REPLAY_PURPOSE = 'Can you serve more demand without tying up too much cash?';

/**
 * The comparable outcome of a finished chapter, in the game's own definitions:
 *   unitsShort   — units of demand stock couldn't fill, summed over the chapter's quarters (the "Units short" figure)
 *   stillWaiting — units of customer demand still unfilled when the chapter ended (final backlog)
 *   endingStock  — units in stock at the end of the last quarter
 *   profit       — chapter profit (sum of quarterly profit)
 * @param {Array} turns — the chapter's history entries, in play order
 */
export function chapterOutcome(turns) {
    if (!Array.isArray(turns) || !turns.length) return null;
    const last = turns[turns.length - 1];
    const sum = (k) => turns.reduce((s, t) => s + (Number(t[k]) || 0), 0);
    const outcome = {
        quarters: turns.length,
        unitsShort: sum('missedSales'),
        stillWaiting: Number(last.backlog) || 0,
        endingStock: Number(last.inventory) || 0,
        profit: sum('profit'),
    };
    return Object.values(outcome).every(Number.isFinite) ? outcome : null;
}

/**
 * Can this finished run be replayed under the same conditions? Only runs that
 * were started with a conditions seed (this release onward) can; older saves
 * simply don't get the option.
 * @param {Object} engine — GameEngine with the chapter's quarters in its history
 * @param {Object} chapter — the finished chapter ({ number, turnsRange })
 */
export function canReplaySame(engine, chapter) {
    const spec = engine.conditionsSpec();
    if (!spec || !chapter) return false;
    const turns = engine.state.history.filter(h => h.chapter === chapter.number);
    const expected = chapter.turnsRange[1] - chapter.turnsRange[0] + 1;
    return turns.length === expected && chapterOutcome(turns) !== null;
}

/**
 * What startGame needs to begin the replay: the conditions to reproduce and
 * the baseline the new attempt will be compared with.
 * @returns {{ conditions: Object, replay: Object }|null}
 */
export function replayStart(engine, chapter) {
    if (!canReplaySame(engine, chapter)) return null;
    const turns = engine.state.history.filter(h => h.chapter === chapter.number);
    const attempt = (engine.state.replay?.attempt || 1) + 1;
    return {
        conditions: engine.conditionsSpec(),
        replay: { attempt, baseline: { attempt: attempt - 1, outcome: chapterOutcome(turns) } },
    };
}

const ROWS = [
    { key: 'unitsShort',   label: 'Units short',                      kind: 'units', note: 'demand your stock couldn\'t fill, all quarters' },
    { key: 'stillWaiting', label: 'Still unfilled at the end',        kind: 'units', note: 'units of customer demand waiting' },
    { key: 'endingStock',  label: 'Stock at the end',                 kind: 'units', note: 'units left in the warehouse' },
    { key: 'profit',       label: 'Chapter profit',                   kind: 'money', note: '' },
];

const fmt = (kind, v) => (kind === 'money' ? `${v < 0 ? '−' : ''}${money(v)}` : `${n(v)} units`);

function change(kind, a, b) {
    const d = b - a;
    if (d === 0) return { text: 'Same', tone: 'same' };
    const more = d > 0;
    return { text: kind === 'money' ? `${money(d)} ${more ? 'more' : 'less'}` : `${n(d)} ${more ? 'more' : 'fewer'}`, tone: more ? 'up' : 'down' };
}

/**
 * Both attempts side by side. Differences are stated, not judged: more stock
 * can mean more demand served or more cash tied up, and the player weighs it.
 * @param {Object} base — chapterOutcome of the earlier attempt
 * @param {Object} cur  — chapterOutcome of this attempt
 * @returns {Array<{ label, note, before, after, change, tone }>}
 */
export function compareOutcomes(base, cur) {
    if (!base || !cur) return [];
    return ROWS.map(r => {
        const c = change(r.kind, base[r.key], cur[r.key]);
        return { label: r.label, note: r.note, before: fmt(r.kind, base[r.key]), after: fmt(r.kind, cur[r.key]), change: c.text, tone: c.tone };
    });
}
