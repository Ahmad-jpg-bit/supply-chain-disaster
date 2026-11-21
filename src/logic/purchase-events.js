/**
 * purchase_confirmed — the one analytics event that means money changed hands.
 */

import { OFFERS } from '../data/packages.js';
import { track } from '../shared/track.js';

const SENT_KEY = 'scd_purchase_events_sent';

/**
 * Fire purchase_confirmed once per provider order ID (survives reloads). It is sent only when the server
 * has confirmed a signed provider order for THIS browser's checkout AND that order is a live-mode one:
 * the return URL alone, a refresh, a restore, a test-mode order or a launched-but-unpaid checkout never
 * reach this function with a live order. The ID is used locally for de-duplication — never sent.
 * `placement` / `eligibility` / `offerVersion` come from the claim stored when the checkout started.
 * @returns {boolean} whether an event was sent
 */
export function trackPurchaseOnce(result, claim, store = globalThis.localStorage, send = track) {
  const orderId = result?.orderId;
  if (!orderId || result.mode !== 'live') return false;
  let sent = [];
  try { sent = JSON.parse(store.getItem(SENT_KEY) || '[]'); } catch { /* ignore */ }
  if (sent.includes(orderId)) return false;
  send('purchase_confirmed', {
    offer: 'core',
    offer_version: claim?.offerVersion || OFFERS.core.version,
    placement: claim?.placement || 'unknown',
    eligibility: claim?.eligibility || 'unknown',
    ...(result.paid ? { value: result.paid.cents / 100, currency: result.paid.currency } : {}),
  });
  try { store.setItem(SENT_KEY, JSON.stringify([...sent, orderId].slice(-20))); } catch { /* ignore */ }
  return true;
}

