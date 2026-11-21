/**
 * One purchase action for every explicit "Buy" button (pricing page, Chapter 1
 * debrief, the offer dialog): ask the server for the allowlisted checkout,
 * record the handoff, leave for Lemon Squeezy.
 *
 * `checkout_start` is sent exactly once per checkout and means: the server
 * created a checkout claim and returned the hosted-checkout URL, and this
 * browser is being sent there. It does NOT prove the checkout page rendered,
 * that anything was entered, or that payment happened — only
 * `purchase_confirmed` (verified provider order) does.
 *
 * Double clicks / double taps / Enter-repeat cannot start two checkouts: a
 * second call while one is in flight is ignored, and stays ignored while the
 * page is navigating away (it is released if the page is restored from the
 * back/forward cache after the player cancels at the provider).
 */

import { Entitlements } from './entitlements.js';
import { offerParams } from './offer-context.js';
import { track } from '../shared/track.js';

let inFlight = false;
const nav = { go: (url) => { window.location.href = url; } };   // replaceable in tests

if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('pageshow', (e) => { if (e.persisted) inFlight = false; });
}

/** @internal tests only */
export const _test = { reset() { inFlight = false; }, setNavigate(fn) { nav.go = fn; } };

/**
 * @param {Object} o
 * @param {string} o.placement   where the buy button was (PLACEMENT.*)
 * @param {Object} [o.params]    extra non-personal analytics params (industry_id, chapter, …)
 * @param {boolean} [o.prelaunch] the current run is grandfathered
 * @param {string} [o.returnPath] where /success sends the player afterwards
 * @param {Function} [o.onBefore] called after the handoff is recorded, just before leaving
 * @param {Function} [o.onReturn] called if the player comes back (Back button / cancelled checkout) and the browser
 *   restores this very page from its back/forward cache — the button must stop saying "Opening checkout…"
 * @returns {Promise<{ ok: true } | { ok: false, error: string }>} — `busy` when a checkout is already starting
 */
export async function beginCheckout({ placement, params = {}, prelaunch, returnPath = '/play', onBefore, onReturn } = {}) {
    if (inFlight) return { ok: false, error: 'busy' };
    inFlight = true;
    let leaving = false;
    try {
        const ctx = offerParams(placement, { prelaunch, ...params });
        const result = await Entitlements.startCheckout('core', returnPath, {
            placement, offerVersion: ctx.offer_version, eligibility: ctx.eligibility,
        });
        if (!result.url) return { ok: false, error: result.error || 'unavailable' };
        track('checkout_start', ctx, `checkout:${result.claimId}`);
        onBefore?.();
        document.dispatchEvent(new Event('scd:before-checkout'));   // the game saves its run first
        leaving = true;
        if (onReturn && typeof window !== 'undefined' && window.addEventListener) {
            window.addEventListener('pageshow', (e) => { if (e.persisted) onReturn(); }, { once: true });
        }
        nav.go(result.url);
        return { ok: true };
    } catch {
        return { ok: false, error: 'network' };
    } finally {
        if (!leaving) inFlight = false;
    }
}

/** Customer-facing wording for a failed start (never claims a purchase, never leaks provider detail). */
export function checkoutErrorText(error) {
    return error === 'not_configured' || error === 'unavailable' || error === 'price_unverified'
        ? 'Purchases aren’t available right now. Your free intro and saved progress are unaffected — please check back soon.'
        : 'Couldn’t open checkout. Check your connection and try again.';
}
