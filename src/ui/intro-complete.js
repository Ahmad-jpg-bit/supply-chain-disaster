/**
 * Shown when a player finishes the last chapter their access includes —
 * normally the free intro (FMCG Chapter 1). The full results, chapter summary
 * and concept card have ALREADY been shown; this screen adds the debrief and
 * the paid continuation without withholding anything.
 *
 * Order: the player's result → one observation from their own run → the next
 * challenge with the purchase button (one click to the secure checkout) and
 * "Replay Chapter 1 free" → the full educational debrief → navigation.
 * Nobody is asked to buy what they already have: when access already covers
 * the next chapter (`canContinue`) the same slot holds the Continue action.
 */

import { CORE_PRICE } from './paywall.js';
import { holdModal, readyAfter } from './modal-focus.js';
import { beginCheckout, checkoutErrorText } from '../logic/checkout-flow.js';
import { offerParams } from '../logic/offer-context.js';
import { chapterObservation, nextChallenge } from '../logic/offer-moment.js';
import { PLACEMENT } from '../data/packages.js';
import { track } from '../shared/track.js';

const fmtMoney = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export class IntroComplete {
    /**
     * @param {Object} o
     * @param {boolean} o.isFreeIntro
     * @param {Object}  o.chapter       — chapter just completed
     * @param {Object}  o.nextChapter   — the chapter that needs more access
     * @param {Array}   [o.turns]       — recorded quarters of the chapter (for the observation)
     * @param {boolean} [o.canContinue] — access already covers the next chapter
     * @param {boolean} [o.prelaunch]   — this run was started before the packaging (may finish free)
     * @param {Object}  o.stats         — { cash, profit, missedSales, score, maxScore, mastered, quarters }
     * @param {Object|null} o.diagnosis — { headline, detail } from the chapter's play
     * @param {Object}  [o.params]      — analytics params (industry_id, chapter)
     * @param {Object}  [o.comparison]  — { baseAttempt, attempt, rows } when this run is a same-conditions replay
     * @param {Function} [o.onReplaySame] — present only when the finished run can be replayed under the same conditions
     * @param {string}  [o.replayPurpose] — one-line purpose shown with that action
     * @param {Function} o.onContinue, o.onDetails, o.onRestore, o.onReplay, o.onMenu
     */
    show(o) {
        this.hide();
        const el = document.createElement('div');
        el.className = 'ic-overlay';
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-modal', 'true');
        el.setAttribute('aria-labelledby', 'ic-title');
        const s = o.stats;
        const obs = chapterObservation(o.turns);
        const next = nextChallenge(o.nextChapter);
        const replayLabel = `Replay Chapter ${o.chapter.number} free`;
        const buyLabel = `Unlock Chapter ${o.nextChapter.number} and all three campaigns — ${CORE_PRICE} once`;

        el.innerHTML = `
            <div class="ic-card glass-panel">
                <p class="ic-eyebrow">${o.isFreeIntro ? 'Free intro complete' : 'End of your current access'}</p>
                <h2 class="ic-title" id="ic-title">Chapter ${o.chapter.number}: ${esc(o.chapter.title)} — done</h2>
                <dl class="ic-stats">
                    <div><dt>Quarters played</dt><dd>${s.quarters}</dd></div>
                    <div><dt>Cash now</dt><dd>${fmtMoney(s.cash)}</dd></div>
                    <div class="${s.profit < 0 ? 'ic-stat--loss' : 'ic-stat--ok'}"><dt>Chapter profit</dt><dd>${s.profit < 0 ? '▼ ' : ''}${fmtMoney(s.profit)}</dd></div>
                    <div><dt>Units short</dt><dd>${(s.missedSales || 0).toLocaleString()}</dd></div>
                    <div><dt>Concepts practised</dt><dd>${s.score} / ${s.maxScore} points from event responses</dd></div>
                </dl>
                ${o.comparison ? `
                <section class="ic-compare" aria-labelledby="ic-compare-title">
                    <h3 id="ic-compare-title">Attempt ${o.comparison.baseAttempt} vs attempt ${o.comparison.attempt} — same conditions</h3>
                    <table>
                        <caption class="pw-visually-hidden">Outcome of attempt ${o.comparison.baseAttempt} and attempt ${o.comparison.attempt}, and the difference</caption>
                        <thead><tr><th scope="col"><span class="pw-visually-hidden">Measure</span></th><th scope="col">Attempt ${o.comparison.baseAttempt}</th><th scope="col">Attempt ${o.comparison.attempt} (this one)</th><th scope="col">Change</th></tr></thead>
                        <tbody>${o.comparison.rows.map(r => `<tr data-tone="${r.tone}"><th scope="row">${esc(r.label)}${r.note ? `<small>${esc(r.note)}</small>` : ''}</th><td>${esc(r.before)}</td><td>${esc(r.after)}</td><td>${esc(r.change)}</td></tr>`).join('')}</tbody>
                    </table>
                    <p class="ic-compare-note">Same starting position, same events in the same order, same demand variation. Only your decisions differed; a result can improve one measure and cost another.</p>
                </section>` : ''}
                <div class="ic-observation" data-kind="${obs.kind}">
                    <h3>What your run shows</h3>
                    <p>${esc(obs.text)}</p>
                    ${obs.learn ? `<p class="ic-learn">${esc(obs.learn)}</p>` : ''}
                </div>

                <section class="ic-offer" aria-labelledby="ic-offer-title">
                    <p class="ic-offer-kicker">${esc(next.kicker)}</p>
                    <h3 class="ic-offer-title" id="ic-offer-title">${esc(next.question)}</h3>
                    <p class="ic-offer-lead">${esc(next.lead)}</p>
                    <div class="ic-actions">
                        ${o.canContinue
                            ? `<button type="button" class="btn-primary" data-ic="continue">Continue to Chapter ${o.nextChapter.number}</button>`
                            : `<button type="button" class="btn-primary" data-ic="buy">${esc(buyLabel)}</button>`}
                        ${o.isFreeIntro ? `<button type="button" class="btn-secondary" data-ic="replay">${esc(replayLabel)}</button>` : ''}
                    </div>
                    ${o.onReplaySame ? `
                    <div class="ic-same">
                        <button type="button" class="btn-secondary" data-ic="replay-same">Replay the same conditions</button>
                        <p>${esc(o.replayPurpose)} Same start, same events, same demand variation — only your decisions change, and this result is kept.</p>
                    </div>` : ''}
                    <p class="ic-msg" data-ic-msg role="status" aria-live="polite" hidden></p>
                    <p class="ic-offer-chapter"><strong>${esc(next.title)}</strong>${next.example ? ` — for example, in “${esc(next.example.title)}”, ${esc(next.example.gist)}.` : ''}</p>
                    ${next.mechanic ? `<p class="ic-offer-mechanic">${esc(next.mechanic)}</p>` : ''}
                    ${o.canContinue ? '' : `
                    <p class="ic-fine">One-time payment of ${CORE_PRICE} — not a subscription. Includes every chapter of the FMCG, Pharmaceuticals and Consumer Electronics campaigns, Endless Survival, the weekly challenge, the Advanced Report PDF and the certificate. Tax, where it applies, is shown at checkout. Your progress is saved in this browser, so you continue from here.</p>
                    <p class="ic-links"><button type="button" class="ic-link" data-ic="details">See what’s included</button> · <button type="button" class="ic-link" data-ic="sample">See a sample report</button> · <button type="button" class="ic-link" data-ic="restore">Restore a purchase</button></p>`}
                </section>

                ${o.diagnosis ? `<div class="ic-debrief"><h3>Debrief: ${esc(o.diagnosis.headline)}</h3><p>${esc(o.diagnosis.detail)}</p></div>` : `
                <div class="ic-debrief"><h3>Debrief</h3><p>Your results above came from your own forecasts, orders and responses. Replay the chapter to try a different strategy — demand and events change each run.</p></div>`}
                <div class="ic-nav">
                    <button type="button" class="ic-link" data-ic="menu">Back to the start page</button>
                </div>
            </div>`;
        document.body.appendChild(el);
        this.el = el;
        requestAnimationFrame(() => el.classList.add('ic-overlay--visible'));
        const ready = readyAfter();   // a double-click on the previous screen must not buy/replay/leave
        const msg = el.querySelector('[data-ic-msg]');
        const placement = PLACEMENT.DEBRIEF;
        const params = { ...(o.params || {}), source: 'intro_complete', observation: obs.kind };

        const buy = el.querySelector('[data-ic="buy"]');
        buy?.addEventListener('click', async () => {
            if (!ready() || buy.disabled) return;
            buy.disabled = true;
            const label = buy.textContent;
            buy.textContent = 'Opening secure checkout…';
            msg.hidden = true;
            const reset = () => { buy.disabled = false; buy.textContent = label; };
            const r = await beginCheckout({ placement, prelaunch: o.prelaunch, params, onReturn: reset });
            if (r.ok || r.error === 'busy') return;   // leaving for checkout (or already doing so)
            reset();
            msg.textContent = checkoutErrorText(r.error);
            msg.hidden = false;
        });
        el.querySelector('[data-ic="continue"]')?.addEventListener('click', () => { if (ready()) o.onContinue?.(); });
        el.querySelector('[data-ic="details"]')?.addEventListener('click', () => { if (ready()) o.onDetails?.(); });
        const sample = el.querySelector('[data-ic="sample"]');
        sample?.addEventListener('click', () => { if (ready()) import('./sample-report.js').then(m => m.openSampleReport({ returnFocus: sample, placement: 'debrief' })); });
        el.querySelector('[data-ic="restore"]')?.addEventListener('click', () => { if (ready()) o.onRestore?.(); });
        el.querySelector('[data-ic="replay"]')?.addEventListener('click', () => { if (!ready()) return; this.hide(); o.onReplay?.(); });
        el.querySelector('[data-ic="replay-same"]')?.addEventListener('click', () => { if (!ready()) return; this.hide(); o.onReplaySame?.(); });
        el.querySelector('[data-ic="menu"]').addEventListener('click', () => { if (!ready()) return; this.hide(); o.onMenu?.(); });
        this._release = holdModal(el, buy || el.querySelector('[data-ic="continue"]'));
        this._watchOfferView(buy, o, placement, params);
    }

    /** core_offer_view only once the priced purchase button has really been on screen (not merely rendered below the fold). */
    _watchOfferView(buyButton, o, placement, params) {
        if (!buyButton) return;   // nothing is for sale to someone who can already continue
        const fire = () => track('core_offer_view', offerParams(placement, { prelaunch: o.prelaunch, ...params }), 'debrief-offer');
        if (typeof IntersectionObserver === 'undefined') { fire(); return; }
        this._io = new IntersectionObserver((entries) => {
            if (entries.some(e => e.isIntersecting && e.intersectionRatio >= 0.9)) { fire(); this._io.disconnect(); }
        }, { threshold: [0.9] });
        this._io.observe(buyButton);
    }

    hide() {
        this._io?.disconnect();
        this._io = null;
        this._release?.();
        this._release = null;
        this.el?.remove();
        this.el = null;
    }
}
