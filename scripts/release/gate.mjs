/**
 * Release gating (Node only — build time and tests, never shipped to browsers).
 *
 * releases/calendar.json lists staged releases with exact instants. A build
 * computes which releases are "live" for the current clock and omits everything
 * else, so a deployment is a pure function of (source, now, holds): rebuilding
 * and redeploying at the same time always gives the same site (idempotent).
 *
 * A release is live when:  now >= its instant  AND  it is not held  AND  every
 * release it depends on is live.
 *
 * Authoring in article sources (all markers are removed from the output):
 *   data-release="<id>"        keep the element only once <id> is live
 *   data-release-until="<id>"  keep the element only while <id> is NOT live
 *   data-file-size="<name>"    text becomes the real size of that published file
 * Unknown ids throw, so a typo fails the build instead of leaking or hiding content.
 *
 * Calendar fields per release: assets[] (published only once live), publishes[]
 * (whole article pages that do not exist before the release), modifies[]
 * (articles whose dateModified / sitemap lastmod becomes the release date, in
 * Asia/Karachi, once live) and pageMarkers[] (used by verification only).
 *
 * Environment: SCD_RELEASE_NOW=<ISO instant> pretends it is that moment;
 * SCD_RELEASE_ALL=1 treats every release as live (local preview, tests);
 * SCD_RELEASE_HOLD=id,id holds releases (and their dependents).
 */

import { readFileSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'node-html-parser';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const CALENDAR_PATH = join(ROOT, 'releases', 'calendar.json');
export const ASSET_DIR = join(ROOT, 'releases', 'assets');
export const HOLDS_PATH = join(ROOT, 'releases', 'holds.json');
export const TIMEZONE = 'Asia/Karachi';
export const SITE = 'https://www.supplychaindisaster.com';

export class ReleaseError extends Error {
    constructor(msg) { super(`[release] ${msg}`); this.name = 'ReleaseError'; }
}

export function loadCalendar(path = CALENDAR_PATH) {
    const cal = JSON.parse(readFileSync(path, 'utf8'));
    const ids = new Set();
    let prev = -Infinity;
    for (const r of cal.releases) {
        if (!r.id || ids.has(r.id)) throw new ReleaseError(`duplicate or missing release id: ${r.id}`);
        ids.add(r.id);
        const t = Date.parse(r.at);
        if (Number.isNaN(t)) throw new ReleaseError(`${r.id}: invalid "at" instant ${r.at}`);
        if (!/[zZ]|[+-]\d\d:\d\d$/.test(r.at)) throw new ReleaseError(`${r.id}: "at" needs an explicit UTC offset`);
        if (t < prev) throw new ReleaseError(`${r.id}: releases must be listed in time order`);
        prev = t;
    }
    for (const r of cal.releases) for (const d of r.dependsOn || []) if (!ids.has(d)) throw new ReleaseError(`${r.id}: unknown dependency ${d}`);
    return cal;
}

export function nowFromEnv(env = process.env) {
    if (env.SCD_RELEASE_ALL === '1') return new Date('9999-01-01T00:00:00Z');
    if (env.SCD_RELEASE_NOW) {
        const d = new Date(env.SCD_RELEASE_NOW);
        if (Number.isNaN(d.getTime())) throw new ReleaseError(`SCD_RELEASE_NOW is not a valid instant: ${env.SCD_RELEASE_NOW}`);
        return d;
    }
    return new Date();
}

export function holdsFromEnv(env = process.env, holdsPath = HOLDS_PATH) {
    const out = new Set((env.SCD_RELEASE_HOLD || '').split(',').map(s => s.trim()).filter(Boolean));
    if (existsSync(holdsPath)) for (const id of JSON.parse(readFileSync(holdsPath, 'utf8')).hold || []) out.add(id);
    return out;
}

/** @returns {{ now: Date, live: Set<string>, ordered: string[], stage: number, held: Set<string>, calendar: object }} */
export function releaseState({ now = nowFromEnv(), calendar = loadCalendar(), hold = holdsFromEnv() } = {}) {
    const live = new Set();
    for (const r of calendar.releases) {
        if (Date.parse(r.at) > now.getTime()) continue;
        if (hold.has(r.id)) continue;
        if ((r.dependsOn || []).some(d => !live.has(d))) continue;
        live.add(r.id);
    }
    const ordered = calendar.releases.map(r => r.id).filter(id => live.has(id));
    return { now, live, ordered, stage: ordered.length, held: hold, calendar };
}

let processState = null;
/** One clock reading per process: vite.config.js and the plugin must agree about what is live for a whole build. */
export function buildProcessState() {
    return (processState ||= releaseState());
}

const must = (state, id, where) => {
    if (!state.calendar.releases.some(r => r.id === id)) throw new ReleaseError(`${where}: unknown release id "${id}"`);
    return state.live.has(id);
};

/** Date of a release in the site's time zone (YYYY-MM-DD). */
export function releaseDate(at) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(at));
}

/** Latest live release date that modifies `slug`, or null. */
export function modifiedDateFor(slug, state) {
    const dates = state.calendar.releases.filter(r => state.live.has(r.id) && (r.modifies || []).includes(slug)).map(r => releaseDate(r.at));
    return dates.length ? dates.sort().at(-1) : null;
}

/** Is this article page published? (Pages not named by any release always are.) */
export function isArticleReleased(slug, state) {
    const owner = state.calendar.releases.find(r => (r.publishes || []).includes(slug));
    return owner ? state.live.has(owner.id) : true;
}
export const gatedArticleSlugs = (calendar = loadCalendar()) => calendar.releases.flatMap(r => r.publishes || []);

/** Page inputs for vite.config.js: only released gated articles. */
export function gatedArticleInputs(root, resolve, state = releaseState()) {
    return Object.fromEntries(gatedArticleSlugs(state.calendar).filter(s => isArticleReleased(s, state)).map(s => [s, resolve(root, `${s}.html`)]));
}

/** Assets that are public in this state: [{ file, path, contentType, sha256, release }]. */
export function liveAssets(state) {
    return state.calendar.releases.filter(r => state.live.has(r.id)).flatMap(r => (r.assets || []).map(a => ({ ...a, release: r.id })));
}
export const assetFile = (a, dir = ASSET_DIR) => join(dir, a.file);

export function formatSize(bytes) {
    return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1048576).toFixed(1)} MB`;
}

/**
 * Apply the gates to an article's source HTML. Returns the input unchanged when
 * it carries no gate markers and has no live modification date.
 */
export function gateSource(html, file, state = releaseState(), assetDir = ASSET_DIR) {
    const slug = file.replace(/\.html$/, '');
    const modified = modifiedDateFor(slug, state);
    if (!/data-release|data-file-size/.test(html) && !modified) return html;
    const root = parse(html, { comment: true });

    for (const el of root.querySelectorAll('[data-release]')) {
        const id = el.getAttribute('data-release');
        if (must(state, id, `${file} data-release`)) el.removeAttribute('data-release'); else el.remove();
    }
    for (const el of root.querySelectorAll('[data-release-until]')) {
        const id = el.getAttribute('data-release-until');
        if (must(state, id, `${file} data-release-until`)) el.remove(); else el.removeAttribute('data-release-until');
    }
    for (const el of root.querySelectorAll('[data-file-size]')) {
        const name = el.getAttribute('data-file-size');
        const path = join(assetDir, name);
        if (!state.calendar.releases.some(r => (r.assets || []).some(a => a.file === name))) throw new ReleaseError(`${file}: data-file-size names an asset that is not in the calendar: ${name}`);
        el.set_content(formatSize(statSync(path).size));
        el.removeAttribute('data-file-size');
    }

    if (modified) {
        const head = root.querySelector('head');
        for (const s of root.querySelectorAll('script[type="application/ld+json"]')) {
            let data; try { data = JSON.parse(s.text); } catch { continue; }
            if (data?.['@type'] !== 'BlogPosting') continue;
            if (!data.dateModified || data.dateModified < modified) {
                data.dateModified = modified;
                s.set_content(`\n  ${JSON.stringify(data, null, 2).replace(/</g, '\\u003c')}\n  `);
            }
        }
        const metaMod = root.querySelector('meta[property="article:modified_time"]');
        if (metaMod) { if ((metaMod.getAttribute('content') || '') < modified) metaMod.setAttribute('content', modified); }
        else {
            const pub = root.querySelector('meta[property="article:published_time"]');
            const tag = `<meta property="article:modified_time" content="${modified}" />`;
            if (pub) pub.insertAdjacentHTML('afterend', `\n  ${tag}`); else head?.insertAdjacentHTML('beforeend', `\n  ${tag}\n`);
        }
    }
    return root.toString();
}

/** Sitemap: apply live lastmod dates and add live gated articles. */
export function gateSitemap(xml, state) {
    const nl = xml.includes('\r\n') ? '\r\n' : '\n';
    let out = xml;
    const slugs = new Set(state.calendar.releases.flatMap(r => r.modifies || []));
    for (const slug of slugs) {
        const date = modifiedDateFor(slug, state);
        if (!date) continue;
        const re = new RegExp(`(<loc>${SITE.replace(/[.]/g, '\\.')}/${slug}</loc>\\s*<lastmod>)[^<]*(</lastmod>)`);
        if (re.test(out)) out = out.replace(re, `$1${date}$2`);
    }
    for (const slug of gatedArticleSlugs(state.calendar)) {
        if (!isArticleReleased(slug, state) || out.includes(`<loc>${SITE}/${slug}</loc>`)) continue;
        const owner = state.calendar.releases.find(r => (r.publishes || []).includes(slug));
        const block = `  <url>${nl}    <loc>${SITE}/${slug}</loc>${nl}    <lastmod>${releaseDate(owner.at)}</lastmod>${nl}    <changefreq>monthly</changefreq>${nl}    <priority>0.7</priority>${nl}  </url>${nl}`;
        out = out.replace('</urlset>', `${block}</urlset>`);
    }
    return out;
}

/** What a deployed build publishes about itself (served as /release-state.json). */
export function stateManifest(state, builtAt = new Date()) {
    return { schema: 1, stage: state.stage, live: state.ordered, held: [...state.held], clock: state.now.getFullYear() > 9000 ? 'all' : state.now.toISOString(), builtAt: builtAt.toISOString() };
}
