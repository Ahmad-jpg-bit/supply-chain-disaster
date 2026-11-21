// Vite plugin: applies scripts/blog/transform.mjs to the blog index and every
// article (dev and build), serves /blog-page-N in dev, and emits
// blog-page-N.html at build time (Vercel cleanUrls → /blog-page-N).
//
// Staged releases (releases/calendar.json, scripts/release/gate.mjs): the
// release state is computed ONCE per build from the clock, then used for the
// whole build, so every file in one deployment agrees. The plugin also
//  - emits live downloads to /downloads/<file> (they are not in public/),
//  - rewrites dist/sitemap.xml (live lastmod dates, live new articles),
//  - writes dist/release-state.json (what this build published about itself),
//  - and in dev returns 404 for pages/downloads that are not live yet.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { basename, join, resolve as resolvePath } from 'node:path';
import { catalogCache, buildCatalog, isArticleSource, transformArticle, transformIndex, pageCount, pageFile } from './transform.mjs';
import { releaseState, buildProcessState, gateSource, gateSitemap, isArticleReleased, gatedArticleSlugs, liveAssets, assetFile, stateManifest } from '../release/gate.mjs';

export function blogPlugin({ root }) {
    let getCatalog = catalogCache(root);
    let building = false;
    let buildState = null;          // one clock reading for the whole build
    let outDir = null;
    const stateNow = () => (building && buildState) || releaseState();

    return {
        name: 'scd-blog',
        configResolved(config) {
            building = config.command === 'build';
            outDir = resolvePath(config.root, config.build.outDir);
        },
        buildStart() {
            if (!building) return;
            buildState = buildProcessState();
            console.log(`[release] stage ${buildState.stage}/${buildState.calendar.releases.length} live: ${buildState.ordered.join(', ') || '(none)'}${buildState.held.size ? ` | held: ${[...buildState.held].join(', ')}` : ''}`);
            // One catalog per build (fails the build early if any article is malformed)
            const cat = buildCatalog(root, buildState);
            getCatalog = () => cat;
        },
        transformIndexHtml: {
            order: 'pre',
            handler(html, ctx) {
                const file = basename(ctx.filename || '');
                if (file === 'blog.html') {
                    const m = /\/blog-page-(\d+)(?:\.html)?(?:\?|$)/.exec(ctx.originalUrl || '');
                    return transformIndex(html, getCatalog(), m ? Number(m[1]) : 1);
                }
                if (isArticleSource(html)) return transformArticle(gateSource(html, file, stateNow()), file, getCatalog()).html;
                return html;
            },
        },
        configureServer(server) {
            server.middlewares.use(async (req, res, next) => {
                const url = (req.url || '').split('?')[0];
                const state = releaseState();
                // Pages that are not live yet do not exist (preview everything with SCD_RELEASE_ALL=1)
                const slug = /^\/([a-z0-9-]+)(?:\.html)?$/.exec(url)?.[1];
                if (slug && gatedArticleSlugs(state.calendar).includes(slug) && !isArticleReleased(slug, state)) { res.statusCode = 404; return res.end('Not found'); }
                const dl = /^\/downloads\/([^/]+)$/.exec(url);
                if (dl) {
                    const a = liveAssets(state).find(x => x.file === dl[1]);
                    if (!a) { res.statusCode = 404; return res.end('Not found'); }
                    res.setHeader('Content-Type', a.contentType);
                    return res.end(readFileSync(assetFile(a)));
                }
                const m = /^\/blog-page-(\d+)(?:\.html)?$/.exec(url);
                if (!m) return next();
                try {
                    const html = await server.transformIndexHtml('/blog.html', readFileSync(join(root, 'blog.html'), 'utf8'), req.url);
                    res.setHeader('Content-Type', 'text/html; charset=utf-8');
                    res.end(html);
                } catch (e) { next(e); }
            });
        },
        // 'post': Vite's own HTML plugin adds blog.html to the bundle in its generateBundle
        generateBundle: {
            order: 'post',
            handler(_opts, bundle) {
                const first = bundle['blog.html'];
                if (!first) throw new Error('[blog] blog.html missing from the bundle — cannot emit the paginated pages');
                const cat = getCatalog();
                for (let n = 2; n <= pageCount(cat); n++) {
                    this.emitFile({ type: 'asset', fileName: pageFile(n), source: transformIndex(String(first.source), cat, n, { rebuild: true }) });
                }
                for (const a of liveAssets(buildState)) {
                    const path = assetFile(a);
                    if (!existsSync(path)) throw new Error(`[release] live asset missing from releases/assets: ${a.file}`);
                    this.emitFile({ type: 'asset', fileName: a.path, source: readFileSync(path) });
                }
            },
        },
        // After Vite has copied public/: sitemap + the build's own state manifest
        closeBundle() {
            if (!building || !outDir || !buildState) return;
            const sm = join(outDir, 'sitemap.xml');
            if (existsSync(sm)) writeFileSync(sm, gateSitemap(readFileSync(sm, 'utf8'), buildState));
            writeFileSync(join(outDir, 'release-state.json'), JSON.stringify(stateManifest(buildState), null, 2) + '\n');
        },
    };
}
