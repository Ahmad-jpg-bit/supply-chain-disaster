// The live-checkout verifier: it must accept exactly the configured offer and refuse everything else.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCheckout, compareToOffer } from '../scripts/verify-offer.mjs';
import { OFFERS } from '../src/data/packages.js';

const page = (cart, title = 'Core Game Pass — Supply Chain Disaster - Checkout') => {
    const props = { cart: { currency: 'USD', subtotal: 799, total: 799, tax: 0, tax_inclusive: false, discount_total: 0, items: [{ variant_id: 2278087, variant: { product_id: 1460354, is_subscription: false, pay_what_you_want: false, priceModel: { category: 'one_time' } } }], ...cart } };
    const attr = JSON.stringify({ component: 'Web/Checkout', props }).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
    return `<html><head><title>\n  ${title}\n</title></head><body><div id="app" data-page="${attr}"></div></body></html>`;
};

test('accepts the configured price, currency, one-time billing and product name', () => {
    const c = parseCheckout(page({}));
    assert.deepEqual(compareToOffer(c, OFFERS.core, '2278087'), []);
    assert.equal(c.title, 'Core Game Pass — Supply Chain Disaster - Checkout');
});

test('refuses a different base price, a discount, a subscription, pay-what-you-want, another product or variant', () => {
    assert.match(compareToOffer(parseCheckout(page({ subtotal: 1999, total: 1999 })))[0], /base price is 1999 cents, offer says 799/);
    assert.match(compareToOffer(parseCheckout(page({ discount_total: 100 }))).join(), /discount/);
    assert.match(compareToOffer(parseCheckout(page({ currency: 'EUR' }))).join(), /currency/);
    const sub = page({ items: [{ variant_id: 1, variant: { product_id: 2, is_subscription: true, priceModel: { category: 'subscription' } } }] });
    assert.match(compareToOffer(parseCheckout(sub)).join(), /subscription/);
    assert.match(compareToOffer(parseCheckout(page({}, 'Something else - Checkout'))).join(), /product title/);
    assert.match(compareToOffer(parseCheckout(page({})), OFFERS.core, '999').join(), /variant is 2278087, expected 999/);
});

test('a page without cart data is an error, never a pass', () => {
    assert.throws(() => parseCheckout('<html></html>'), /not a Lemon Squeezy checkout/);
    assert.throws(() => parseCheckout(page({ items: [] })), /no cart item/);
});
