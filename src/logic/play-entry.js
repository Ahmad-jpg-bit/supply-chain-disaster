/**
 * How /play decides what an entry link means. Pure (no DOM, no storage), so the
 * rules that protect saved campaigns are unit-tested.
 *
 *   /play?begin=1[&industry=fmcg]  "Play Chapter 1 free" from the homepage: starts the free FMCG Chapter 1 —
 *                                  ONLY when this visitor has no campaign in progress (a finished Chapter 1 parked on its summary doesn't count). With a saved campaign the
 *                                  link is ignored and the player sees Resume (a link can never start a run on top of one).
 *   /play?resume=<runId>           "Resume campaign" from the homepage: resumes exactly that run if it is visible,
 *                                  unfinished and not deleted; otherwise ignored.
 *   anything else                  no action: the page just renders (industry/start params only preselect).
 */

import { FREE_INTRO } from '../data/packages.js';

/** A run the player can resume right now. */
export const isResumable = (m) => Boolean(m) && m.status !== 'completed' && !m.cloudDeleted;

/**
 * A run that is mid-chapter. A run parked on a chapter summary (a finished free Chapter 1 waiting for the Core
 * Game Pass) is resumable but not "in progress": a link that begins a new free Chapter 1 may still start one,
 * because starting a run never replaces another.
 */
export const isInProgress = (m) => isResumable(m) && m.phase !== 'PHASE_CHAPTER_SUMMARY' && m.phase !== 'PHASE_GAME_OVER';

/**
 * @param {{ params: URLSearchParams, runs: Array<Object>, canPlayFree: boolean }} p
 *        runs = the visible runs for this visitor (RS.visibleRuns)
 * @returns {{ kind: 'resume', runId: string } | { kind: 'begin', industryId: string } | { kind: 'none' }}
 */
export function entryIntent({ params, runs, canPlayFree }) {
    const resumeId = params.get('resume');
    if (resumeId) {
        const m = runs.find(r => r.runId === resumeId);
        return isResumable(m) ? { kind: 'resume', runId: m.runId } : { kind: 'none' };
    }
    if (params.get('begin') === '1') {
        const requested = params.get('industry');
        const industryId = FREE_INTRO.industryId;
        if (requested && requested !== industryId) return { kind: 'none' };      // only the free industry can begin from a link
        if (!canPlayFree || runs.some(isInProgress)) return { kind: 'none' };     // never on top of a campaign in progress
        return { kind: 'begin', industryId };
    }
    return { kind: 'none' };
}

/** "start_param" / "home_begin" / "home_resume" / "direct": the analytics label for how this visit entered /play. */
export function entryLabel(params, intent) {
    if (intent.kind === 'begin') return 'home_begin';
    if (intent.kind === 'resume') return 'home_resume';
    return params.get('start') === '1' ? 'start_param' : 'direct';
}
