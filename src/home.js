/**
 * home.js — lightweight entry point for the static marketing homepage (index.html).
 *
 * Responsibilities:
 *   1. Boot shared nav + footer (dynamic JS-enhanced versions)
 *   2. Start ambient particle network
 *   3. Entry actions: a returning visitor with a campaign in progress gets "Resume campaign" instead of
 *      "Play Chapter 1 free" (a link can never start a run on top of a saved one — see logic/play-entry.js);
 *      the sample report opens on demand; homepage CTA clicks are measured (home_cta_click)
 *
 * Intentionally thin — all page content is static HTML in index.html so crawlers
 * see it on first paint without needing JS.
 *
 * Note: the /play navigation transition overlay is handled by a small inline
 * <script> in index.html that runs before this module loads, ensuring it fires
 * even on slow connections.
 */

import './style.css';
import './shared/nav.css';
import './ui/landing-page.css';
import { initAmbientParticles } from './shared/particles-lite.js';
import { showDemo } from './ui/demo-modal.js';
import { mountAiCta } from './shared/ai-cta.js';
import { activeSavedCampaign } from './shared/saved-campaign.js';
import { track } from './shared/track.js';

window.addEventListener('DOMContentLoaded', () => {
  initAmbientParticles();

  // AI-courses promo band (renders into the #ai-cta-home slot in index.html).
  mountAiCta({ slot: '#ai-cta-home' });

  // "Watch the 30-second demo" → interactive game-preview modal.
  document.getElementById('lp-demo-btn')?.addEventListener('click', () => {
    showDemo({ onStart: () => { window.location.href = '/play?start=1&industry=fmcg&begin=1'; } });
  });

  initEntry();
  initNavScroll();
});

/** Resume vs. start, sample report, and the placement events that answer "which button led where". */
function initEntry() {
  const saved = activeSavedCampaign();
  const visitor = saved ? 'resume' : 'fresh';   // not `variant`: track() adds its own page variant under that name

  if (saved) {
    // Every "Play Chapter 1 free" link becomes a resume link to the SAME saved run
    document.querySelectorAll('a[href*="begin=1"]').forEach((a) => {
      a.setAttribute('href', `/play?resume=${encodeURIComponent(saved.runId)}`);
      if (a.id === 'hp-cta-main' || a.classList.contains('hp-final-cta-btn') || a.classList.contains('hp-tier-cta')) {
        a.innerHTML = 'Resume campaign &rarr;';
      } else if (a.closest('.hp-example-cta')) {
        a.innerHTML = 'Resume your campaign &rarr;';
      }
    });
    const line = document.getElementById('hp-resume-line');
    if (line) { line.hidden = false; line.innerHTML = 'Saved on this device: <strong></strong>'; line.querySelector('strong').textContent = saved.text; }
    const friction = document.getElementById('hp-hero-friction');
    if (friction) friction.innerHTML = 'Your progress is saved in this browser. <a class="hp-inline-link" href="/play?start=1&amp;industry=fmcg" data-cta="hero_new_campaign">Start a new campaign instead</a>';
  }

  // Placement events (existing event names are unchanged; this is the one new homepage signal)
  document.querySelectorAll('[data-cta]').forEach((el) => {
    el.addEventListener('click', () => track('home_cta_click', { placement: el.dataset.cta, visitor, has_save: Boolean(saved) }));
  });

  // The sample report loads only when asked for; focus returns to the button that opened it
  document.querySelectorAll('#hp-sample-btn, [data-sample-report]').forEach((btn) => {
    btn.addEventListener('click', () => import('./ui/sample-report.js').then((m) => m.openSampleReport({ returnFocus: btn, placement: btn.dataset.placement || 'home' })));
  });
}

/** Give the sticky nav depth (shadow + more opaque bg) once the page scrolls. */
function initNavScroll() {
  const nav = document.querySelector('.hp-nav');
  if (!nav) return;
  const onScroll = () => nav.classList.toggle('hp-nav--scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}
