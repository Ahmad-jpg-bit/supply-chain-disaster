// One-click checkout, offer analytics context and purchase_confirmed rules.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import './helpers.mjs';   // in-memory localStorage

const events = [];
globalThis.window = { gtag: (...a) => events.push(a), addEventListener() {}, location: { href: '' } };
const docEvents = [];
globalThis.document = { dispatchEvent: (e) => { docEvents.push(e.type); return true; } };
let posts = 0;
let seq = 0;
const okResponse = () => ({ ok: true, status: 200, body: { url: 'https://store.lemonsqueezy.com/checkout/buy/x', claimId: `claim-${++seq}`, offer: 'core' } });
let nextResponse = okResponse();
globalThis.fetch = async () => { posts++; await new Promise(r => setTimeout(r, 5)); return { ok: nextResponse.ok, status: nextResponse.status, json: async () => nextResponse.body }; };

const { beginCheckout, _test, checkoutErrorText } = await import('../src/logic/checkout-flow.js');
const { offerParams, eligibility, placementForSource } = await import('../src/logic/offer-context.js');
const { trackPurchaseOnce } = await import('../src/logic/purchase-events.js');
const { OFFERS, PLACEMENT } = await import('../src/data/packages.js');

let navigated;
beforeEach(() => {
    events.length = 0; docEvents.length = 0; posts = 0; navigated = null;
    localStorage.clear();
    _test.reset(); _test.setNavigate((u) => { navigated = u; });
    nextResponse = okResponse();
});

const sent = (name) => events.filter(e => e[1] === name).map(e => e[2]);

test('a buy click opens the allowlisted checkout once, records the handoff and the placement', async () => {
    const r = await beginCheckout({ placement: PLACEMENT.PRICING, params: { source: 'pricing_page' } });
    assert.deepEqual(r, { ok: true });
    assert.ok(navigated.startsWith('https://store.lemonsqueezy.com/checkout/buy/'));
    assert.deepEqual(docEvents, ['scd:before-checkout']);
    const [start] = sent('checkout_start');
    assert.equal(sent('checkout_start').length, 1);
    assert.equal(start.offer, 'core');
    assert.equal(start.offer_version, OFFERS.core.version);
    assert.equal(start.price, 7.99);
    assert.equal(start.currency, 'USD');
    assert.equal(start.placement, 'pricing');
    assert.equal(start.eligibility, 'eligible');
    assert.equal(JSON.stringify(start).includes('claim-'), false, 'no claim/order id in analytics');
    // attribution survives the trip to the provider and back
    const claim = JSON.parse(localStorage.getItem('scd_checkout_claim'));
    assert.equal(claim.placement, 'pricing');
    assert.equal(claim.offerVersion, OFFERS.core.version);
});

test('double clicks cannot start two checkouts (one request, one checkout_start)', async () => {
    const [a, b, c] = await Promise.all([1, 2, 3].map(() => beginCheckout({ placement: PLACEMENT.DEBRIEF })));
    assert.equal(posts, 1);
    assert.equal(sent('checkout_start').length, 1);
    assert.deepEqual([a.ok, b.error, c.error], [true, 'busy', 'busy']);
    assert.deepEqual(await beginCheckout({ placement: PLACEMENT.DEBRIEF }), { ok: false, error: 'busy' }, 'stays busy while the page is leaving');
    assert.equal(posts, 1);
});

test('a failed start sends nothing, never navigates, and can be retried', async () => {
    nextResponse = { ok: false, status: 403, body: { error: 'price_unverified' } };
    const r = await beginCheckout({ placement: PLACEMENT.PRICING });
    assert.deepEqual(r, { ok: false, error: 'price_unverified' });
    assert.equal(navigated, null);
    assert.equal(sent('checkout_start').length, 0);
    assert.equal(localStorage.getItem('scd_checkout_claim'), null, 'no claim without a checkout');
    assert.match(checkoutErrorText(r.error), /aren’t available right now/);
    nextResponse = okResponse();
    assert.deepEqual(await beginCheckout({ placement: PLACEMENT.PRICING }), { ok: true });
});

test('eligibility separates owners, pre-launch runs and internal browsers from new purchasers', () => {
    assert.equal(eligibility(), 'eligible');
    assert.equal(eligibility({ prelaunch: true }), 'prelaunch_run');
    localStorage.setItem('scd_runs_v3', JSON.stringify({ runs: { a: { legacyGrant: 'local-pre-packaging' } } }));
    assert.equal(eligibility(), 'prelaunch_run');
    localStorage.setItem('scd_access_v1', JSON.stringify({ token: 't', access: { packages: ['free_intro', 'core'] } }));
    assert.equal(eligibility(), 'owner');
    localStorage.setItem('scd_stats_optout', 'true');
    assert.equal(eligibility(), 'internal');
    assert.equal(offerParams('pricing').traffic_type, undefined);
});

test('placements: every legacy source maps to a named placement', () => {
    assert.equal(placementForSource('intro_complete'), 'chapter_1_debrief');
    assert.equal(placementForSource('pregame_preview'), 'locked_industry');
    assert.equal(placementForSource('locked_story'), 'locked_industry');
    assert.equal(placementForSource('industry_preview'), 'industry_preview');
    assert.equal(placementForSource('pregame_chapter_jump'), 'locked_mode');
    assert.equal(placementForSource('pregame_access'), 'play_access');
    assert.equal(placementForSource('pricing'), 'pricing');
});

test('purchase_confirmed: live verified orders only, once per order, attributed to the checkout placement', () => {
    const out = []; const send = (n, p) => out.push([n, p]);
    const store = globalThis.localStorage;
    const claim = { placement: 'pricing', offerVersion: OFFERS.core.version, eligibility: 'eligible' };
    const live = { orderId: '501', mode: 'live', paid: { cents: 799, currency: 'USD' } };
    assert.equal(trackPurchaseOnce({ ...live, mode: 'test' }, claim, store, send), false, 'test-mode order');
    assert.equal(trackPurchaseOnce({ mode: 'live' }, claim, store, send), false, 'no order id (return URL alone)');
    assert.equal(trackPurchaseOnce({ orderId: '501' }, claim, store, send), false, 'unknown mode');
    assert.equal(out.length, 0);
    assert.equal(trackPurchaseOnce(live, claim, store, send), true);
    assert.equal(trackPurchaseOnce(live, claim, store, send), false, 'refresh / second visit');
    assert.equal(out.length, 1);
    assert.deepEqual(out[0], ['purchase_confirmed', { offer: 'core', offer_version: OFFERS.core.version, placement: 'pricing', eligibility: 'eligible', value: 7.99, currency: 'USD' }]);
    assert.equal(JSON.stringify(out).includes('501'), false, 'the order id is never sent');
    assert.equal(trackPurchaseOnce({ orderId: '502', mode: 'live' }, null, store, send), true, 'a different order counts; unknown attribution is labelled');
    assert.equal(out[1][1].placement, 'unknown');
});
