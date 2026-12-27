// Inventory comparisons and operational guides (2026-12): worked arithmetic, disclosure, links and claims that must not creep in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { parse } from 'node-html-parser';

const [KVI, FVI, KVF, CVN, ERP] = ['katana-vs-inflow', 'fishbowl-vs-inflow', 'katana-vs-fishbowl', 'cin7-vs-netsuite', 'erp-vs-inventory-management-software'];
const [MW, WIP, ACC, ROP, PO, BAR] = ['multi-warehouse-inventory-management', 'raw-materials-wip-finished-goods-inventory', 'inventory-accuracy-stock-discrepancies', 'reorder-points-safety-stock-guide', 'automated-purchase-orders-inventory-replenishment', 'barcode-inventory-management-implementation'];
const COMPARISONS = [KVI, FVI, KVF, CVN], ALL = [...COMPARISONS, ERP, MW, WIP, ACC, ROP, PO, BAR];
const read = (s) => readFileSync(`${s}.html`, 'utf8');
const content = (s) => parse(read(s)).querySelector('.article-content');
const text = (s) => content(s).text.replace(/&lt;/g, '<').replace(/\s+/g, ' ');
const rows = (s) => content(s).querySelectorAll('tr').map(r => r.querySelectorAll('td').map(c => c.text.trim()));
const row = (s, k) => rows(s).find(r => r[0] === k);
const svg = (f) => readFileSync(`public/images/articles/${f}.svg`, 'utf8');
const usd = (n, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const sd = (a) => { const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1)); };

test('Katana vs inFlow: mash example and three-year prices', () => {
    const t = text(KVI), a = 400 * 0.1, b = 600 * 0.1;
    assert.ok(t.includes(`55 + 60 − 100 = ${55 + 60 - a - b} kg`) && t.includes(`needs ${b - (55 - a)} kg more`) && t.includes(`still ${b - 55} kg short`));
    for (const [team, m] of [['5 users', 399], ['10 users', 629], ['20 users', 859]]) assert.deepEqual(row(KVI, team).slice(2), [`${usd(m * 12 + 499)} USD`, `${usd(m * 36 + 499)} USD`]);
    assert.ok(7000 * 3 > 399 * 36 + 499 && 7000 * 3 < 859 * 36 + 499);
});

test('Fishbowl vs inFlow: two-year known costs', () => {
    const f = 429 * 12, i = (299 + 39) * 12;
    assert.deepEqual(row(FVI, 'Known cost, year two').slice(1), [`${usd(f)} USD`, `${usd(i)} USD`]);
    assert.equal(row(FVI, 'Known cost, year one')[2], `${usd(i + 499)} USD`);
    assert.deepEqual(row(FVI, 'Two years, known costs').slice(1), [`${usd(2 * f)} USD plus setup`, `${usd(2 * i + 499)} USD`]);
    assert.ok(text(FVI).includes(`gap is ${usd(2 * f - 2 * i - 499)} USD`));
    for (const n of [2 * f, 2 * i + 499]) assert.ok(svg('fishbowl-inflow-cost').includes(`>${usd(n)}<`));
});

test('Katana vs Fishbowl: net and gross wheels', () => {
    const t = text(KVF), gross = 30 * 2, net = gross - 22;
    assert.ok(t.includes(`build ${net} more wheels`) && t.includes(`${gross} × 28 = ${usd(gross * 28)}`) && t.includes(`${net} × 28 = ${usd(net * 28)}`) && t.includes(`${(gross - net) * 28} spokes, 22 hubs`));
    assert.ok(t.includes(`675 × 12 = ${usd(675 * 12)}`) && t.includes(`${usd(675 * 36)} USD over three years`));
});

test('Cin7 vs NetSuite: landed cost, reconciliation hours, no invented NetSuite price', () => {
    const t = text(CVN), total = 3000 * 12 + 4500, unit = total / 3000;
    assert.ok(row(CVN, 'Landed cost')[2].startsWith(usd(unit, 2)));
    assert.equal(row(CVN, 'Cost of lamps sold')[2], `${usd(800 * unit)} USD`);
    assert.equal(row(CVN, 'Stock left')[2], `${usd(2200 * unit)} USD`);
    const missed = (total - 3000) / 3000; // late freight never reaches Cin7: both systems agree and both are wrong
    assert.ok(t.includes(`37,500 ÷ 3,000 = ${usd(missed, 2)} USD in both systems`) && t.includes(`stock of ${usd(2200 * missed)} USD`) && t.includes(`both are ${usd(2200 * (unit - missed))} USD too low`) && t.includes(`here ${usd(800 * (unit - missed))} USD`));
    assert.match(row(CVN, 'General ledger')[1], /financial module/);
    assert.doesNotMatch(t, /no average cost in Core/);
    const h = 2 * 3 * 8 * 12;
    assert.ok(t.includes(`or ${h} a year`) && t.includes(`${usd(h * 35)} USD a year`));
    assert.match(row(CVN, 'Yearly software')[1], new RegExp(`${usd(599 * 12)} USD.*${usd(1199 * 12)} USD`));
    assert.doesNotMatch(row(CVN, 'Yearly software')[2] + row(CVN, 'Setup')[2] + row(CVN, 'Published price')[2], /\d/);
});

test('ERP: late freight and the three-year frame', () => {
    const t = text(ERP), c = 4200 / 500;
    assert.equal(row(ERP, 'Cost of the 120 sold')[2], `${usd(120 * c)} USD`);
    assert.equal(row(ERP, 'Value of the 380 left')[2], `${usd(380 * c)} USD`);
    assert.equal(row(ERP, 'Gross profit on the sale')[2], `${usd(120 * 20 - 120 * c)} USD`);
    assert.ok(t.includes(`${usd(120 * 0.4)} USD belongs`) && t.includes(`${usd(380 * 0.4)} USD to those`));
    const p = 9000 * 3 + 5000 + 80 * 35 + 3 * 100 * 35, e = 30000 * 3 + 40000 + 600 * 35 + 3 * 60 * 35;
    assert.deepEqual(row(ERP, 'Three-year total').slice(1), [usd(p), usd(e)]);
    assert.ok(t.includes(`${usd(e - p)} more over three years`));
    assert.match(t, /you do not need an ERP/);
});

test('Multiple warehouses: balances from the move log, transfer size, pooled buffer', () => {
    const t = text(MW), moves = rows(MW).filter(r => r.length === 4 && /^(Opening count|Supplier delivery|Customer orders|Transfer shipped|Damaged)/.test(r[0]));
    assert.equal(moves.length, 7);
    const bal = (p) => moves.reduce((s, [, f, to, q]) => s + (to === p ? +q : 0) - (f === p ? +q : 0), 0);
    assert.deepEqual([bal('Main'), bal('North'), bal('In transit')], [640, 85, 120]);
    assert.deepEqual(row(MW, 'On hand: physically there').slice(1), ['640', '85', '120', String(640 + 85 + 120)]);
    assert.deepEqual([640 - 210, 85 - 60, 640 - 210 + 85 - 60], [430, 25, 455]);
    const pos = 85 - 60 + 120, target = 18 * 11 + 30;
    assert.ok(t.includes(`18 × 4 + 30 = ${18 * 4 + 30} bags`) && t.includes(`in transit = ${pos}`) && t.includes(`= ${target} bags`) && t.includes(`${target} − ${pos} = ${target - pos}`) && t.includes(`or ${Math.ceil((target - pos) / 12) * 12}`));
    assert.ok(t.includes(`or ${Math.ceil(30 * Math.SQRT2)} bags`) && t.includes(`saving is ${60 - Math.ceil(30 * Math.SQRT2)} bags`) && t.includes(`117 ÷ 120 = ${117 / 120 * 100}%`));
});

test('Raw materials to finished goods: batch cost, yield, oil variance and WIP', () => {
    const t = text(WIP), dry = 312 + 72 + 24, wrap = 580 * 0.08 + 3 * 24, total = dry + wrap;
    assert.ok(Math.abs(wrap - 118.4) < 1e-9 && Math.abs(total - 526.4) < 1e-9);
    assert.ok(t.includes(`${usd(total, 2)} ÷ 600`) && t.includes(`${usd(total, 2)} ÷ 576`));
    assert.match(row(WIP, 'Wrong: divide by bars poured')[2], new RegExp(usd(total / 600, 2)));
    assert.match(row(WIP, 'Right: divide by good bars')[2], new RegExp(usd(total / 576, 2)));
    assert.equal(576 / 600, 0.96);
    assert.ok(t.includes(`at least ${usd(Math.ceil(1000 / 0.96))}`) && t.includes(`${usd(1200 * 0.96)} good bars`) && t.includes(`extra ${1200 * 0.96 - 1000}`));
    assert.ok(t.includes(`408 ÷ 582 = ${usd(408 / 582, 2)}`) && t.includes(`${usd(408 / 582 * 6, 2)} USD`));
    assert.ok(t.includes(`526.40 − 4.21 = ${usd(total - 408 / 582 * 6, 2)} USD`));
    assert.equal(usd((total - 408 / 582 * 6) / 576, 2), '0.91');
    assert.equal(180 + 200 - 5 * 45, 155);
    assert.ok(Math.abs(5 * (46.2 - 45) - (155 - 149)) < 1e-9);
    const fg = Math.round(830 * 0.91);
    assert.equal(row(WIP, 'Total')[1], `${usd(1480 + 5 * dry + fg)} USD`);
    assert.ok(t.includes(`falls to ${usd(1480 + fg)} USD`));
});

test('Accuracy: record score, count workload, error trace and causes', () => {
    const t = text(ACC), items = rows(ACC).filter(r => r.length === 6 && /Pass|Fail/.test(r[5]));
    const n = (x) => Number(x.replace(/[^\d−-]/g, '').replace('−', '-'));
    let gross = 0;
    for (const r of items) { const d = n(r[2]) - n(r[1]); gross += Math.abs(d); assert.equal(d, n(r[3])); assert.equal(Math.abs(d) <= n(r[4]) ? 'Pass' : 'Fail', r[5], r[0]); }
    assert.equal(items.length, 6);
    assert.equal(items.filter(r => r[5] === 'Pass').length, 3);
    assert.equal(items.reduce((s, r) => s + n(r[1]), 0), items.reduce((s, r) => s + n(r[2]), 0));
    assert.ok(t.includes(`= ${gross} units`));
    const counts = 75 * 12 + 125 * 4 + 300 * 2;
    assert.ok(t.includes(`${usd(counts)} counts is ${counts / 250} a day`) && t.includes(`${counts / 250 * 4} minutes`));
    assert.equal(40 + 24 - 10 - 6, 48); assert.equal(40 + 12 - 10 - 6, 36);
    assert.equal(14 + 10 + 7 + 5 + 4, 40); assert.equal((14 + 10) / 40, 0.6);
});

test('Reorder points: both methods recomputed from the published lists', () => {
    const t = text(ROP), list = (re) => t.match(re)[1].split(',').map(Number);
    const d = list(/last 12 weeks: ([\d, ]+)\./), l = list(/last six orders: ([\d, ]+)\./);
    const avg = d.reduce((a, b) => a + b, 0) / 12, L = l.reduce((a, b) => a + b, 0) / 6;
    assert.deepEqual([avg, L], [48, 4]);
    const v1 = L * sd(d) ** 2, v2 = avg ** 2 * sd(l) ** 2, s = Math.sqrt(v1 + v2), ss = Math.ceil(1.65 * s);
    assert.equal(row(ROP, 'From sales ups and downs')[2], usd(v1)); assert.equal(row(ROP, 'From late deliveries')[2], usd(v2));
    assert.equal(row(ROP, 'Safety stock')[2], String(ss)); assert.equal(row(ROP, 'Reorder point')[2], String(avg * L + ss));
    const worst = Math.max(...d) * Math.max(...l);
    assert.ok(t.includes(`= ${worst}. Minus 192`) && t.includes(`${worst - 192 - ss} fewer filters`) && t.includes(`${(worst - 192 - ss) * 22} USD`));
    for (const [lvl, z] of [['90%', 1.28], ['95%', 1.65], ['98%', 2.05], ['99%', 2.33]]) { const x = Math.ceil(z * s); assert.deepEqual(row(ROP, lvl).slice(2, 4), [String(x), `${usd(x * 22)} USD`]); }
    const steady = Math.ceil(1.65 * sd(d) * 2);
    assert.ok(steady === 28 && t.includes(`so ${steady} filters`) && t.includes(`${ss - steady} extra units, worth ${usd((ss - steady) * 22)} USD`));
    const pos = 190 + 120 - 15, target = 48 * 6 + Math.ceil(1.65 * Math.sqrt(6 * sd(d) ** 2 + v2));
    assert.ok(t.includes(`= ${pos}`) && t.includes(`288 + 79 = ${target}`) && t.includes(`${target} − ${pos} = ${target - pos}`));
    const p = list(/pump sold ([\d, ]+) over/), four = p.reduce((a, b) => a + b, 0) / 3;
    assert.equal(Math.ceil(four + 1.65 * sd(p) * 2), 17);
    assert.equal(Math.max(...p.slice(0, 9).map((_, i) => p[i] + p[i + 1] + p[i + 2] + p[i + 3])), 13);
});

test('Purchase orders: suggested quantity and three-way match', () => {
    const t = text(PO), pos = 140 - 60 + 50, q = Math.ceil((400 - pos) / 24) * 24;
    assert.ok(pos === 130 && q === 288 && t.includes(`${q} × 3.20`) && row(PO, 'Order value')[2] === `${usd(q * 3.2, 2)} USD`);
    assert.ok(t.includes(`288 ÷ 45 = ${(q / 45).toFixed(1)} weeks`));
    const inv = q * 3.35, owe = 264 * 3.2;
    assert.equal(row(PO, 'Invoice')[3], `${usd(inv, 2)} USD`); assert.equal(row(PO, 'What you owe')[3], `${usd(owe, 2)} USD`);
    assert.ok(t.includes(`${usd(inv - owe, 2)} USD too high`) && t.includes(`24 × 3.35 = ${usd(24 * 3.35, 2)}`) && t.includes(`264 × 0.15 = ${usd(264 * 0.15, 2)}`));
    assert.ok(Math.abs(24 * 3.35 + 264 * 0.15 - (inv - owe)) < 1e-9);
});

test('Barcodes: carton arithmetic and the barcode/RFID distinction', () => {
    const t = text(BAR);
    assert.ok(t.includes(`5 × 12 = ${5 * 12}`) && t.includes(`${60 - 5} too few`) && t.includes(`${60 - 50} too many`));
    assert.match(t, /What about RFID/);
    assert.match(t, /What a barcode can and cannot do/);
});

test('links and images resolve; each page links to related guides and is linked from elsewhere', () => {
    const hrefs = (s) => content(s).querySelectorAll('a[href^="/"]').map(a => a.getAttribute('href').slice(1).split(/[?#]/)[0]);
    const older = ['inventory-management-software-small-business', 'inventory-management-software-small-manufacturers', 'best-mrp-software-small-manufacturers', 'when-to-replace-excel-inventory-management', 'excel-supply-chain-management', 'barcode-scanner-excel-inventory', 'small-business-purchasing-process', 'warehouse-picking-devices', 'katana-mrp-review', 'inflow-inventory-review', 'fishbowl-inventory-review', 'cin7-review', 'netsuite-erp-review', 'inventory-management-classroom-activity', 'adaptive-inventory-policies'];
    for (const s of ALL) {
        const h = hrefs(s);
        h.forEach(p => assert.ok(existsSync(`${p}.html`), `${s}: /${p}`));
        assert.ok(!h.includes(s), `${s} links to itself`);
        assert.ok(h.filter(p => older.includes(p)).length >= 2, `${s} links to existing guides`);
        assert.ok(older.some(g => hrefs(g).includes(s)), `${s} is linked from an existing article`);
        const imgs = content(s).querySelectorAll('img');
        assert.ok(imgs.length >= 1, s);
        for (const i of imgs) assert.ok(existsSync(`public${i.getAttribute('src')}`) && i.getAttribute('alt').length > 40 && i.getAttribute('width') && i.getAttribute('height'), s);
    }
});

test('honesty: disclosure before products, no ratings, testing or affiliate claims', () => {
    for (const s of ALL) {
        const html = read(s), c = content(s).innerHTML, t = text(s), vendor = c.search(/href="https?:\/\/[^"]*(katanamrp|inflowinventory|fishbowl|cin7|netsuite)/);
        if (vendor > 0) { const note = c.indexOf('Disclosure:'); assert.ok(note > 0 && note < vendor && note < c.indexOf('<h2'), `${s}: disclosure comes first`); assert.match(t, /We have not tested/); }
        assert.doesNotMatch(html, /AggregateRating|"@type":\s*"Review"|reviewRating|FAQPage/, s);
        assert.doesNotMatch(t, /commission|referral|coupon|promo code|we tested|we tried|hands-on|our customers|we have seen|★/i, s);
        assert.ok(!c.includes('href="/contact'), `${s}: no enquiry route`);
        assert.match(html, /<body[^>]*data-no-ai-cta/);
        for (const a of content(s).querySelectorAll('a[href^="http"]')) {
            assert.equal(a.getAttribute('data-link-kind'), 'source');
            assert.doesNotMatch(a.getAttribute('href'), /[?&](ref|aff|utm|via|partner|irclick)/i);
        }
        assert.ok(parse(html).querySelector('meta[name="description"]').getAttribute('content').length <= 160, s);
    }
});
