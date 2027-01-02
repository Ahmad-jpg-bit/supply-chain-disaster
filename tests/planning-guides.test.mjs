// Forecasting, seasonal and spare parts guides, and the 31 December 2026 corrections: arithmetic, published code, links and removed claims.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { parse } from 'node-html-parser';

const [FC, SE, SP] = ['demand-forecasting-small-business', 'seasonal-inventory-planning', 'spare-parts-inventory-management'];
const NEW = [FC, SE, SP], FIXED = ['adaptive-inventory-policies', 'predictive-analytics-jit-risk', 'supply-chain-data-literacy', 'collaboration-costs-supply-chains'];
const read = (s) => readFileSync(`${s}.html`, 'utf8');
const content = (s) => parse(read(s)).querySelector('.article-content');
const text = (s) => content(s).text.replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const rows = (s) => content(s).querySelectorAll('tr').map(r => r.querySelectorAll('td').map(c => c.text.trim()));
const row = (s, k) => rows(s).find(r => r[0] === k);
const svg = (f) => readFileSync(`public/images/articles/${f}.svg`, 'utf8');
const n = (x, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const sum = (a) => a.reduce((x, y) => x + y, 0);
const unescape = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const python = (s) => [...read(s).matchAll(/<pre><code class="language-python">([\s\S]*?)<\/code><\/pre>/g)].map(m => unescape(m[1]));

test('forecasting: repaired history, four methods and the order', () => {
    const t = text(FC), months = rows(FC).slice(1, 13), y1 = months.map(r => +r[1]), y2 = months.map(r => +r[2]);
    assert.equal(sum(y1), 1220); assert.equal(sum(y2), 1309);
    const aug = Math.round(96 / 22 * 31), fixed = sum(y2) - 96 + aug, g = fixed / 1220;
    assert.equal(aug, 135); assert.equal(fixed, 1348); assert.equal(((g - 1) * 100).toFixed(1), '10.5'); assert.equal(((1309 / 1220 - 1) * 100).toFixed(1), '7.3');
    const act = [101, 88, 113, 121, 152, 149], all = [...y2, ...act], total = sum(act); assert.equal(total, 724);
    const methods = {
        'Same as last month': act.map((_, i) => all[11 + i]), 'Three-month average': act.map((_, i) => Math.round(sum(all.slice(9 + i, 12 + i)) / 3)),
        'Same month last year': y2.slice(0, 6), 'Last year × 1.105': y2.slice(0, 6).map(v => Math.round(v * 1.105)),
    };
    for (const [name, f] of Object.entries(methods)) {
        const e = sum(f.map((v, i) => Math.abs(v - act[i]))), b = sum(f) - total;
        assert.deepEqual(rows(FC).find(r => r[0] === name && r.length === 5).slice(1), [f.join(', '), String(e), `${(e / total * 100).toFixed(1)}%`, b < 0 ? `−${-b}` : `+${b}`], name);
    }
    assert.ok(methods['Same month last year'].every((v, i) => v < act[i]) && t.includes('six times out of six'));
    assert.equal(methods['Three-month average'].filter((v, i) => v < act[i]).length, 5);
    const jul = Math.round(140 * 1.105), au = Math.round(135 * 1.105), short = jul + au + 40 - 220;
    assert.deepEqual([jul, au, short, Math.ceil(short / 24) * 24, Math.round(96 * 1.073), au - 103], [155, 149, 124, 144, 103, 46]);
    assert.equal(row(FC, 'In cartons of 24')[2], '144'); assert.equal(row(FC, 'Short by')[2], '124');
    assert.match(t, /It does not show which method will win for yours/);
    for (const v of ['growth: 156', 'Actual: 149', 'average: 129']) assert.ok(svg('forecast-methods-compared').includes(v));
});

test('seasonal: one-time order table, split order and the date', () => {
    const t = text(SE), D = [300, 400, 500, 600, 700], P = [.15, .3, .3, .15, .1], ev = (f) => sum(D.map((d, i) => f(d) * P[i]));
    assert.equal(Math.round(sum(P) * 100), 100); assert.equal(Math.round(ev(d => d)), 475); assert.equal((16 / 24).toFixed(2), '0.67');
    const avg = {};
    for (const q of D) {
        const profit = (d) => Math.min(q, d) * 34 + Math.max(q - d, 0) * 10 - q * 18; avg[q] = Math.round(ev(profit));
        assert.deepEqual(row(SE, String(q)).slice(1), [n(q * 18), n(avg[q]), n(profit(300)), `${Math.round(ev(d => d > q ? 1 : 0) * 100)}%`, String(Math.round(ev(d => Math.max(q - d, 0))))]);
        assert.ok(svg('seasonal-order-profit').includes(`>${n(avg[q])}<`));
    }
    assert.equal(Math.max(...Object.values(avg)), avg[500]);
    assert.ok(t.includes(`rises by ${n(avg[400] - avg[300])}`) && t.includes(`rises by ${avg[500] - avg[400]}`) && avg[500] - avg[600] === 200);
    const split = Math.round(ev(d => Math.min(400, d) * 16 - Math.max(400 - d, 0) * 8 + Math.min(Math.max(d - 400, 0), 200) * 11));
    assert.equal(split, 6920); assert.ok(t.includes(n(split)) && split - avg[500] === 360);
    let d = new Date(Date.UTC(2027, 10, 1)); const seen = [];
    for (const k of [7, 35, 30, 14]) { d = new Date(d - k * 864e5); seen.push(d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })); }
    assert.deepEqual(seen, ['25 October', '20 September', '21 August', '7 August']); assert.equal(d.getUTCDay(), 6);
    assert.match(t, /Twelve weeks of sales cannot answer the question/);
});

test('spare parts: availability, break-even and van figures', () => {
    const t = text(SP), m = 3 * 6 / 52, fact = (k) => k ? k * fact(k - 1) : 1, pois = (k) => sum(Array.from({ length: k + 1 }, (_, i) => Math.exp(-m) * m ** i / fact(i)));
    [['1', 71, 0], ['2', 95, 0], ['3', 99.5, 1]].forEach(([k, p, dp]) => { assert.equal(+(pois(k - 1) * 100).toFixed(dp), p); assert.equal(rows(SP).find(r => r[0] === k && r.length === 2)[1], `${p}%`); assert.ok(svg('spare-bearing-availability').includes(`${p}%`)); });
    assert.equal(Math.round(pois(1) * 100), 95); // trap 1: demand in six weeks no more than one
    const wk = 3 / 52; assert.equal((6 * wk + 1.65 * Math.sqrt(6 * wk)).toFixed(1), '1.3');
    assert.equal(2400 * .2, 480); assert.equal(.25 * (4 * 900 + 600), 1050); assert.equal((480 / 4200).toFixed(3), '0.114'); assert.equal(4200 / 480, 8.75); assert.ok(t.includes('one every 8.75 years'));
    const C = (a, b) => fact(a) / fact(b) / fact(a - b), bin = (k) => sum(Array.from({ length: k + 1 }, (_, i) => C(8, i) * .2 ** i * .8 ** (8 - i)));
    assert.deepEqual([2, 3, 4].map(k => Math.round(bin(k) * 100)), [80, 94, 99]);
    assert.match(t, /Safety and legal duties come first/); assert.match(t, /not been reviewed by a maintenance or reliability specialist/);
});

test('adaptive policies: the safety stock code prints the table, and matches the reorder guide formula', (tc) => {
    const code = python(FIXED[0]), ss = code.find(c => c.includes('def safety_stock')), t = text(FIXED[0]);
    for (const c of code) assert.doesNotMatch(c, /<em>|<strong>/);
    const f = (z, L, s) => z * Math.sqrt(L * 400 + 1e4 * s * s);
    assert.deepEqual([f(1.6448536, 20, 3), f(1.6448536, 26, 6)].map(Math.round), [515, 1001]);
    assert.deepEqual([Math.ceil(f(1.65, 20, 3)), Math.ceil(f(1.65, 26, 6))], [517, 1005]);
    assert.equal(3601 - 2515, 600 + 486); assert.ok(t.includes('1,086 units: 600') && t.includes('and 486 because'));
    assert.match(t, /does not guarantee that stock will be there, and no inventory specialist has reviewed/); assert.match(t, /95% cycle service level/);
    assert.doesNotMatch(t, /Risk multipliers|25-40%|34%|Python 3\.9/);
    const r = spawnSync('python', ['-I', '-'], { input: ss, encoding: 'utf8' });
    if (r.error) return tc.skip('python not available');
    assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /Normal \| safety stock 515 \| reorder point 2515\s+Elevated risk \| safety stock 1001 \| reorder point 3601/);
    const rest = [code.find(c => c.includes('def recommend_order')), code.find(c => c.includes('class SupplierRiskScorer'))].join('\n') +
        '\nassert recommend_order(1000,1000,0,2000,515)==515 and recommend_order(1000,1515,0,2000,515)==0\ns=SupplierRiskScorer({"a":.5,"b":.5})\nassert s.classify_risk_tier(s.calculate_composite_score({"a":80,"b":60}))=="critical"\ntry:\n    s.calculate_composite_score({"a":80}); raise SystemExit(1)\nexcept ValueError: pass\n';
    assert.equal(spawnSync('python', ['-I', '-'], { input: rest, encoding: 'utf8' }).status, 0);
    for (const c of [...code, ...python(FIXED[1])]) assert.equal(spawnSync('python', ['-I', '-c', 'import ast,sys;ast.parse(sys.stdin.read())'], { input: c, encoding: 'utf8' }).status, 0, c.slice(0, 60));
});

test('the four corrected pages keep their corrections', () => {
    const lit = text('supply-chain-data-literacy'), col = text('collaboration-costs-supply-chains'), jit = text('predictive-analytics-jit-risk');
    assert.ok(lit.includes('delivered only 2 of its last 6 on time (33%)') && lit.includes('=STDEV.S(B2:B13)')); assert.doesNotMatch(lit, /67%|57%/);
    assert.match(lit, /12 weeks is enough to practise and to see recent variation\. It cannot show a yearly season/);
    assert.ok(col.includes('Hypothetical example.') && Math.round(1.645 * 20 * 4) === 132 && Math.round(1.645 * 15 * 4) === 99);
    for (const s of ['collaboration-costs-supply-chains']) assert.doesNotMatch(read(s), /23%|8[-–]15%|8 to 15/);
    assert.doesNotMatch(jit, /55%|48[-–]72|hazard intelligence|Python 3\.9/i); assert.doesNotMatch(read('predictive-analytics-jit-risk'), /content="[^"]*(\*\*|\]\()/);
    for (const s of FIXED) assert.match(read(s), /"dateModified": "2026-12-31"/, s);
});

test('no article says this site provides supplier visibility, alerts or hazard intelligence', () => {
    for (const f of readdirSync('.').filter(x => x.endsWith('.html') && /class="article-header"/.test(readFileSync(x, 'utf8'))))
        for (const p of parse(readFileSync(f, 'utf8')).querySelectorAll('.article-content p, .article-content li'))
            assert.doesNotMatch(p.text, /Supply Chain Disaster[^.]{0,30}(provides?|offers?|delivers?)[^.]{0,120}(hazard|visibility|alert|intelligence)/i, f);
});

test('new guides: disclosure, sources, metadata, links and sitemap', () => {
    const map = readFileSync('public/sitemap.xml', 'utf8');
    for (const s of NEW) {
        const c = content(s), t = text(s), h = read(s), html = c.innerHTML;
        assert.match(h, /<body data-no-ai-cta>/); assert.match(h, /"datePublished": "2026-12-31"/); assert.doesNotMatch(h, /AggregateRating|"Review"|FAQPage|href="(SRC|LST):/);
        assert.doesNotMatch(t, /we tested|hands-on|we tried|our customers|we have seen|best (tool|software|product)|commission|sponsor|partner program|search volume/i, s);
        if (html.includes('-pricing"')) assert.ok(html.indexOf('Disclosure:') > 0 && html.indexOf('Disclosure:') < html.indexOf('data-link-kind') && /We have not tested any/.test(t) && /desk research/.test(t), s);
        for (const a of c.querySelectorAll('a[href^="http"]')) { assert.equal(a.getAttribute('data-link-kind'), 'source'); assert.doesNotMatch(a.getAttribute('href'), /[?&](ref|aff|utm_\w+|via|tag)=/i); }
        const internal = new Set(c.querySelectorAll('a[href^="/"]').map(a => a.getAttribute('href')));
        for (const l of internal) assert.ok(l === '/play' || existsSync(`${l.slice(1)}.html`), `${s} ${l}`);
        for (const o of NEW) if (o !== s) assert.ok(internal.has(`/${o}`) || (s === SP), `${s} links to ${o}`);
        assert.ok(internal.has('/reorder-points-safety-stock-guide') || s === SE);
        const img = c.querySelector('img'); assert.ok(img.getAttribute('alt').length > 40 && existsSync(`public${img.getAttribute('src')}`));
        const d = parse(h).querySelector('meta[name=description]').getAttribute('content').length; assert.ok(d >= 110 && d <= 160);
    }
    for (const s of [...NEW, ...FIXED]) assert.equal((map.match(new RegExp(`/${s}</loc>\\s*<lastmod>2026-12-31<`, 'g')) || []).length, 1, s);
    const inbound = { 'reorder-points-safety-stock-guide': NEW, 'excel-supply-chain-management': [FC], 'best-mrp-software-small-manufacturers': [FC], 'automated-purchase-orders-inventory-replenishment': [SE], 'inventory-management-software-ecommerce': [SE], 'inventory-management-software-small-business': [SP], 'inventory-accuracy-stock-discrepancies': [SP] };
    for (const [s, to] of Object.entries(inbound)) for (const o of to) assert.equal(read(s).split(`href="/${o}"`).length, 2, `${s} -> ${o}`);
});

test('no article shows raw Markdown code marks or escapes to readers', () => {
    for (const f of readdirSync('.').filter(x => x.endsWith('.html') && /class="article-header"/.test(readFileSync(x, 'utf8')))) {
        const visible = readFileSync(f, 'utf8').replace(/<(script|style|pre)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '');
        assert.doesNotMatch(visible, /`|\\[_$]/, f);
    }
});

test('older pages: figures without a source stay removed', () => {
    const gone = { 'information-technology-supply-chain': /76% of manufacturers|57% of supply|96% of tech/, 'supply-chain-data-literacy-signs': /Only 53%|57% of supply|80% of (organizations|retailers)/, 'supply-chain-talent-gap': /Karyl Fowler|62% of leaders|38% (of|are)|ADEC/, 'jit-vulnerability-framework': /average of 12 days|48-72 hours|15-30%/, 'digital-supply-chain-risk-management': /55\.6%/, 'predictive-risk-complex-adaptive-systems': /80% of implementation|48% increase|89% faster|platforms like/ };
    for (const [s, re] of Object.entries(gone)) assert.doesNotMatch(text(s), re, s);
});

test('JIT vulnerability score: units cancel, example adds up, and a lower score always means more risk', () => {
    const t = text('jit-vulnerability-framework');
    assert.match(t, /Vulnerability_Score = Buffer_Days \/ \(Lead_Time × Variance_Coefficient\)/);
    assert.equal(3 / (20 * 0.2), 0.75); assert.match(t, /score is 3 \/ 4 = 0\.75/);
    assert.doesNotMatch(t, /Buffer_Days × Daily_Consumption|score above 0\.8|Raise yellow threshold/);
});

test('JIT buffer example: each row adds up and three days is the cheapest buffer', () => {
    const late = [1, 1, 2, 2, 3, 4], years = 2, loss = 2000, hold = 4000 * 0.3;
    for (let d = 1; d <= 4; d++) {
        const reach = late.filter(x => x >= d).length / years;
        assert.deepEqual(row('jit-vulnerability-framework', String(d)), [String(d), reach.toFixed(1), n(reach * loss), n(hold), reach * loss > hold ? 'Yes' : 'No']);
    }
    const total = (b) => b * hold + sum(late.map(x => Math.max(0, x - b))) / years * loss;
    assert.equal([0, 1, 2, 3, 4, 5, 6].sort((a, b) => total(a) - total(b))[0], 3);
    assert.doesNotMatch(text('jit-vulnerability-framework'), /Optimal_Buffer_Days|cost-optimized/);
});

test('no article lists our own homepage as a source', () => {
    for (const f of readdirSync('.').filter(x => x.endsWith('.html'))) assert.doesNotMatch(readFileSync(f, 'utf8'), /<li><a href="https?:\/\/(www\.)?supplychaindisaster\.com\/?"/, f);
});
