// Inventory software + courses cluster (2026-12): worked arithmetic, link targets and claims that must not creep in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { parse } from 'node-html-parser';

const SOFTWARE = ['inventory-management-software-small-business', 'inventory-management-software-small-manufacturers', 'best-mrp-software-small-manufacturers', 'when-to-replace-excel-inventory-management'];
const PAGES = [...SOFTWARE, 'best-supply-chain-courses-certifications'];
const read = (s) => readFileSync(`${s}.html`, 'utf8');
const content = (s) => parse(read(s)).querySelector('.article-content');
const rows = (s) => content(s).querySelectorAll('tr').map(r => r.querySelectorAll('td').map(c => c.text.trim()));
const row = (s, first, n = 0) => rows(s).filter(r => r[0] === first)[n];
const usd = (n) => n.toLocaleString('en-US');

test('MRP lamp example: netting, explosion, order quantities and dates', () => {
    const s = 'best-mrp-software-small-manufacturers';
    const lamps = 200 - 30;
    const net = (gross, stock, onOrder, safety) => Math.max(0, gross - stock - onOrder + safety);
    const bases = net(lamps, 20, 0, 0);
    assert.deepEqual([lamps, bases], [170, 150]);
    const packs = (need, size) => Math.ceil(need / size) * size;
    assert.equal(row(s, 'Shade')[5], String(net(lamps, 60, 50, 20)));
    assert.equal(row(s, 'Cable set')[5], String(net(lamps, 200, 0, 25)));
    assert.equal(row(s, 'Box')[5], String(net(lamps, 40, 0, 0)));
    assert.ok(row(s, 'Box')[6].startsWith(String(packs(130, 50))));
    assert.equal(row(s, 'Wood block')[4], String(net(bases, 90, 0, 10)));
    assert.equal(row(s, 'Screws')[4], String(net(bases * 4, 350, 0, 100)));
    assert.ok(row(s, 'Screws')[5].startsWith(String(packs(350, 200))));
    assert.equal(row(s, 'Lacquer')[4], `${net(bases * 0.05, 5, 0, 1)} L`);
    assert.ok(row(s, 'Lacquer')[5].startsWith(`${packs(3.5, 2.5)} L`));
    // latest order week = week needed - lead time
    for (const [item, needed, lead] of [['Shades', 7, 4], ['Wood blocks', 6, 3], ['Lacquer', 6, 2], ['Screws', 6, 1], ['Boxes', 7, 1]]) {
        const r = rows(s).find(x => x[0] === item && /^Week/.test(x[1]));
        assert.deepEqual(r.slice(1), [`Week ${needed}`, `${lead} week${lead > 1 ? 's' : ''}`, `Week ${needed - lead}`]);
    }
    // time-phased grid for shades: balance = previous balance + receipts - requirement
    const grid = (label) => rows(s).find(r => r[0] === label).slice(1).map(Number);
    const [gross, receipt, arrives, balance, place] = ['Gross requirement', 'Scheduled receipt', 'New order arrives', 'Balance at end of week', 'Order to place'].map(grid);
    let b = 60;
    balance.forEach((x, i) => { b += receipt[i] + arrives[i] - gross[i]; assert.equal(x, b, `week ${i + 3}`); });
    assert.equal(place.indexOf(100) + 4, arrives.indexOf(100), 'order placed four weeks before it arrives');
    assert.match(content(s).text, /110 − 170 = −60/);
    assert.match(content(s).text, /170 − 60 − 50 \+ 20 = 80/);
    assert.match(content(s).text, /deliver 140 of 200 on time/);
    assert.equal(60 + 50 + 30, 140);
    // supplier slips: 110 lamps first, so fewer bases and blocks for now; the rest finish two weeks late
    assert.match(content(s).text, /110 − 20 = 90 bases/);
    assert.match(content(s).text, new RegExp(`Wood falls from 70 blocks to ${net(110 - 20, 90, 0, 10)},`));
    assert.match(content(s).text, /ready at the start of week 10, two weeks late/);
    assert.match(content(s).text, /buying 120 instead of 70/);
    assert.equal(net(200, 90, 0, 10), 120);
});

test('published-price arithmetic', () => {
    const sb = content(SOFTWARE[0]).text, mf = content(SOFTWARE[1]).text, ex = content(SOFTWARE[3]).text;
    const core = 299 * 12 + 499;
    for (const n of [299 * 12, core, 349 * 12, 429 * 12, core + 39 * 12]) assert.ok(sb.includes(usd(n)), `${n}`);
    for (const n of [399 * 12, 399 * 12 + 499, 629 * 12, 629 * 12 + 499, 599 * 12, 675 * 12]) assert.ok(mf.includes(usd(n)), `${n}`);
    assert.ok(sb.includes(usd((99 + 3 * 29 + 39) * 12)) && sb.includes(usd((99 + 3 * 29 + 39) * 12 + 499)));
    // break-even: subscription + onboarding + 40 staff hours at 25 USD
    const y1 = core + 40 * 25, y2 = 299 * 12, lite = 99 * 12 + 40 * 25;
    for (const n of [y1, y2, lite]) assert.ok(ex.includes(usd(n)), `${n}`);
    assert.ok(ex.includes(`${Math.round(y1 / 12)} ÷ 25 = ${Math.round(y1 / 12 / 25)} hours a month`) && ex.includes(`${y2 / 12} ÷ 25 = ${Math.round(y2 / 12 / 25)} hours a month`));
    assert.ok(ex.includes(`${(lite / 12 / 25).toFixed(1)} hours a month`) && ex.includes(`to ${Math.round((y1 / 12 - 100) / 25)}. Include`) && ex.includes(`about ${Math.round((y1 + 1000) / 12 / 25)} hours a month`));
    assert.ok(60 * 15 === 900 && 900 / 60 * 22 / 60 === 5.5 && ex.includes('5.5 hours a month'));
    assert.ok(1048576 / (300 * 365) > 9 && /more than nine years/.test(ex));
    assert.ok(mf.includes((50 / 0.95).toFixed(1)) && mf.includes(usd(600 + 20 * 22)) && mf.includes((1040 / 35).toFixed(2)));
});

test('small-business and manufacturer worked examples', () => {
    const sb = content(SOFTWARE[0]).text, mf = content(SOFTWARE[1]).text;
    assert.ok(sb.includes(`6 × 10 + 25 = ${6 * 10 + 25} units`) && sb.includes(`70 + 40 = ${70 + 40}`));
    assert.equal(50 * 0.4, 20);
    assert.equal(20 - (30 - 18), 8); // needed less free clay
    assert.ok(/only 12 kg is free/.test(mf) && /8 kg short/.test(mf) && 47 - 30 === 17 && /17 on your shelf/.test(mf));
});

test('course hours: weeks at 5 and 2 hours for a 63-hour series', () => {
    const t = content(PAGES[4]).text;
    assert.equal(10 + 11 + 14 + 12 + 16, 63); // hours of the five courses, as listed on the Rutgers programme page
    assert.ok(t.includes(`about ${Math.round(63 / 5)} weeks`) && t.includes(`takes about ${Math.round(63 / 2)}`));
});

test('every internal link and image resolves to a source file', () => {
    for (const s of PAGES) {
        for (const a of content(s).querySelectorAll('a[href^="/"]')) {
            const path = a.getAttribute('href').slice(1).split(/[?#]/)[0];
            assert.ok(existsSync(`${path}.html`), `${s}: /${path}`);
        }
        for (const i of content(s).querySelectorAll('img')) {
            assert.ok(existsSync(`public${i.getAttribute('src')}`), i.getAttribute('src'));
            assert.ok(i.getAttribute('alt').length > 40, 'diagram has a real description');
        }
    }
});

test('commercial honesty: ordinary source links, a visible disclosure, no ratings, no referral amounts', () => {
    for (const s of PAGES) {
        const html = read(s), c = content(s);
        for (const a of c.querySelectorAll('a[href^="http"]')) assert.equal(a.getAttribute('data-link-kind'), 'source', a.getAttribute('href'));
        const text = c.text, at = text.indexOf('Disclosure:');
        assert.ok(at > 0, s);
        const before = text.slice(0, at);
        assert.doesNotMatch(before, /inFlow|Cin7|Katana|Fishbowl|NetSuite|Coursera|USD|\$/, `${s}: nothing commercial before the disclosure`);
        assert.ok(html.indexOf('Disclosure:') < html.indexOf('<a href="http', html.indexOf('article-content')), s);
        assert.doesNotMatch(html, /href="\/contact/, `${s}: no enquiry form until the workflow is approved`);
        assert.match(text, /contains no affiliate links/, s);
        assert.match(text, /Our recommendation/, s);
        assert.match(c.text, /have not (tested|taken)/, s);
        assert.doesNotMatch(html, /AggregateRating|"Review"|FAQPage|\bcommission\b|referral (fee|bonus|reward)/i, s);
        assert.match(html, /<body data-no-ai-cta>/, s);
        const d = parse(html).querySelector('meta[name="description"]').getAttribute('content');
        assert.ok(d.length <= 160, `${s}: description is ${d.length} characters`);
    }
});

test('existing articles lead into the cluster', () => {
    const inbound = { 'excel-supply-chain-management': [SOFTWARE[0], SOFTWARE[2], SOFTWARE[3]], 'barcode-scanner-excel-inventory': [SOFTWARE[0], SOFTWARE[3]], 'small-business-purchasing-process': [SOFTWARE[0], SOFTWARE[2]],
        'warehouse-picking-devices': [SOFTWARE[0]], 'supply-chain-books': [PAGES[4]], 'supply-chain-audiobooks': [PAGES[4]] };
    for (const [from, tos] of Object.entries(inbound)) for (const to of tos) assert.ok(content(from).querySelector(`a[href="/${to}"]`), `${from} -> ${to}`);
});

test('updated articles disclose the Udemy affiliate promotion directly before it', () => {
    for (const s of ['excel-supply-chain-management', 'barcode-scanner-excel-inventory', 'small-business-purchasing-process', 'warehouse-picking-devices', 'supply-chain-books', 'supply-chain-audiobooks']) {
        const html = read(s), slot = content(s).querySelector('#ai-cta-slot');
        assert.equal(html.split('id="ai-cta-slot"').length, 2, `${s}: one slot`);
        const note = slot.previousElementSibling;
        assert.equal(note.getAttribute('class'), 'skip-note', s);
        assert.match(note.text, /^Disclosure: .*Udemy.*affiliate link.*commission/, s);
        assert.doesNotMatch(html.slice(0, html.indexOf('Disclosure:</strong> The Udemy')), /udemy/i, `${s}: no Udemy mention before the disclosure`);
    }
});
