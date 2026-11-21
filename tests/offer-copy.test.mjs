// The public offer and the checkout configuration must agree: every customer-
// facing statement of the Core Game Pass price equals the one offer config,
// and the refund wording matches the actual policy.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { OFFERS, CORE_PRICE_TEXT, formatPriceCents } from '../src/data/packages.js';

const root = new URL('../', import.meta.url);
const SKIP = new Set(['node_modules', 'dist', 'android', 'docs', 'social-content', 'blog-drafts', '.agents', 'port', '.git', 'releases', 'tests', 'skills', 'examples']);
function walk(dir, out = []) {
    for (const name of readdirSync(dir)) {
        if (SKIP.has(name) || name.startsWith('.')) continue;
        const p = new URL(name + (statSync(new URL(name, dir)).isDirectory() ? '/' : ''), dir);
        if (statSync(p).isDirectory()) walk(p, out);
        else if (/\.(html|txt|js|json)$/.test(name) && !/package-lock|sample-report/.test(name)) out.push(p);
    }
    return out;
}
const files = walk(root);

test('the offer config is $7.99 USD one-time and formats consistently', () => {
    assert.equal(OFFERS.core.priceCents, 799);
    assert.equal(CORE_PRICE_TEXT, '$7.99');
    assert.equal(formatPriceCents(799), '$7.99');
    assert.equal(OFFERS.core.billing, 'one_time');
});

test('every price stated next to the Core Game Pass equals the offer config', () => {
    const bad = [];
    for (const f of files) {
        const text = readFileSync(f, 'utf8');
        // a dollar amount within 90 characters of "Core Game Pass" / "Game Pass" / "one-time"
        for (const m of text.matchAll(/(?:Game Pass|one-time)[^$<]{0,90}\$\s?(\d+(?:\.\d\d)?)|\$\s?(\d+(?:\.\d\d)?)[^<$]{0,40}(?:one-time|Core Game Pass)/g)) {
            const amount = `$${m[1] ?? m[2]}`;
            const ctx = text.slice(Math.max(0, m.index - 80), m.index + m[0].length + 40);
            if (/Starter|Full Access|Capitalism|listed at|membership|Membership/i.test(ctx)) continue;   // legacy / third-party / unlaunched
            if (amount !== CORE_PRICE_TEXT) bad.push(`${f.pathname.split('/scratch/')[1] || f.pathname}: ${amount}`);
        }
    }
    assert.deepEqual(bad, []);
});

test('structured data and tier cards on the pages that sell the pass carry the config price', () => {
    for (const page of ['pricing.html', 'index.html']) {
        const text = readFileSync(new URL(page, root), 'utf8');
        const prices = [...text.matchAll(/"price":\s*"([\d.]+)"/g)].map(m => m[1]).filter(p => Number(p) > 0);   // "0" = the free intro
        assert.ok(prices.length > 0, `${page} has offer structured data`);
        for (const p of prices) assert.equal(p, (OFFERS.core.priceCents / 100).toFixed(2), page);
    }
    assert.match(readFileSync(new URL('pricing.html', root), 'utf8'), /pricing-price-amount">\$7\.99</);
    assert.match(readFileSync(new URL('index.html', root), 'utf8'), /hp-tier-amount[^>]*>\$7\.99</);
});

test('the refund heading matches the actual (technical-issue) policy and promises nothing broader', () => {
    for (const page of ['pricing.html', 'refund.html']) {
        const text = readFileSync(new URL(page, root), 'utf8');
        assert.match(text, /7-day technical-issue refund/, page);
        assert.doesNotMatch(text, /money-back guarantee|no questions asked/i, page);
    }
    const policy = readFileSync(new URL('refund.html', root), 'utf8');
    assert.match(policy, /Game fails to load/);     // the eligibility list itself is unchanged
    assert.match(policy, /Duplicate purchase/);
    assert.match(policy, /Unauthorised charge/);
    // one purchase window (7 days, decided in 96d6803); the only other deadline is the 48-hour response after a report
    assert.doesNotMatch(policy, /14[- ](calendar )?days?/i);
    assert.match(policy, /non-functional in your browser within 7 days of purchase/);
    assert.match(policy, /More than 7 calendar days have passed/);
    assert.doesNotMatch(policy, /within 48 hours of your purchase/);
});

test('pricing page keeps a no-JavaScript path and a restore route', () => {
    const text = readFileSync(new URL('pricing.html', root), 'utf8');
    assert.match(text, /href="\/play\?upgrade=1" class="pricing-buy-btn pricing-buy-btn--featured" data-buy-core/);
    assert.match(text, /href="\/play\?upgrade=1&amp;restore=1">Restore a purchase/);
});
