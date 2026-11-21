/**
 * Optional, self-contained Consumer Electronics decision preview (loaded on
 * demand from the /play mission preview). One real choice — which supplier for
 * a 1,000-unit order — and the consequence the game's own estimate supports.
 *
 * It is separate from everything that counts: no run is created, no save is
 * written, the free FMCG chapter and paid progression are untouched, and the
 * normal campaign-start analytics are not fired (see logic/supplier-demo.js).
 * Its last step is the paid offer for the full pass.
 */

import './offer-demo.css';
import { compareSuppliers, describeChoice, DEMO_INDUSTRY_ID } from '../logic/supplier-demo.js';
import { CORE_PRICE_TEXT, PLACEMENT } from '../data/packages.js';
import { beginCheckout, checkoutErrorText } from '../logic/checkout-flow.js';
import { offerParams } from '../logic/offer-context.js';
import { track } from '../shared/track.js';

const money = (x) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(x);
const n = (x) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(x);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/**
 * @param {HTMLElement} host
 * @param {Object} cb { onDetails(): open the offer dialog, onFree(): go to the free FMCG chapter }
 */
export function mountElectronicsDemo(host, cb = {}) {
    const rows = compareSuppliers();
    const qty = rows[0].quantity;
    host.classList.add('od');
    host.innerHTML = `
        <p class="od-lead">Consumer Electronics: you need <strong>${n(qty)} units</strong> of components this quarter. Standard shipping, standard quality control. Which supplier do you choose?</p>
        <div class="od-options" role="radiogroup" aria-label="Choose a supplier">
            ${rows.map(r => `
            <button type="button" class="od-option" role="radio" aria-checked="false" data-id="${r.id}">
                <span class="od-opt-tier">${esc(r.tier)}</span>
                <span class="od-opt-name">${esc(r.name)}</span>
                <span class="od-opt-facts">${money(r.unitCost)} a unit · ${(r.defectRate * 100).toFixed(0)}% expected defects · ${r.leadQuarters} quarter${r.leadQuarters === 1 ? '' : 's'} to arrive</span>
            </button>`).join('')}
        </div>
        <div class="od-result" id="od-result" aria-live="polite" hidden></div>`;

    const result = host.querySelector('#od-result');
    const buttons = [...host.querySelectorAll('.od-option')];
    let offerIO = null;

    const choose = (id) => {
        buttons.forEach(b => { const on = b.dataset.id === id; b.setAttribute('aria-checked', String(on)); b.classList.toggle('od-option--on', on); });
        track('mission_preview_open', { industry_id: DEMO_INDUSTRY_ID, section: 'decision_demo_choice', choice: id }, `demo-choice:${id}`);
        const [first, second] = describeChoice(rows, id);
        result.hidden = false;
        result.innerHTML = `
            <h4 class="od-h">What the game’s estimate says</h4>
            <p>${esc(first)}</p>${second ? `<p>${esc(second)}</p>` : ''}
            <div class="od-table-wrap">
              <table class="od-table">
                <caption class="od-cap">Expected values for this order (the model’s estimate before any random event)</caption>
                <thead><tr><th scope="col">Supplier</th><th scope="col">Total purchase cost</th><th scope="col">Expected faulty units</th><th scope="col">Cost per good unit</th><th scope="col">Arrives in</th></tr></thead>
                <tbody>${rows.map(r => `
                  <tr class="${r.id === id ? 'od-row--on' : ''}">
                    <th scope="row">${esc(r.name)}${r.id === id ? ' <span class="od-you">your pick</span>' : ''}</th>
                    <td>${money(r.purchaseCost)}</td>
                    <td>${n(r.expectedDefective)} of ${n(r.quantity)} <span class="od-tag">expected ${(r.defectRate * 100).toFixed(0)}%</span></td>
                    <td>${money(r.costPerGoodUnit)}</td>
                    <td>${r.leadQuarters} quarter${r.leadQuarters === 1 ? '' : 's'}</td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
            <p class="od-note"><strong>Expected, not observed.</strong> These are estimates of this one order. In a real campaign quarter you see what actually happened, and events (a quality scare at a supplier, a delayed shipment) can make it worse or better than the estimate. Cost per good unit = total purchase cost ÷ units that are not faulty.</p>
            <div class="od-offer" id="od-offer">
              <p class="od-offer-title">That was one decision. The full campaigns put a new one in front of you every quarter, with events that change the odds.</p>
              <div class="od-actions">
                <button type="button" class="pg-btn pg-btn--primary" data-od="buy">Unlock Consumer Electronics and all three campaigns — ${CORE_PRICE_TEXT} once</button>
                <button type="button" class="pg-btn pg-btn--secondary" data-od="free">Play the free FMCG Chapter 1 first</button>
              </div>
              <p class="od-msg" data-od-msg role="status" aria-live="polite" hidden></p>
              <p class="od-fine">One-time payment, not a subscription. Tax, where it applies, is shown at checkout. <button type="button" class="od-link" data-od="details">See what’s included</button></p>
            </div>`;
        bindOffer();
    };

    const bindOffer = () => {
        offerIO?.disconnect();
        const offer = result.querySelector('#od-offer');
        const buy = offer.querySelector('[data-od="buy"]');
        const msg = result.querySelector('[data-od-msg]');
        const params = { industry_id: DEMO_INDUSTRY_ID, source: 'electronics_demo' };
        const fire = () => track('core_offer_view', offerParams(PLACEMENT.INDUSTRY_PREVIEW, params), 'demo-offer');
        if (typeof IntersectionObserver === 'undefined') fire();
        else {
            offerIO = new IntersectionObserver((es) => { if (es.some(e => e.isIntersecting && e.intersectionRatio >= 0.9)) { fire(); offerIO.disconnect(); } }, { threshold: [0.9] });
            offerIO.observe(buy);   // the priced button: visible price + action
        }
        buy.addEventListener('click', async () => {
            if (buy.disabled) return;
            buy.disabled = true;
            const label = buy.textContent;
            buy.textContent = 'Opening secure checkout…';
            msg.hidden = true;
            const reset = () => { buy.disabled = false; buy.textContent = label; };
            const r = await beginCheckout({ placement: PLACEMENT.INDUSTRY_PREVIEW, params, onReturn: reset });
            if (r.ok || r.error === 'busy') return;
            reset();
            msg.textContent = checkoutErrorText(r.error);
            msg.hidden = false;
        });
        offer.querySelector('[data-od="free"]').addEventListener('click', () => cb.onFree?.());
        offer.querySelector('[data-od="details"]').addEventListener('click', () => cb.onDetails?.());
    };

    // Radiogroup keyboard model: arrows move and select, Space/Enter select
    buttons.forEach((b, i) => {
        b.tabIndex = i === 0 ? 0 : -1;
        b.addEventListener('click', () => { buttons.forEach(x => { x.tabIndex = x === b ? 0 : -1; }); choose(b.dataset.id); });
        b.addEventListener('keydown', (e) => {
            const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
            if (!move) return;
            e.preventDefault();
            const next = buttons[(i + move + buttons.length) % buttons.length];
            buttons.forEach(x => { x.tabIndex = x === next ? 0 : -1; });
            next.focus();
            choose(next.dataset.id);
        });
    });

    return () => offerIO?.disconnect();
}
