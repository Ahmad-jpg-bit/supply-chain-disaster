// Software review cluster (2026-12): worked arithmetic, disclosure order, links and claims that must not creep in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { parse } from 'node-html-parser';

const [KATANA, INFLOW, FISHBOWL, CIN7, NETSUITE] = ['katana-mrp-review', 'inflow-inventory-review', 'fishbowl-inventory-review', 'cin7-review', 'netsuite-erp-review'];
const REVIEWS = [KATANA, INFLOW, FISHBOWL, CIN7, NETSUITE];
const read = (s) => readFileSync(`${s}.html`, 'utf8');
const content = (s) => parse(read(s)).querySelector('.article-content');
const text = (s) => content(s).text.replace(/\s+/g, ' ');
const rows = (s) => content(s).querySelectorAll('tr').map(r => r.querySelectorAll('td').map(c => c.text.trim()));
const usd = (n) => n.toLocaleString('en-US');

test('Katana: SKU count, oak allocation and capacity example', () => {
    const t = text(KATANA), n = rows(KATANA);
    const parts = n.slice(n.findIndex(r => /^Finished candles/.test(r[0]))).slice(0, 5).map(r => Number(r[1]));
    assert.equal(parts.reduce((a, b) => a + b, 0), 30);
    assert.equal(n.find(r => r[0] === 'Total')[1], '30');
    assert.ok(t.includes(`which makes ${30 + 2 + 1}`));
    assert.ok(t.includes(`leave the workshop ${30 + 25 - 40} kg short`));
    const svg = readFileSync('public/images/articles/katana-priority.svg', 'utf8');
    assert.equal(svg.match(new RegExp(`>${30 + 25 - 40} kg short<`, 'g')).length, 2);
    assert.ok(2 * 30 / 5 === 12 && 30 / 12 === 2.5 && 30 / (30 / 5) === 5 && /60 hours a week or 12 a day/.test(t) && /two and a half days/.test(t) && /five days at 6 hours a day/.test(t));
});

test('inFlow: published prices, first-year budgets and the gift box build', () => {
    const t = text(INFLOW);
    for (const n of [99 * 12, 299 * 12 + 39 * 12 + 499, 399 * 12 + 499]) assert.ok(t.includes(`${usd(n)} USD`), `${n}`);
    const nine = 299 + 4 * 29;
    assert.ok(t.includes(`299 + 4 × 29 = ${nine}`) && t.includes(`only ${499 - nine} USD`) && 2 * 39 < 499 - nine);
    assert.ok(t.includes(`need ${40 * 2} bags`) && t.includes(`remaining ${40 * 2 - 30} bags`) && t.includes(`${(40 * 2 - 30) * 0.25} kg`));
});

test('Fishbowl: yearly prices, Auto Create quantities and the notice date', () => {
    const r = rows(FISHBOWL), t = text(FISHBOWL);
    for (const [plan, m] of [['Inventory Essentials', 229], ['Inventory Growth', 429], ['Inventory Scale', 729], ['Advanced Warehouse', 595], ['Advanced Manufacturing', 675]]) {
        const x = r.find(c => c[0] === plan);
        assert.ok(x[1].endsWith(String(m)) && x[2].endsWith(usd(m * 12)), plan);
    }
    const need = 20 * 2, stock = 15;
    assert.ok(t.includes(`needs ${need} leg frames`));
    assert.equal(r.find(c => c[0] === 'Short Quantity')[1], String(need - stock));
    assert.equal(r.find(c => c[0] === 'Order Quantity')[1], String(need));
    const last = new Date(Date.UTC(2027, 11, 31) - 60 * 864e5);
    assert.deepEqual([last.getUTCDate(), last.getUTCMonth()], [1, 10]);
    assert.match(t, /by 1 November/);
});

test('Cin7: yearly prices, order allowance and onboarding hours', () => {
    const t = text(CIN7), r = rows(CIN7);
    assert.deepEqual(r.find(c => c[0] === 'Twelve months').slice(1), [349, 599, 1199].map(m => usd(m * 12)));
    const year = 8 * 420 + 4 * 900;
    assert.equal(r.find(c => c[0] === 'Full year')[1], usd(year));
    assert.ok(t.includes(`${500 - 420} orders below 500`) && t.includes(`${year - 6000} orders over`) && 6000 / 12 === 500);
    assert.ok(t.includes(`8 weeks at 4 hours is ${8 * 4} hours`) && t.includes(`10 weeks at 6 hours is ${10 * 6}`));
});

test('NetSuite: no invented price', () => {
    const t = text(NETSUITE);
    assert.match(t, /does not publish prices/);
    assert.doesNotMatch(t, /[$€£]\s?\d|\d\s?(USD|dollars)/);
});

test('internal links and images resolve; reviews link to guides and guides link to reviews', () => {
    const GUIDES = ['inventory-management-software-small-business', 'inventory-management-software-small-manufacturers', 'best-mrp-software-small-manufacturers', 'when-to-replace-excel-inventory-management'];
    const hrefs = (s) => content(s).querySelectorAll('a[href^="/"]').map(a => a.getAttribute('href').slice(1).split(/[?#]/)[0]);
    for (const s of REVIEWS) {
        const h = hrefs(s);
        h.forEach(p => assert.ok(existsSync(`${p}.html`), `${s}: /${p}`));
        assert.ok(h.some(p => GUIDES.includes(p)), `${s} links to a guide`);
        assert.ok(!h.includes(s), `${s} links to itself`);
        assert.ok(GUIDES.filter(g => hrefs(g).includes(s)).length >= 2, `${s} has inbound guide links`);
        for (const i of content(s).querySelectorAll('img')) {
            assert.ok(existsSync(`public${i.getAttribute('src')}`), i.getAttribute('src'));
            assert.ok(i.getAttribute('alt').length > 40 && i.getAttribute('width') && i.getAttribute('height'));
        }
    }
});

test('commercial honesty: disclosure first, no ratings, no hands-on or affiliate claims', () => {
    for (const s of REVIEWS) {
        const html = read(s), c = content(s).innerHTML, t = text(s), note = c.indexOf('Disclosure:');
        assert.ok(note > 0 && note < c.indexOf('<h2') && note < c.search(/href="https?:/), `${s}: disclosure comes first`);
        assert.match(t, /We have not tested/);
        assert.doesNotMatch(html, /AggregateRating|"@type":\s*"Review"|reviewRating|FAQPage/, s);
        assert.doesNotMatch(t, /commission|referral|coupon|promo code|we tested|we tried|hands-on|our customers|★/i, s);
        assert.ok(!c.includes('href="/contact'), `${s}: no enquiry route`);
        assert.match(html, /<body[^>]*data-no-ai-cta/);
        for (const a of content(s).querySelectorAll('a[href^="http"]')) {
            assert.equal(a.getAttribute('data-link-kind'), 'source');
            assert.doesNotMatch(a.getAttribute('href'), /[?&](ref|aff|utm|via|partner|irclick)/i);
        }
        assert.ok(parse(html).querySelector('meta[name="description"]').getAttribute('content').length <= 160);
    }
});
