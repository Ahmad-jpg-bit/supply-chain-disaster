/**
 * CrisisTicker — optional news drawer for the game dashboard (HUD "News" button).
 * Lists background SCM headlines plus player-decision and crisis items. Kept out
 * of the decision path: gameplay-critical crisis info is shown in the workspace.
 */

// Background colour only. Every headline is fictional: no real organisation, statistic or market figure.
const BASE_HEADLINES = [
  { text: 'SHIPPING: A carrier in the game world reroutes around a closed strait; voyages take longer', type: 'alert' },
  { text: 'FREIGHT: Spot rates on a busy lane move up as capacity tightens', type: 'data' },
  { text: 'TRADE: Tariff talks between two trading blocs stall', type: 'watch' },
  { text: 'PORTS: Containers are waiting longer at a congested hub port', type: 'update' },
  { text: 'COMPONENTS: A chip maker quotes longer lead times to new orders', type: 'inventory' },
  { text: 'SURCHARGE: A carrier announces a fuel surcharge for next quarter', type: 'logistics' },
  { text: 'SOURCING: More buyers say they are pricing nearer suppliers', type: 'data' },
  { text: 'REGULATION: Importers prepare for new paperwork at the border', type: 'watch' },
  { text: 'WEATHER: A storm is forecast near a major shipping lane', type: 'alert' },
  { text: 'DEMAND: Purchasing managers report caution about building stock', type: 'data' },
  { text: 'QUALITY: A regulator holds shipments from a supplier pending inspection', type: 'alert' },
  { text: 'MATERIALS: Raw material prices steady after a volatile spell', type: 'data' },
];

const DECISION_PREFIX = {
  optimal: '✓ EXEC:',
  cautious: '⚠ EXEC:',
  risky:   '⚡ HIGH-RISK:',
};

const DECISION_TYPE = {
  optimal: 'success',
  cautious: 'caution',
  risky:   'danger',
};

export const CrisisTicker = {
  _el: null,
  _track: null,
  _btn: null,
  _count: null,
  _unread: 0,
  _headlines: [...BASE_HEADLINES],
  _initialized: false,

  init() {
    this._el = document.getElementById('crisis-ticker');
    if (!this._el) return;
    this._track = this._el.querySelector('.ticker-track');
    this._btn   = document.getElementById('hud-news-btn');
    this._count = document.getElementById('hud-news-count');
    if (!this._initialized) {
      this._btn?.addEventListener('click', () => this.toggle());
      this._el.querySelector('.ticker-close')?.addEventListener('click', () => this.toggle(false));
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this._el && !this._el.hidden) this.toggle(false);
      });
    }
    this._render();
    this._initialized = true;
  },

  /** Game is running — the News button becomes available (drawer stays closed). */
  show() {
    if (!this._initialized) this.init();
    if (this._btn) this._btn.hidden = false;
  },

  hide() {
    this.toggle(false);
    if (this._btn) this._btn.hidden = true;
  },

  /** Open/close the news drawer. */
  toggle(force) {
    if (!this._el) return;
    const open = force ?? this._el.hidden;
    this._el.hidden = !open;
    this._el.classList.toggle('active', open);
    this._btn?.setAttribute('aria-expanded', String(open));
    if (open) {
      this._unread = 0;
      this._updateCount();
      this._el.querySelector('.ticker-close')?.focus();
    } else if (this._el.contains(document.activeElement)) {
      this._btn?.focus();
    }
  },

  /**
   * Add a player-decision headline at the top of the feed.
   * @param {string} label     - The option label the player picked
   * @param {string} alignment - 'optimal' | 'cautious' | 'risky'
   * @param {string} outcome   - The outcome text (truncated if long)
   * @param {string} [kind]    - 'decision' (player choice) | 'crisis' (in-game event)
   */
  inject(label, alignment, outcome, kind = 'decision') {
    if (!this._initialized) this.init();
    const prefix = DECISION_PREFIX[alignment] || 'EXEC:';
    const short  = outcome && outcome.length > 90 ? outcome.slice(0, 90) + '…' : outcome || '';
    this._headlines.unshift({
      text:  `${prefix} ${label} — ${short}`,
      type:  DECISION_TYPE[alignment] || 'update',
      fresh: true,
      game:  kind,
    });
    // Cap the injected extras so base headlines still rotate
    const maxTotal = BASE_HEADLINES.length + 4;
    if (this._headlines.length > maxTotal) {
      this._headlines = this._headlines.slice(0, maxTotal);
    }
    if (this._el?.hidden) { this._unread++; this._updateCount(); }
    this._render();
    // Clear the "fresh" flag after the flash animation completes
    setTimeout(() => this._headlines.forEach(h => { h.fresh = false; }), 2500);
  },

  _updateCount() {
    if (!this._count) return;
    this._count.hidden = this._unread === 0;
    this._count.textContent = this._unread ? String(this._unread) : '';
    this._btn?.setAttribute('aria-label', this._unread ? `News, ${this._unread} new from your game` : 'News');
  },

  _render() {
    if (!this._track) return;
    const escape = (t) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    this._track.innerHTML = this._headlines.map(h => {
      const tag = h.game === 'crisis' ? 'Crisis' : h.game ? 'Your decision' : h.type;
      return `<li class="ticker-item ticker-item--${h.type}${h.fresh ? ' ticker-item--fresh' : ''}${h.game ? ' ticker-item--game' : ''}">` +
        `<span class="ticker-label">${escape(tag)}</span><span class="ticker-text">${escape(h.text)}</span></li>`;
    }).join('');
  },
};
