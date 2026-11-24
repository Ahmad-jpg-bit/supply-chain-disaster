/**
 * Light read of this browser's saved campaign for the static homepage.
 *
 * The homepage must not load the game (engine, run store, cloud sync), so this
 * reads the run index (`scd_runs_v3`, see logic/run-store.js) directly. It only
 * considers runs in progress (not parked on a chapter summary) saved as this browser's own ("guest") — runs owned
 * by a cloud account are shown by /play itself, which knows the session. Reading
 * never writes anything. Anything unexpected → null, and the homepage shows the
 * normal "Play Chapter 1 free" button.
 */

const INDEX_KEY = 'scd_runs_v3';
const CHAPTER_TURNS = 4;   // every chapter is four quarters

const INDUSTRY_NAME = { fmcg: 'Consumer goods (FMCG)', pharma: 'Pharmaceuticals', electronics: 'Consumer electronics' };

/** "Consumer goods (FMCG) · Chapter 1 · quarter 2 of 4" (or "… · chapter complete"). */
export function describeSaved(m) {
    const name = INDUSTRY_NAME[m.industryId] || 'Your campaign';
    const chapter = Number.isFinite(m.chapterNumber) ? m.chapterNumber : 1;
    if (m.phase === 'PHASE_CHAPTER_SUMMARY' || m.phase === 'PHASE_GAME_OVER') return `${name} · Chapter ${chapter} complete`;
    const turn = Number.isFinite(m.turn) ? m.turn : 1;
    const quarter = ((turn - 1) % CHAPTER_TURNS) + 1;
    return `${name} · Chapter ${chapter} · quarter ${quarter} of ${CHAPTER_TURNS}`;
}

/** @returns {{ runId: string, industryId: string, text: string } | null} the most recently played unfinished run */
export function activeSavedCampaign(storage = globalThis.localStorage) {
    try {
        const idx = JSON.parse(storage.getItem(INDEX_KEY) || 'null');
        const runs = Object.values(idx?.runs || {})
            .filter(m => m && m.runId && m.owner === 'guest' && m.status !== 'completed' && !m.cloudDeleted && m.phase !== 'PHASE_CHAPTER_SUMMARY' && m.phase !== 'PHASE_GAME_OVER')
            .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        const m = runs[0];
        return m ? { runId: m.runId, industryId: m.industryId, text: describeSaved(m) } : null;
    } catch { return null; }
}
