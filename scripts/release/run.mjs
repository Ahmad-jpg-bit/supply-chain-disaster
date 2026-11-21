#!/usr/bin/env node
/**
 * Scheduled release runner. Safe to run any number of times: it deploys only when
 * the live site does not already show the state that is due (see runner-lib.mjs).
 *
 *   node scripts/release/run.mjs                 run what is due now
 *   node scripts/release/run.mjs --dry-run       show the plan, change nothing
 *   node scripts/release/run.mjs --verify-only   verify the live site against the due state
 *   node scripts/release/run.mjs --force         redeploy even if live already matches
 *   --now <ISO instant>  pretend it is that time (planning/dry runs only)
 *   --site <url>         site to check (default https://www.supplychaindisaster.com)
 * Environment: SCD_RELEASE_LOG (log file), SCD_RELEASE_HOLD (comma-separated ids)
 * Exit codes: 0 ok / nothing to do, 1 error, 2 live site unreachable, 3 verification failed.
 */
import { spawn } from 'node:child_process';
import { appendFileSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ROOT, SITE, loadCalendar, holdsFromEnv, releaseState } from './gate.mjs';
import { runRelease, EXIT } from './runner-lib.mjs';
import { verifySite, liveFetcher } from './verify.mjs';

const argv = process.argv.slice(2);
const flag = (n) => argv.includes(n);
const opt = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };

const site = (opt('--site') || process.env.SCD_SITE || SITE).replace(/\/$/, '');
const now = opt('--now') ? new Date(opt('--now')) : new Date();
if (Number.isNaN(now.getTime())) { console.error('invalid --now'); process.exit(EXIT.ERROR); }
const logFile = process.env.SCD_RELEASE_LOG || join(ROOT, 'releases', 'logs', 'run.jsonl');
mkdirSync(dirname(logFile), { recursive: true });
const local = (d) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Karachi', dateStyle: 'short', timeStyle: 'medium' }).format(d);
const log = (e) => { const line = JSON.stringify({ ts: new Date().toISOString(), pkt: local(new Date()), ...e }); console.log(line); appendFileSync(logFile, line + '\n'); };

// One run at a time (stale after 45 minutes)
const lock = join(dirname(logFile), 'run.lock');
try { if (Date.now() - statSync(lock).mtimeMs > 45 * 60_000) rmSync(lock, { recursive: true, force: true }); } catch { /* none */ }
try { mkdirSync(lock); } catch { log({ event: 'skipped', reason: 'another run is in progress' }); process.exit(EXIT.OK); }
const unlock = () => { try { rmSync(lock, { recursive: true, force: true }); } catch { /* ignore */ } };
process.on('exit', unlock); process.on('SIGINT', () => process.exit(EXIT.ERROR));

const calendar = loadCalendar();
const hold = holdsFromEnv();

const deploy = (holds) => new Promise((resolve, reject) => {
    const args = ['vercel', 'deploy', '--prod', '--yes', ...(holds.length ? ['--build-env', `SCD_RELEASE_HOLD=${holds.join(',')}`] : [])];
    const p = spawn('npx', args, { cwd: ROOT, shell: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    p.stdout.on('data', d => { out += d; process.stdout.write(d); });
    p.stderr.on('data', d => { out += d; process.stderr.write(d); });
    p.on('close', code => code === 0 ? resolve() : reject(new Error(`vercel exited ${code}: ${out.slice(-400)}`)));
});

const fetchLiveState = async () => {
    const res = await fetch(`${site}/release-state.json?scd=${Date.now()}`, { cache: 'no-store' });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
};

if (flag('--verify-only')) {
    const state = releaseState({ now, calendar, hold });
    const r = await verifySite(liveFetcher(site), state);
    log({ event: 'verify-only', stage: state.stage, ok: r.ok, checks: r.checks.length, failed: r.failed.map(f => `[${f.release}] ${f.name} ${f.detail}`) });
    process.exit(r.ok ? EXIT.OK : EXIT.VERIFY_FAILED);
}

const code = await runRelease(
    { now, calendar, hold, fetchLiveState, deploy, verify: (state) => verifySite(liveFetcher(site), state), log },
    { force: flag('--force'), dryRun: flag('--dry-run') },
);
if (code === EXIT.OK && !flag('--dry-run') && releaseState({ now, calendar, hold }).stage === calendar.releases.length) {
    writeFileSync(join(dirname(logFile), 'complete.json'), JSON.stringify({ completedAt: new Date().toISOString(), pkt: local(new Date()) }, null, 2));
}
process.exit(code);
