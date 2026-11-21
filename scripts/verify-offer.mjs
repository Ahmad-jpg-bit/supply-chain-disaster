// Verifies the LIVE hosted checkout against the offer config — no purchase, no
// API key: it reads the public checkout page's own data.
//
//   npm run verify:offer -- <checkout-url> [variantId]
//   (or set LEMONSQUEEZY_CORE_CHECKOUT_URL / LEMONSQUEEZY_CORE_VARIANT_ID)
//
// Exit 0 only if the checkout charges exactly OFFERS.core.priceCents in
// OFFERS.core.currency, as a one-time (non-subscription) payment, for the
// "Core Game Pass" product. Run it after changing the price in the dashboard
// and BEFORE setting LEMONSQUEEZY_CORE_VERIFIED_PRICE_CENTS in Vercel.

import { fileURLToPath } from 'node:url';
import { OFFERS } from '../src/data/packages.js';

const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

/** Pull the cart facts out of a Lemon Squeezy checkout page. */
export function parseCheckout(html) {
    const m = html.match(/data-page="([^"]*)"/);
    if (!m) throw new Error('not a Lemon Squeezy checkout page (no embedded page data)');
    const page = JSON.parse(decode(m[1]));
    const cart = page?.props?.cart;
    const item = cart?.items?.[0];
    if (!cart || !item) throw new Error('checkout page has no cart item');
    const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
    return {
        title: decode(title).replace(/\s+/g, ' ').trim(),
        currency: cart.currency,
        subtotalCents: cart.subtotal,
        totalCents: cart.total,
        taxCents: cart.tax,
        taxInclusive: cart.tax_inclusive,
        discountCents: cart.discount_total,
        variantId: String(item.variant_id),
        productId: String(item.variant?.product_id),
        isSubscription: Boolean(item.variant?.is_subscription),
        category: item.variant?.priceModel?.category,
        payWhatYouWant: Boolean(item.variant?.pay_what_you_want),
    };
}

/** @returns {string[]} problems (empty = the checkout matches the offer) */
export function compareToOffer(c, offer = OFFERS.core, variantId = '') {
    const problems = [];
    if (c.currency !== offer.currency) problems.push(`currency is ${c.currency}, offer says ${offer.currency}`);
    if (c.subtotalCents !== offer.priceCents) problems.push(`base price is ${c.subtotalCents} cents, offer says ${offer.priceCents}`);
    if (c.discountCents) problems.push(`a discount of ${c.discountCents} cents is applied (no coupons or crossed-out prices)`);
    if (c.isSubscription || c.category !== 'one_time') problems.push(`billing is "${c.category}"${c.isSubscription ? ' (subscription)' : ''}, offer says one-time`);
    if (c.payWhatYouWant) problems.push('pay-what-you-want is enabled');
    if (!c.title.includes(offer.name)) problems.push(`product title "${c.title}" does not contain "${offer.name}"`);
    if (variantId && c.variantId !== String(variantId)) problems.push(`variant is ${c.variantId}, expected ${variantId}`);
    return problems;
}

/**
 * The buy link redirects (HTTP and an HTML meta-refresh) to a cart page. Follow the hops by hand and stop at the
 * first page that carries the cart: the last hop (/checkout) needs the session cookie and would hide it.
 */
async function fetchCart(startUrl) {
    let url = startUrl;
    const jar = new Map();   // the provider ties the cart to a session cookie set by the first hop
    for (let hop = 0; hop < 6; hop++) {
        const cookie = [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
        const res = await fetch(url, { redirect: 'manual', headers: { accept: 'text/html,application/xhtml+xml', 'user-agent': 'Mozilla/5.0 (compatible; offer-verify)', ...(cookie ? { cookie } : {}) } });
        for (const c of res.headers.getSetCookie?.() || []) { const [pair] = c.split(';'); const i = pair.indexOf('='); if (i > 0) jar.set(pair.slice(0, i), pair.slice(i + 1)); }
        const html = res.status < 300 || res.status >= 400 ? await res.text() : '';
        if (html.includes('data-page=') && html.includes('&quot;cart&quot;')) return html;
        const next = res.headers.get('location') || (html.match(/http-equiv="refresh"[^>]*url='([^']+)'/) || [])[1];
        if (!next) break;
        url = new URL(decode(next), url).toString();
    }
    throw new Error('could not reach a checkout page that shows the cart');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const url = process.argv[2] || process.env.LEMONSQUEEZY_CORE_CHECKOUT_URL;
    const variant = process.argv[3] || process.env.LEMONSQUEEZY_CORE_VARIANT_ID || '';
    if (!url || !/^https:\/\/[a-z0-9-]+\.lemonsqueezy\.com\/checkout\/buy\//.test(url)) {
        console.error('usage: npm run verify:offer -- https://<store>.lemonsqueezy.com/checkout/buy/<uuid> [variantId]');
        process.exit(2);
    }
    const html = await fetchCart(url);
    const c = parseCheckout(html);
    const problems = compareToOffer(c, OFFERS.core, variant);
    const usd = (x) => `${(x / 100).toFixed(2)} ${c.currency}`;
    console.log(`Checkout   : ${c.title}`);
    console.log(`Charges    : ${usd(c.subtotalCents)} base, tax ${usd(c.taxCents)}, total ${usd(c.totalCents)} (${c.category})`);
    console.log(`Offer config: ${(OFFERS.core.priceCents / 100).toFixed(2)} ${OFFERS.core.currency} one-time, ${OFFERS.core.version}`);
    console.log(`Provider ids: product ${c.productId}, variant ${c.variantId}`);
    if (problems.length) { console.error('\nMISMATCH — do not enable this price:\n - ' + problems.join('\n - ')); process.exit(1); }
    console.log('\nOK — the live checkout matches the offer. Safe to set LEMONSQUEEZY_CORE_VERIFIED_PRICE_CENTS=' + OFFERS.core.priceCents);
}
