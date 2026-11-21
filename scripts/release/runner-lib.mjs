/**
 * Idempotent release runner logic (I/O injected so it can be tested).
 *
 * One run:  desired = releases due by the clock, minus holds
 *           live    = what the deployed site says it published (/release-state.json)
 *           if live == desired -> nothing to do (a retry or a second trigger is harmless)
 *           else deploy once, wait until the live site reports `desired`, verify it,
 *                and if the verification fails for particular releases hold exactly
 *                those releases (and their dependents) and redeploy once.
 * Nothing here sends announcements, emails or posts: the only side effect is the
 * deployment, and a deployment is a pure function of (source, clock, holds).
 */

import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { releaseState, assetFile, ASSET_DIR, ROOT } from './gate.mjs';
import { verifySite } from './verify.mjs';

export const EXIT = { OK: 0, ERROR: 1, LIVE_UNREACHABLE: 2, VERIFY_FAILED: 3 };

const sameSet = (a, b) => a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|');

/** Per-release integrity checks run BEFORE deploying: a failure holds only that release. */
export function integrityProblems(release, { root = ROOT, assetDir = ASSET_DIR } = {}) {
    const problems = [];
    for (const a of release.assets || []) {
        const f = assetFile(a, assetDir);
        if (!existsSync(f)) { problems.push(`asset missing: ${a.file}`); continue; }
        const sum = createHash('sha256').update(readFileSync(f)).digest('hex');
        if (sum !== a.sha256) problems.push(`asset changed since it was verified: ${a.file}`);
    }
    for (const slug of release.publishes || []) if (!existsSync(join(root, `${slug}.html`))) problems.push(`page source missing: ${slug}.html`);
    return problems;
}

/** Resolve the desired state: clock + persistent/env holds + integrity failures. */
export function planRelease({ now, calendar, hold = new Set(), root, assetDir }) {
    const held = new Set(hold);
    const reasons = {};
    for (let pass = 0; pass < calendar.releases.length + 1; pass++) {
        const state = releaseState({ now, calendar, hold: held });
        const bad = state.calendar.releases.filter(r => state.live.has(r.id)).find(r => integrityProblems(r, { root, assetDir }).length);
        if (!bad) return { state, reasons };
        reasons[bad.id] = integrityProblems(bad, { root, assetDir });
        held.add(bad.id);
    }
    return { state: releaseState({ now, calendar, hold: held }), reasons };
}

/**
 * @param {object} d  injected dependencies
 * @param {Date}   d.now
 * @param {object} d.calendar
 * @param {Set<string>} d.hold            persistent/env holds
 * @param {() => Promise<{live:string[]}|null>} d.fetchLiveState   null = no manifest yet (site predates staged releases)
 * @param {(holds:string[]) => Promise<void>} d.deploy               deploy to production with these releases held
 * @param {(state:object) => Promise<object>} d.verify               verifySite result for the live site
 * @param {(e:object) => void} d.log
 * @param {{force?:boolean, dryRun?:boolean, waitMs?:number, pollMs?:number, sleep?:Function, root?:string, assetDir?:string}} [o]
 */
export async function runRelease(d, o = {}) {
    const sleep = o.sleep || ((ms) => new Promise(r => setTimeout(r, ms)));
    const { log } = d;
    let { state, reasons } = planRelease({ now: d.now, calendar: d.calendar, hold: d.hold, root: o.root, assetDir: o.assetDir });
    for (const [id, why] of Object.entries(reasons)) log({ event: 'hold', release: id, reason: why });
    const desired = () => state.ordered;
    log({ event: 'plan', now: d.now.toISOString(), desired: desired(), held: [...state.held] });

    let live;
    try { live = (await d.fetchLiveState()) || { live: [] }; }
    catch (e) { log({ event: 'live-unreachable', error: String(e.message || e) }); return EXIT.LIVE_UNREACHABLE; }
    log({ event: 'live', live: live.live });

    if (!o.force && sameSet(live.live, desired())) { log({ event: 'noop', reason: 'live site already shows the desired state' }); return EXIT.OK; }
    if (o.dryRun) { log({ event: 'dry-run', wouldDeploy: true, holds: [...state.held] }); return EXIT.OK; }

    const waitFor = async () => {
        const deadline = Date.now() + (o.waitMs ?? 10 * 60_000);
        for (;;) {
            try { const l = (await d.fetchLiveState())?.live || []; if (sameSet(l, desired())) return true; } catch { /* keep polling */ }
            if (Date.now() >= deadline) return false;
            await sleep(o.pollMs ?? 20_000);
        }
    };

    for (let attempt = 1; attempt <= 2; attempt++) {
        log({ event: 'deploy', attempt, holds: [...state.held] });
        try { await d.deploy([...state.held]); } catch (e) { log({ event: 'deploy-failed', attempt, error: String(e.message || e) }); return EXIT.ERROR; }
        if (!(await waitFor())) { log({ event: 'live-state-timeout', desired: desired() }); return EXIT.VERIFY_FAILED; }
        const result = await d.verify(state);
        log({ event: 'verify', attempt, ok: result.ok, checks: result.checks.length, failed: result.failed.map(f => `[${f.release}] ${f.name} ${f.detail}`) });
        if (result.ok) { log({ event: 'done', live: desired(), complete: state.stage === state.calendar.releases.length }); return EXIT.OK; }
        const bad = result.releasesWithFailures.filter(id => state.live.has(id));
        if (attempt === 2 || !bad.length) { log({ event: 'verify-failed-final', releases: bad }); return EXIT.VERIFY_FAILED; }
        // Hold just the failing releases (dependents drop automatically) and redeploy the rest
        const held = new Set([...state.held, ...bad]);
        state = releaseState({ now: d.now, calendar: d.calendar, hold: held });
        log({ event: 'auto-hold', releases: bad, nowDesired: desired() });
    }
    return EXIT.ERROR;
}
