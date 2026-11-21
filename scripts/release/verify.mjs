/**
 * Verifies that a built/deployed site shows exactly the right staged-release
 * state: everything live is present and correct, everything not live is
 * absent. The same checks run against a local build directory (tests) and the
 * live site (scheduled runner), through a "fetcher":
 *     async (path) => ({ status, headers, body: Buffer })
 * Every check carries the id of the release it belongs to, so a failure can
 * hold just that release (and its dependents).
 */

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { SITE, releaseDate, modifiedDateFor, gatedArticleSlugs, isArticleReleased } from './gate.mjs';

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const text = (res) => res.body.toString('utf8');

/** Fetcher over a local build output directory (cleanUrls like the host). */
export function dirFetcher(dir) {
    return async (path) => {
        const p = path.split('?')[0];
        for (const c of [p, `${p}.html`, `${p}/index.html`]) {
            const f = join(dir, c);
            if (existsSync(f) && statSync(f).isFile()) return { status: 200, headers: {}, body: readFileSync(f), local: true };
        }
        return { status: 404, headers: {}, body: Buffer.alloc(0), local: true };
    };
}

/** Fetcher over the live site; bypasses caches with a query string and no-store. */
export function liveFetcher(base = SITE) {
    return async (path) => {
        const url = `${base}${path}${path.includes('?') ? '&' : '?'}scd_verify=${Date.now()}`;
        const res = await fetch(url, { cache: 'no-store', redirect: 'follow' });
        return { status: res.status, headers: Object.fromEntries(res.headers), body: Buffer.from(await res.arrayBuffer()) };
    };
}

const ldOf = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(m => { try { return [JSON.parse(m[1])]; } catch { return []; } });

// Pages published by packs 01/02 and earlier: staged releases must never remove them
export const PRESERVED_PAGES = [
    '/', '/play', '/blog', '/supply-chain-gadgets', '/supply-chain-books', '/barcode-scanner-excel-inventory',
    '/inventory-management-classroom-activity', '/supplier-total-cost-comparison', '/office-peripheral-procurement-checklist',
    '/supply-chain-audiobooks', '/small-business-purchasing-process', '/excel-supply-chain-management',
];

export async function verifySite(fetcher, state) {
    const checks = [];
    const add = (release, name, pass, detail = '') => checks.push({ release, name, pass: !!pass, detail: pass ? '' : String(detail) });
    const cache = new Map();
    const get = async (p) => { if (!cache.has(p)) cache.set(p, await fetcher(p)); return cache.get(p); };
    const { calendar } = state;

    // Manifest of the deployed build (live runs only; a local dist has it too)
    const man = await get('/release-state.json');
    if (man.status === 200) {
        let m = {}; try { m = JSON.parse(text(man)); } catch { /* reported below */ }
        add('*', 'release-state.json lists exactly the live releases', JSON.stringify(m.live) === JSON.stringify(state.ordered), `${JSON.stringify(m.live)} vs ${JSON.stringify(state.ordered)}`);
    } else add('*', 'release-state.json is published', false, `HTTP ${man.status}`);

    for (const p of PRESERVED_PAGES) {
        const r = await get(p);
        add('*', `existing page still live: ${p}`, r.status === 200, `HTTP ${r.status}`);
    }

    // Everywhere a not-yet-live article could leak
    const sitemap = text(await get('/sitemap.xml'));
    const indexPages = ['/blog'];
    for (let n = 2; n <= 12; n++) { const r = await get(`/blog-page-${n}`); if (r.status !== 200) break; indexPages.push(`/blog-page-${n}`); }
    const leakScan = [...indexPages, '/rss.xml', '/supply-chain-gadgets', '/barcode-scanner-excel-inventory', '/inventory-management-classroom-activity', '/supplier-total-cost-comparison', '/'];

    for (const rel of calendar.releases) {
        const live = state.live.has(rel.id);
        const R = rel.id;

        for (const a of rel.assets || []) {
            const res = await get(`/${a.path}`);
            if (live) {
                add(R, `${a.file}: served (200)`, res.status === 200, `HTTP ${res.status}`);
                if (res.status === 200) {
                    add(R, `${a.file}: bytes match the verified file`, sha256(res.body) === a.sha256, 'sha256 differs from releases/calendar.json');
                    if (!res.local) {
                        add(R, `${a.file}: content type`, (res.headers['content-type'] || '').startsWith(a.contentType), res.headers['content-type']);
                        add(R, `${a.file}: X-Robots-Tag noindex (duplicate resource)`, /noindex/i.test(res.headers['x-robots-tag'] || ''), res.headers['x-robots-tag'] || '(none)');
                    }
                }
            } else add(R, `${a.file}: not public before release (404)`, res.status === 404, `HTTP ${res.status}`);
        }

        for (const slug of rel.publishes || []) {
            const res = await get(`/${slug}`);
            if (live) {
                const html = text(res);
                add(R, `/${slug}: page served`, res.status === 200, `HTTP ${res.status}`);
                add(R, `/${slug}: one H1`, (html.match(/<h1[\s>]/g) || []).length === 1);
                add(R, `/${slug}: self-referencing canonical`, html.includes(`<link rel="canonical" href="${SITE}/${slug}"`));
                add(R, `/${slug}: indexable`, !/noindex/i.test(html.match(/<meta name="robots"[^>]*>/)?.[0] || ''));
                const lds = ldOf(html).map(d => d['@type']);
                add(R, `/${slug}: BlogPosting + BreadcrumbList structured data`, lds.includes('BlogPosting') && lds.includes('BreadcrumbList'), lds.join(','));
                const bp = ldOf(html).find(d => d['@type'] === 'BlogPosting');
                add(R, `/${slug}: datePublished is the release date (${releaseDate(rel.at)})`, bp?.datePublished === releaseDate(rel.at), bp?.datePublished);
                add(R, `/${slug}: in the sitemap`, sitemap.includes(`<loc>${SITE}/${slug}</loc>`));
                add(R, `/${slug}: no Product/Review/AggregateRating markup`, !/"@type":\s*"(Product|Review|AggregateRating|Offer)"/.test(html));
            } else {
                add(R, `/${slug}: not public before release (404)`, res.status === 404, `HTTP ${res.status}`);
                add(R, `/${slug}: not in the sitemap`, !sitemap.includes(`/${slug}`));
                for (const p of leakScan) {
                    const r = await get(p);
                    add(R, `/${slug}: not referenced from ${p}`, r.status !== 200 || !text(r).includes(`/${slug}`), 'found a reference');
                }
            }
        }

        for (const m of rel.pageMarkers || []) {
            const owner = (rel.publishes || []).includes(m.page);
            const res = await get(m.page === 'blog' ? '/blog' : `/${m.page}`);
            if (live) add(R, `${m.page}: contains "${m.contains.slice(0, 60)}"`, res.status === 200 && text(res).includes(m.contains), `HTTP ${res.status}`);
            else if (owner) add(R, `${m.page}: absent before release`, res.status === 404, `HTTP ${res.status}`);
            else add(R, `${m.page}: does not yet contain "${m.contains.slice(0, 60)}"`, res.status === 200 && !text(res).includes(m.contains), `HTTP ${res.status}`);
        }

        // No future "Updated" date before its release; the right one after
        for (const slug of rel.modifies || []) {
            const res = await get(`/${slug}`);
            const html = text(res);
            const mod = ldOf(html).find(d => d['@type'] === 'BlogPosting')?.dateModified;
            if (live) {
                const want = modifiedDateFor(slug, state);
                add(R, `/${slug}: dateModified is ${want}`, mod === want, mod);
                const sm = sitemap.match(new RegExp(`<loc>${SITE.replace(/\./g, '\\.')}/${slug}</loc>\\s*<lastmod>([^<]*)</lastmod>`))?.[1];
                add(R, `/${slug}: sitemap lastmod is ${want}`, sm === want, sm);
            } else add(R, `/${slug}: dateModified does not show this release's date (${releaseDate(rel.at)}) early`, mod !== releaseDate(rel.at), mod);
        }
    }

    // A released article must have no unresolved gate markers in the output
    for (const p of ['/barcode-scanner-excel-inventory', '/supplier-total-cost-comparison', '/inventory-management-classroom-activity', '/supply-chain-gadgets']) {
        const res = await get(p);
        add('*', `${p}: no leftover release markers`, res.status === 200 && !/data-release|data-file-size/.test(text(res)));
    }
    for (const slug of gatedArticleSlugs(calendar)) {
        if (isArticleReleased(slug, state)) continue;
        const r = await get(`/${slug}`);
        add('*', `/${slug}: unreleased page is 404`, r.status === 404, `HTTP ${r.status}`);
    }

    const failed = checks.filter(c => !c.pass);
    return { ok: failed.length === 0, checks, failed, releasesWithFailures: [...new Set(failed.map(c => c.release).filter(r => r !== '*'))] };
}
