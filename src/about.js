import './shared/base.css';
import './shared/nav.css';
import './shared/pages.css';
import { createNav } from './shared/nav.js';
import { createFooter } from './shared/footer.js';
import './shared/theme.css';
import { initAmbientParticles } from './shared/particles-lite.js';

window.addEventListener('DOMContentLoaded', () => {
  createNav('about');
  createFooter();
  initAmbientParticles();
  // The sample report loads only when asked for; focus returns to the button that opened it
  document.querySelectorAll('[data-sample-report]').forEach((btn) => {
    btn.addEventListener('click', () => import('./ui/sample-report.js').then((m) => m.openSampleReport({ returnFocus: btn, placement: btn.dataset.placement || 'about' })));
  });
});
