/**
 * What an offer looks like in analytics: one set of parameters for every
 * surface (pricing, debrief, locked industry, preview, modal), built from the
 * offer config — never typed by hand — so a price change can't leave events
 * describing the old offer.
 *
 * Only stable, non-personal values: no email, order or claim IDs.
 */

import { OFFERS, PLACEMENT } from '../data/packages.js';
import { Entitlements } from './entitlements.js';
import { isInternalTraffic } from '../shared/track.js';

/** Which surface opened the offer, from the legacy `source` strings the game already passes around. */
export function placementForSource(source = '') {
    if (Object.values(PLACEMENT).includes(source)) return source;
    if (source === 'intro_complete') return PLACEMENT.DEBRIEF;
    if (source === 'pregame_access') return PLACEMENT.PLAY_ACCESS;
    if (source === 'pregame_resume') return PLACEMENT.RESUME;
    if (source === 'pregame_preview' || source === 'pregame_play_again' || source.startsWith('locked_story')) return PLACEMENT.LOCKED_INDUSTRY;
    if (source.startsWith('locked_') || source.startsWith('pregame_')) return PLACEMENT.LOCKED_MODE;
    if (source === 'hud') return PLACEMENT.HUD;
    if (source === 'certificate') return PLACEMENT.CERTIFICATE;
    if (source === 'upgrade_param' || source === 'game') return PLACEMENT.NAV;
    return source || PLACEMENT.NAV;
}

/** Any run saved before the packaging change (grandfathered), read straight from the run index. */
export function hasPrelaunchRun() {
    try {
        const idx = JSON.parse(localStorage.getItem('scd_runs_v3') || 'null');
        return Object.values(idx?.runs || {}).some(m => m?.legacyGrant);
    } catch { return false; }
}

/**
 * Who is seeing the offer, for filtering the new-purchaser funnel:
 *   internal      owner/test browser (stats opt-out or automated)
 *   owner         already holds paid access (incl. restored purchasers, promo, legacy)
 *   prelaunch_run campaign started before packaging — may finish free (existing promise)
 *   eligible      everyone else: a new potential purchaser
 */
export function eligibility({ prelaunch } = {}) {
    if (isInternalTraffic()) return 'internal';
    if (Entitlements.hasPaid()) return 'owner';
    if (prelaunch ?? hasPrelaunchRun()) return 'prelaunch_run';
    return 'eligible';
}

/** Parameters shared by core_offer_view, checkout_start and purchase_confirmed. */
export function offerParams(placement, extra = {}) {
    const { prelaunch, ...rest } = extra;
    return {
        offer: 'core',
        offer_version: OFFERS.core.version,
        price: OFFERS.core.priceCents / 100,
        currency: OFFERS.core.currency,
        placement,
        eligibility: eligibility({ prelaunch }),
        ...rest,
    };
}
