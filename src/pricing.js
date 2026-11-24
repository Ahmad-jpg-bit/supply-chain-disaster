import './shared/base.css';
import './shared/nav.css';
import './shared/pages.css';
import './shared/theme.css';
import { createNav } from './shared/nav.js';
import { createFooter } from './shared/footer.js';
import { initAmbientParticles } from './shared/particles-lite.js';
import { PLACEMENT, CORE_PRICE_TEXT } from './data/packages.js';
import { Entitlements } from './logic/entitlements.js';
import { beginCheckout, checkoutErrorText } from './logic/checkout-flow.js';
import { offerParams } from './logic/offer-context.js';
import { track } from './shared/track.js';

function initSampleReport() {
  const btn = document.querySelector('[data-sample-report]');
  // Loaded only on request: the page stays light, the report excerpt brings its own styles
  btn?.addEventListener('click', () => import('./ui/sample-report.js').then(m => m.openSampleReport({ returnFocus: btn, placement: 'pricing' })));
}

/**
 * The Core Game Pass button on /pricing opens the secure checkout directly:
 * the player already saw the price on this page, so a second "read the offer,
 * click again" step would only cost buyers. Without JavaScript the link still
 * works (it opens the offer in the game).
 *
 * Analytics: core_offer_view (placement "pricing") fires once the priced button
 * has actually been on screen; checkout_start carries the same placement so a
 * direct purchase from here is attributable to it.
 */
function initPricingOffer() {
  const card = document.querySelector('.pricing-card--featured');
  const btn = document.querySelector('[data-buy-core]');
  const msg = document.querySelector('[data-buy-msg]');
  if (!card || !btn) return;

  // Every displayed amount comes from the offer config (the HTML carries the same text for no-JS and crawlers)
  document.querySelectorAll('.pricing-card--featured .pricing-price-amount').forEach(el => { el.textContent = CORE_PRICE_TEXT; });
  btn.textContent = `Get the Core Game Pass — ${CORE_PRICE_TEXT}`;

  if (Entitlements.ownsCore()) {
    btn.textContent = 'Included in your access — open the game';
    btn.setAttribute('href', '/play');
    return;
  }

  const fireView = () => track('core_offer_view', offerParams(PLACEMENT.PRICING), 'pricing-card');
  if (typeof IntersectionObserver === 'undefined') fireView();
  else {
    const io = new IntersectionObserver((entries) => {
      if (entries.some(e => e.isIntersecting && e.intersectionRatio >= 0.9)) { fireView(); io.disconnect(); }
    }, { threshold: [0.9] });
    io.observe(btn);   // the priced button itself: the offer is visible when its price and action are
  }

  btn.addEventListener('click', async (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;   // let "open in new tab" work
    e.preventDefault();
    if (btn.getAttribute('aria-disabled') === 'true') return;
    btn.setAttribute('aria-disabled', 'true');
    const label = btn.textContent;
    btn.textContent = 'Opening secure checkout…';
    if (msg) msg.hidden = true;
    const reset = () => { btn.removeAttribute('aria-disabled'); btn.textContent = label; };
    const r = await beginCheckout({ placement: PLACEMENT.PRICING, params: { source: 'pricing_page' }, onReturn: reset });
    if (r.ok || r.error === 'busy') return;   // leaving for checkout (reset() runs if the player comes back)
    reset();
    if (msg) { msg.textContent = checkoutErrorText(r.error); msg.hidden = false; }
  });
}

window.addEventListener('DOMContentLoaded', () => {
  createNav('');
  createFooter();
  initAmbientParticles();
  initPricingOffer();
  initSampleReport();
});
