/**
 * "Sample report" — one excerpt of the Advanced Report, opened on demand from
 * the pricing page, the /play access panel and the Chapter 1 debrief.
 *
 * It is NOT a mock-up: src/data/sample-report.json is the real debrief report
 * (DebriefCollector.getFullReport()) of a scripted example run of the real
 * engine with a fixed seed (scripts/make-sample-report.mjs, pinned by
 * tests/sample-report.test.mjs), and the insight text is produced by the same
 * report-content.js functions the PDF uses. No personal data: it is not a player.
 * Light by design: no jsPDF, no engine, loaded only when asked for.
 */

import './offer-demo.css';
import { sampleExcerpt } from '../logic/sample-excerpt.js';
import { fmtPct } from '../logic/report-content.js';
import { SERVICE_LABEL, SERVICE_NOTE } from '../logic/service-level.js';
import { undefinedText } from '../logic/bullwhip.js';
import { holdModal } from './modal-focus.js';
import { track } from '../shared/track.js';

const money = (x) => `${x < 0 ? '−' : ''}${new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(Math.abs(x))}`;
const n = (x) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(x);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let current = null;

/** @param {{ returnFocus?: HTMLElement, placement?: string }} [opts] placement = where it was opened from (analytics) */
export function openSampleReport(opts = {}) {
    current?.close();
    track('sample_report_open', { placement: opts.placement || 'unknown' });
    const ex = sampleExcerpt();
    const { chapter, quarters, insight } = ex;
    const el = document.createElement('div');
    el.className = 'sr-overlay';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'sr-title');
    el.innerHTML = `
        <div class="sr-card">
            <button type="button" class="sr-close" aria-label="Close sample report">✕</button>
            <p class="sr-badge">Sample report</p>
            <h2 class="sr-title" id="sr-title">Advanced Report — excerpt</h2>
            <p class="sr-intro">Made by the game’s own report code from a scripted example run of the FMCG campaign (Chapters 1–2, fixed random seed ${ex.seed}) — not a real player, no personal data. The example policy: ${esc(ex.policy)}.</p>

            <section class="sr-sec" aria-labelledby="sr-decision">
                <h3 id="sr-decision">Decision audit (excerpt)</h3>
                <div class="od-table-wrap">
                  <table class="od-table">
                    <caption class="od-cap">Quarters 4–8: what the player ordered, what customers wanted, how well customers were served</caption>
                    <thead><tr><th scope="col">Quarter</th><th scope="col">Your order</th><th scope="col">Customer demand</th><th scope="col">${SERVICE_LABEL}</th></tr></thead>
                    <tbody>${quarters.map(q => `<tr><th scope="row">Q${q.quarter}</th><td>${n(q.playerOrder)}</td><td>${n(q.demandActual)}</td><td>${fmtPct(q.serviceLevel)}</td></tr>`).join('')}</tbody>
                  </table>
                </div>
                <p class="sr-fine">${SERVICE_NOTE} The PDF’s audit table adds the game’s ordering benchmark — a simple reference rule, not an optimum — and the deviation from it for every quarter.</p>
            </section>

            <section class="sr-sec" aria-labelledby="sr-result">
                <h3 id="sr-result">Recorded result — Chapter ${chapter.chapter}: ${esc(chapter.chapterTitle)}</h3>
                <dl class="sr-pills">
                    <div><dt>${SERVICE_LABEL}</dt><dd>${fmtPct(chapter.avgServiceLevel)}</dd></div>
                    <div><dt>Quarters new demand exceeded stock</dt><dd>${chapter.totalStockouts}</dd></div>
                    <div><dt>Bullwhip ratio</dt><dd>${chapter.bullwhipRatio != null ? chapter.bullwhipRatio.toFixed(2) : '—'}</dd></div>
                    <div class="${chapter.cashDelta < 0 ? 'sr-neg' : ''}"><dt>Cash change</dt><dd>${money(chapter.cashDelta)}</dd></div>
                </dl>
                ${chapter.bullwhipRatio == null ? `<p class="sr-fine">Bullwhip ratio: ${undefinedText(chapter.bullwhipUndefined)}</p>` : ''}
            </section>

            ${insight ? `
            <section class="sr-sec sr-takeaway sr-takeaway--${esc(insight.accent)}" aria-labelledby="sr-learn">
                <h3 id="sr-learn">Learning takeaway</h3>
                <p><strong>${esc(insight.headline)}</strong></p>
                <p>${esc(insight.detail)}</p>
            </section>` : ''}

            <p class="sr-fine">The full Advanced Report is a downloadable 5-page PDF — cover, performance, decision audit, chapter breakdown and learning summary — included in the Core Game Pass.</p>
            <button type="button" class="sr-done">Close</button>
        </div>`;
    document.body.appendChild(el);
    const release = holdModal(el, el.querySelector('.sr-close'));
    const close = () => {
        if (current?.el !== el) return;
        release();
        el.remove();
        current = null;
        document.removeEventListener('keydown', onKey);
        opts.returnFocus?.focus?.();
    };
    const onKey = (e) => {
        if (e.key === 'Escape') { close(); return; }
        if (e.key !== 'Tab') return;   // keep focus inside the dialog
        const f = [...el.querySelectorAll('button:not([disabled])')];
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    el.querySelector('.sr-close').addEventListener('click', close);
    el.querySelector('.sr-done').addEventListener('click', close);
    el.addEventListener('click', (e) => { if (e.target === el) close(); });
    current = { el, close };
    return close;
}
