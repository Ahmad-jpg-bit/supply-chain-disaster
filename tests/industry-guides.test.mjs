// Wholesale, ecommerce and small-warehouse software guides (2026-12): worked arithmetic, disclosure, links and claims that must not creep in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { parse } from 'node-html-parser';

const [WH, EC, WMS] = ['inventory-management-software-wholesalers-distributors', 'inventory-management-software-ecommerce', 'warehouse-management-software-small-business'];
const ALL = [WH, EC, WMS], MW = 'multi-warehouse-inventory-management', BAR = 'barcode-inventory-management-implementation';
const read = (s) => readFileSync(`${s}.html`, 'utf8');
const content = (s) => parse(read(s)).querySelector('.article-content');
const text = (s) => content(s).text.replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const rows = (s) => content(s).querySelectorAll('tr').map(r => r.querySelectorAll('td').map(c => c.text.trim()));
const row = (s, k) => rows(s).filter(r => r[0] === k);
const last = (s, k) => row(s, k).map(r => r.at(-1) === undefined ? '' : r).find(r => r.some(c => /USD$/.test(c)));
const svg = (f) => readFileSync(`public/images/articles/${f}.svg`, 'utf8');
const usd = (n, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

test('wholesale: the 60-case order adds up in text and diagram', () => {
    const t = text(WH), g = svg('wholesale-order-decisions'), full = 60 * 21, now = 38 * 21, own = 24 * 0.9;
    assert.ok(t.includes(`${usd(full)} or ${usd(60 * own)} USD`) && t.includes(`only ${60 * own - full} USD`) && t.includes(`makes ${usd(own, 2)}`));
    assert.ok(t.includes(`4,100 + ${usd(full)} = ${usd(4100 + full)} USD, or ${4100 + full - 5000} over`) && t.includes(`worth ${now} USD`) && t.includes(`balance to ${usd(4100 + now)}`));
    assert.ok(t.includes(`22 × 3.00 = ${22 * 3} USD`));
    for (const n of [usd(full), usd(4100 + full), String(now), usd(4100 + now), String(22 * 21), '66 USD']) assert.ok(g.includes(n), n);
});

test('wholesale: first-year costs for five users, two sites and 400 orders', () => {
    const cost = (k) => last(WH, k)[2];
    assert.equal(cost('inFlow Core'), `${usd((299 + 39) * 12 + 499)} USD`);
    assert.equal(9 * 12, 108); assert.ok(text(WH).includes('Add 108 if'));
    assert.equal(cost('Zoho Inventory Premium'), `${usd(79 * 12)} USD`);
    assert.equal(cost('Unleashed Core'), `${usd((399 + 2 * 69 + 70 + 129) * 12 + 449)} USD`);
    assert.equal(cost('SOS Inventory Plus'), `${usd((144.95 + 60) * 12, 2)} USD`);
    assert.equal(cost('Cin7 Core Standard'), `From ${usd(349 * 12)} USD`);
    assert.ok(text(WH).includes(`${usd(1449.5, 2)} + 2 × 300 = ${usd(1449.5 + 600, 2)} USD`)); // SOS on yearly billing
    const hours = 400 * 5 / 60, gap = ((299 + 39) * 12 + 499 - 79 * 12) / 12;
    assert.equal(Math.round(hours), 33); assert.ok(400 * 12 < 6000);
    assert.ok(text(WH).includes(`save about ${Math.round(hours / 2)} hours`) && Math.round(gap / 10) * 10 === 300 && text(WH).includes(`worth about ${Math.round(gap / (hours / 2))} USD`));
});

test('ecommerce: buffer, bundles, returns and yearly costs', () => {
    const t = text(EC), g = svg('ecommerce-oversell-buffer');
    assert.ok(t.includes(`12 × 0.25 = ${12 * 0.25} units`) && g.includes('7 sold, 6 exist') && g.includes('6 sold, 6 exist') && 3 + 4 === 7 && 3 + Math.min(4, 3) === 6);
    assert.ok(t.includes(`23 ÷ 2 = ${Math.floor(23 / 2)} sets`) && t.includes(`${Math.min(Math.floor(23 / 2), 9, 40)} sets`) && t.includes(`from 23 to ${23 - 4 * 2}`));
    const cost = (k) => last(EC, k)[2];
    assert.ok(t.includes('900 orders a month')); // every plan below must cover this volume
    assert.equal(cost('Zoho Inventory Standard, plus one pack of 500 orders'), `${usd((29 + 7.5) * 12)} USD`); assert.ok(500 + 500 >= 900);
    assert.equal(cost('Veeqo Inventory'), `${usd(59 * 12)} USD`); assert.ok(t.includes('59 a month at 900 orders'));
    assert.equal(cost('Zoho Inventory Premium'), `${usd(79 * 12)} USD`);
    assert.equal(cost('SKULabs Starter'), `${usd(299 * 12)} USD`);
    assert.equal(cost('Finale Essentials'), `From ${usd(499 * 12)} USD`);
    assert.equal(cost('Cin7 Core Pro'), `${usd(599 * 12)} USD`);
    assert.ok(t.includes(`includes 6,000 orders a year, and this seller has ${usd(900 * 12)}`));
    assert.ok(t.includes(`about ${Math.round(599 * 12 / ((29 + 7.5) * 12))} times the lowest`));
    assert.ok(t.includes(`400 extra orders add ${400 * 0.2} USD`));
});

test('WMS: break-even hours, refill point and first-year costs', () => {
    const t = text(WMS), m = 499 + 2 * 90, h = Math.round(m / 20);
    assert.ok(t.includes(`costs ${m} USD a month`) && t.includes(`about ${h} hours a month, or ${(m / 20 / 21).toFixed(1)} hours`) && t.includes(`it is ${Math.round(m / 20 / 21 / 4 * 60)} minutes each`));
    assert.ok(t.includes(`6 × 4 = ${6 * 4}`) && t.includes(`refill at ${6 * 4 + 12}`));
    const cost = (k) => last(WMS, k)[2], extra = 2000 - 249, over = 250 * 0.2 + (extra - 250) * 0.19;
    assert.equal(extra, 1751); assert.equal(Math.round(over), 335);
    assert.equal(cost('Zoho Inventory Enterprise'), `${usd(249 * 12)} USD`);
    assert.equal(cost('SKUSavvy'), `${usd((179 + over) * 12, 2)} USD`);
    assert.equal(cost('Cin7 Core Pro'), `${usd(599 * 12)} USD`); assert.equal(2000 * 12, 24000);
    assert.equal(cost('SKULabs Basic'), `${usd(m * 12)} USD`);
    assert.equal(cost('Finale Growth'), `From ${usd(799 * 12)} USD`);
    assert.equal(row(WMS, 'ShipHero Core')[0].at(-1), 'Not calculated'); // bills by shipping label and trade order, and the example gives neither
    assert.doesNotMatch(t, /22,700/);
});

test('claims the sources do not support stay out', () => {
    assert.match(row(WH, 'Zoho Inventory')[0].at(-1), /^No\./); // its portal cannot take orders
    assert.match(row(WH, 'SOS Inventory')[0].at(-1), /^Not found\./); // viewing orders is documented, placing them is not
    // corrected after the claim check of 29 December 2026
    assert.doesNotMatch(text(EC), /means an upgrade|stops at 500|then High Volume|never builds part|an accounting link may use one|at any price|nine times/);
    assert.doesNotMatch(text(WH), /inFlow and Unleashed keep it/);
    assert.doesNotMatch(text(WMS), /no room for a good December/);
    assert.match(text(WH), /A limit in dollars depends on the balance in Xero/);
    assert.match(text(WH), /does not publish a price/);
    assert.match(text(EC), /We do not quote Shopify's prices/);
    assert.match(text(WMS), /could not confirm a figure that applies to every reader/); // Odoo
    for (const s of ALL) {
        assert.doesNotMatch(text(s), /cancellation rate|2\.5%|market share|\b9\d(\.\d+)?% (accura|pick)|out of (5|10)\b|\/10\b/i, s);
        assert.doesNotMatch(text(s), /(Odoo|Shopify|NetSuite|Acumatica|Linnworks)[^.]{0,40}(\d+ USD|\$\d)/, s);
    }
});

test('disclosure, desk-research statement, links, metadata and images', () => {
    for (const s of ALL) {
        const c = content(s), html = c.innerHTML, t = text(s), d = html.indexOf('Disclosure:');
        assert.ok(d > 0 && d < html.indexOf('<h2') && d < html.indexOf('data-link-kind'), `${s}: disclosure first`);
        assert.ok(/We have not tested/.test(t) && /This is desk research/.test(t) && /28 December 2026/.test(t), s);
        assert.doesNotMatch(t, /commission|referral|coupon|promo code|we tested|we tried|hands-on|\bour customers|we have seen|★/i, s);
        assert.doesNotMatch(t, /paid for it|sponsored it/, `${s}: needs the owner's confirmation`);
        assert.ok(!c.querySelector('a[href^="/contact"]') && /<body data-no-ai-cta>/.test(read(s)), s);
        for (const a of c.querySelectorAll('a[href^="http"]')) {
            assert.equal(a.getAttribute('data-link-kind'), 'source', a.outerHTML);
            assert.doesNotMatch(a.getAttribute('href'), /[?&](ref|aff|utm_\w+|via|tag)=/i);
        }
        const desc = parse(read(s)).querySelector('meta[name=description]').getAttribute('content');
        assert.ok(desc.length <= 160 && desc.length >= 110, `${s}: description ${desc.length}`);
        const img = c.querySelector('img');
        assert.ok(img.getAttribute('alt').length > 40 && img.getAttribute('width') && img.getAttribute('height') && existsSync(`public${img.getAttribute('src')}`), s);
        assert.doesNotMatch(read(s), /AggregateRating|"Review"|FAQPage/);
        const internal = new Set(c.querySelectorAll('a[href^="/"]').map(a => a.getAttribute('href')));
        for (const o of ALL) if (o !== s) assert.ok(internal.has(`/${o}`), `${s} links to ${o}`);
        assert.ok([MW, BAR, 'inventory-management-software-small-business', 'inventory-accuracy-stock-discrepancies'].filter(o => internal.has(`/${o}`)).length >= 2, s);
    }
    const general = read('inventory-management-software-small-business');
    assert.match(general, /Standard includes 6,000 sales orders a year/); assert.doesNotMatch(general, /Standard allows 6,000/);
    assert.ok(read(MW).includes(`href="/${WH}"`) && read(MW).includes(`href="/${EC}"`) && read(BAR).includes(`href="/${WMS}"`));
});

test('the two existing guides keep their publication date and gain one section each', () => {
    for (const s of [MW, BAR]) assert.match(read(s), /"datePublished": "2026-12-28"/);
    const heads = (s) => content(s).querySelectorAll('h3').map(h => h.text);
    assert.equal(heads(BAR).filter(h => h === 'What different systems do with a scan').length, 1);
    assert.equal(heads(MW).filter(h => h === 'What a second or third site does to the plan you need').length, 1);
});
