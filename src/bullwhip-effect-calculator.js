import './shared/base.css';
import './shared/nav.css';
import './shared/pages.css';
import { createNav } from './shared/nav.js';
import { createFooter } from './shared/footer.js';
import { initAmbientParticles } from './shared/particles-lite.js';

const PERIODS = ['Q1', 'Q2', 'Q3', 'Q4', 'Q5'];

const TIERS = [
  { id: 'consumer',   label: 'Consumer Demand',     cls: 'efficient', defaults: [1000, 1050, 980,  1100, 1020] },
  { id: 'retailer',   label: 'Retailer Orders',     cls: 'moderate',  defaults: [1000, 1200, 850,  1350, 950]  },
  { id: 'wholesaler', label: 'Wholesaler Orders',   cls: 'high',      defaults: [1000, 1400, 700,  1600, 800]  },
  { id: 'mfg',        label: 'Manufacturer Output', cls: 'critical',  defaults: [1000, 1700, 600,  1900, 700]  },
];

const FAQ = [
  {
    q: 'What is the Bullwhip Effect in supply chain management?',
    a: 'The Bullwhip Effect (also called the Forrester Effect) describes the phenomenon where small fluctuations in consumer demand cause increasingly large swings in orders as you move upstream through the supply chain — from retailer to wholesaler to manufacturer. Jay Forrester analysed this kind of demand amplification at MIT in the late 1950s and in his 1961 book Industrial Dynamics; the name \'bullwhip\' comes from Procter & Gamble managers who saw it in orders for Pampers, and Lee, Padmanabhan and Whang described its four main causes in 1997.',
  },
  {
    q: 'How do you calculate the Bullwhip Effect ratio?',
    a: 'The Bullwhip Ratio is calculated as the variance of orders at a given tier divided by the variance of consumer demand. A ratio of 1.0 means orders at that tier vary as much as consumer demand does; above 1.0 they vary more (amplification), and a ratio of 3.0 means they are three times as variable. The ratio is undefined when consumer demand does not vary at all, and a ratio below 1.0 means the tier\'s orders are smoother than demand, which says nothing by itself about whether they were large enough. The formula is: Bullwhip Ratio = Var(Tier Orders) / Var(Consumer Demand).',
  },
  {
    q: 'What is a good Bullwhip ratio?',
    a: 'There is no universal threshold for a good ratio; it depends on the product and the supply chain. As a rule of thumb used by this calculator (not an industry standard), a ratio below 1.2 is labelled low (a ratio of 0 means the orders never changed), 1.2 to 1.5 moderate, 1.5 to 2.5 high, and above 2.5 critical. The higher the ratio, the more worthwhile it is to look at the causes: forecasting from orders rather than end demand, order batching, price swings and shortage gaming.',
  },
  {
    q: 'How do you reduce the Bullwhip Effect?',
    a: 'Key strategies to reduce the Bullwhip Effect include: (1) sharing point-of-sale data upstream so all tiers react to actual consumer demand rather than orders; (2) implementing vendor-managed inventory (VMI) so suppliers can see end demand directly; (3) reducing lead times to decrease the need for safety stock buffers; (4) stabilising pricing to avoid order batching driven by promotions; and (5) using collaborative forecasting (CPFR) across tiers.',
  },
  {
    q: 'What is the difference between the Bullwhip Effect and demand variability?',
    a: 'Demand variability is how much end-consumer purchases fluctuate. The bullwhip effect is the extra variability that appears in orders as they move upstream. Orders can swing even when consumer demand is flat, but the ratio is then undefined because there is no demand variance to divide by. A ratio of 1.0 means orders vary as much as demand does, and a ratio above 1.0 means they vary more.',
  },
];

// ── State ──────────────────────────────────────────────────────────────────
const tierData = {};
TIERS.forEach(t => { tierData[t.id] = [...t.defaults]; });

// ── Math ───────────────────────────────────────────────────────────────────
function variance(arr) {
  const mean = arr.reduce((s, v) => s + v, 0) / arr.length;
  return arr.reduce((s, v) => s + (v - mean) ** 2, 0) / arr.length;
}

const fmtRatio = (r) => (r === null ? '—' : `${r.toFixed(2)}×`);

function getStatus(ratio) {
  if (ratio === null) return { label: 'UNDEFINED', cls: 'moderate' };
  if (ratio === 0) return { label: 'ORDERS UNCHANGED', cls: 'moderate' };   // flat orders are not praised: the ratio says nothing about cover
  if (ratio < 1.2) return { label: 'LOW',       cls: 'efficient' };
  if (ratio < 1.5) return { label: 'MODERATE',  cls: 'moderate'  };
  if (ratio < 2.5) return { label: 'HIGH',       cls: 'high'      };
  return                   { label: 'CRITICAL',   cls: 'critical'  };
}

function compute() {
  const vars = {};
  TIERS.forEach(t => { vars[t.id] = variance(tierData[t.id]); });

  const consumerVar = vars.consumer;
  const rows = TIERS.map(t => {
    // Undefined (null) when consumer demand never varies: there is nothing to amplify, so no ratio is made up
    const ratio  = consumerVar === 0 ? null : vars[t.id] / consumerVar;
    return { tier: t.label, variance: vars[t.id], ratio, status: getStatus(ratio), cls: t.cls };
  });
  // the consumer tier is the baseline: 1.0 whenever it is defined
  rows[0].ratio = consumerVar === 0 ? null : 1.0;
  rows[0].status = getStatus(rows[0].ratio);

  const chainRatio = rows[3].ratio;
  const maxRatio   = Math.max(1, ...rows.map(r => r.ratio).filter(r => r !== null));
  return { rows, chainRatio, maxRatio };
}

// ── Render output section ──────────────────────────────────────────────────
function renderOutput() {
  const { rows, chainRatio, maxRatio } = compute();
  const chainStatus = getStatus(chainRatio);

  // Chain summary
  document.getElementById('bw-chain-ratio').textContent = fmtRatio(chainRatio);
  document.getElementById('bw-chain-ratio').style.color =
    chainRatio === null ? 'var(--text-muted)' :
    chainRatio > 2.5 ? 'var(--danger-color)' :
    chainRatio > 1.5 ? '#f97316' :
    chainRatio > 1.2 ? '#f59e0b' : 'var(--success-color)';
  const statusBadge = document.getElementById('bw-chain-status');
  statusBadge.textContent = chainStatus.label;
  statusBadge.className   = `bw-status-badge bw-status--${chainStatus.cls}`;

  document.getElementById('bw-undefined-note').hidden = chainRatio !== null;

  // Critical banner
  const banner = document.getElementById('bw-critical-banner');
  banner.style.display = chainRatio !== null && chainRatio > 1.5 ? 'block' : 'none';

  // Table rows
  rows.forEach(row => {
    const tr = document.getElementById(`bw-row-${row.tier.replace(/ /g, '-').toLowerCase()}`);
    if (!tr) return;
    tr.querySelector('.bw-td-variance').textContent = row.variance.toLocaleString(undefined, { maximumFractionDigits: 0 });
    tr.querySelector('.bw-td-ratio').textContent    = fmtRatio(row.ratio);
    const badge = tr.querySelector('.bw-status-badge');
    badge.textContent = row.status.label;
    badge.className   = `bw-status-badge bw-status--${row.status.cls}`;
  });

  // Bar chart
  rows.forEach(row => {
    const bar = document.getElementById(`bw-bar-${row.tier.replace(/ /g, '-').toLowerCase()}`);
    if (!bar) return;
    const pct = row.ratio === null ? 0 : Math.min(100, (row.ratio / Math.max(maxRatio, 1)) * 100);
    bar.style.width     = `${pct}%`;
    bar.className       = `bw-bar-fill bw-bar-fill--${row.status.cls}`;
    bar.querySelector('.bw-bar-val').textContent = fmtRatio(row.ratio);
  });
}

// ── Build DOM ──────────────────────────────────────────────────────────────
function mount(root) {
  root.innerHTML = `
    <div class="page-content">

      <header class="hero-section">
        <div class="calc-tool-badge">📊 Supply Chain Calculator</div>
        <h1>Bullwhip Effect Calculator</h1>
        <p class="hero-subtitle">
          Enter historical order quantities across all 4 supply chain tiers to calculate your Bullwhip Ratio —
          the measure of how demand variance amplifies as it travels upstream.
        </p>
      </header>

      <!-- ── Tier Inputs ── -->
      <div class="content-card" style="margin-bottom:1.5rem">
        <h2>Historical Order Data (5 periods)</h2>
        ${TIERS.map(t => `
          <div class="bw-tier-block">
            <div class="bw-tier-label bw-status--${t.cls}">${t.label}</div>
            <div class="bw-inputs-row">
              ${PERIODS.map((p, i) => `
                <div class="bw-input-col">
                  <div class="bw-period-label">${p}</div>
                  <input type="number" class="calc-number-input bw-input"
                    data-tier="${t.id}" data-idx="${i}"
                    value="${t.defaults[i]}" min="0" />
                </div>
              `).join('')}
            </div>
          </div>
        `).join('')}
      </div>

      <!-- ── Critical Banner ── -->
      <div id="bw-critical-banner" class="bw-critical-banner" style="display:none">
        ⚠ Orders at the last tier vary much more than consumer demand (ratio above 1.5, which this tool labels high or critical as a rule of thumb). Check the ordering policies upstream.
      </div>

      <!-- ── Chain Summary ── -->
      <div class="content-card calc-output-card" style="margin-bottom:1.5rem">
        <div class="calc-stats-grid calc-stats-grid--2">
          <div class="calc-stat">
            <div class="calc-stat-label">Chain Bullwhip Ratio</div>
            <div id="bw-chain-ratio" class="calc-stat-val" style="color:var(--success-color)">1.00×</div>
          </div>
          <div class="calc-stat">
            <div class="calc-stat-label">Chain Status</div>
            <div style="margin-top:0.5rem">
              <span id="bw-chain-status" class="bw-status-badge bw-status--efficient">LOW</span>
            </div>
          </div>
        </div>

        <p id="bw-undefined-note" class="bw-undefined-note" hidden>Demand did not vary, so this ratio cannot be calculated.</p>

        <!-- Results Table -->
        <table class="calc-breakdown-table bw-ratio-table">
          <thead>
            <tr><th>Tier</th><th>Variance</th><th>Bullwhip Ratio</th><th>Status</th></tr>
          </thead>
          <tbody>
            ${TIERS.map(t => `
              <tr id="bw-row-${t.label.replace(/ /g, '-').toLowerCase()}">
                <td style="font-weight:600">${t.label}</td>
                <td class="bw-td-variance bw-mono">0</td>
                <td class="bw-td-ratio bw-mono bw-bold">1.00×</td>
                <td><span class="bw-status-badge bw-status--${t.cls}">-</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <!-- ── Bar Chart ── -->
      <div class="content-card" style="margin-bottom:1.5rem">
        <h2>Bullwhip Ratio — Visual Comparison</h2>
        <div class="bw-bar-chart">
          ${TIERS.map(t => `
            <div class="bw-bar-row">
              <div class="bw-bar-tier">${t.label}</div>
              <div class="bw-bar-track">
                <div id="bw-bar-${t.label.replace(/ /g, '-').toLowerCase()}"
                     class="bw-bar-fill bw-bar-fill--${t.cls}" style="width:25%">
                  <span class="bw-bar-val">1.00×</span>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- ── FAQ ── -->
      <section class="calc-faq-section">
        <h2>Frequently Asked Questions</h2>
        ${FAQ.map(({ q, a }) => `
          <div class="calc-faq-item">
            <div class="calc-faq-q">${q}</div>
            <div class="calc-faq-a">${a}</div>
          </div>
        `).join('')}
      </section>

    </div>
  `;

  // ── Wire up tier inputs ──
  root.querySelectorAll('.bw-input').forEach(input => {
    input.addEventListener('input', e => {
      const tier = e.target.dataset.tier;
      const idx  = parseInt(e.target.dataset.idx);
      tierData[tier][idx] = Number(e.target.value) || 0;
      renderOutput();
    });
  });

  renderOutput();
}

// ── Init ───────────────────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  createNav('');
  mount(document.getElementById('calc-root'));
  createFooter();
  initAmbientParticles();
});
