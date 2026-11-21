// The Electronics decision preview and the Sample report: real numbers from
// the real engine/report code, reproducible, and isolated from game state.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './helpers.mjs';
import { compareSuppliers, describeChoice } from '../src/logic/supplier-demo.js';
import { SUPPLIERS } from '../src/data/procurement-options.js';
import { GameEngine, getDefaultProcurementChoices } from '../src/logic/engine.js';
import { INDUSTRIES } from '../src/logic/industries.js';
import { buildSampleReport } from '../scripts/make-sample-report.mjs';
import { buildInsights } from '../src/logic/report-content.js';
import { sampleExcerpt } from '../src/logic/sample-excerpt.js';

test('electronics preview: figures are the real supplier table and the engine estimate', () => {
    const rows = compareSuppliers();
    assert.deepEqual(rows.map(r => r.id), SUPPLIERS.electronics.map(s => s.id));
    const engine = new GameEngine();
    engine.state.industry = Object.values(INDUSTRIES).find(i => i.id === 'electronics');
    for (const r of rows) {
        const s = SUPPLIERS.electronics.find(x => x.id === r.id);
        const e = engine.estimateTurn({ ...getDefaultProcurementChoices(), supplierId: r.id });
        assert.equal(r.defectRate, s.defectRate);
        assert.equal(r.unitCost, 100 * s.costMultiplier);
        assert.equal(r.purchaseCost, e.purchaseCost);
        assert.equal(r.expectedDefective, Math.floor(r.quantity * s.defectRate));
        assert.equal(r.goodUnits, r.quantity - r.expectedDefective);
        assert.equal(r.expectedCaught + r.expectedReachCustomers, r.expectedDefective);
    }
});

test('electronics preview never touches storage, saved runs or the debrief record', () => {
    const writes = [];
    const real = { set: localStorage.setItem, remove: localStorage.removeItem };
    localStorage.setItem = (...a) => { writes.push(['set', a[0]]); return real.set(...a); };
    localStorage.removeItem = (...a) => { writes.push(['remove', a[0]]); return real.remove(...a); };
    try {
        const rows = compareSuppliers();
        for (const r of rows) describeChoice(rows, r.id);
    } finally { localStorage.setItem = real.set; localStorage.removeItem = real.remove; }
    assert.deepEqual(writes, []);
});

test('electronics preview: the consequence text states expected values and matches the numbers', () => {
    const rows = compareSuppliers();
    const [first, second] = describeChoice(rows, 'budget');
    const b = rows.find(r => r.id === 'budget'); const st = rows.find(r => r.id === 'standard');
    assert.match(first, new RegExp(`${(st.purchaseCost - b.purchaseCost).toLocaleString('en-US', { maximumFractionDigits: 0 })} less`));
    assert.match(first, new RegExp(`${b.expectedDefective - st.expectedDefective} more faulty units`));
    assert.match(first, /expected to deliver/);
    assert.ok(second.length > 0);
    assert.deepEqual(describeChoice(rows, 'nope'), []);
});

test('sample report data is reproducible from the seeded engine run and is not a person', () => {
    const regenerated = JSON.parse(JSON.stringify(buildSampleReport()));
    const committed = JSON.parse(readFileSync(new URL('../src/data/sample-report.json', import.meta.url), 'utf8'));
    assert.deepEqual(committed, regenerated, 'run `node scripts/make-sample-report.mjs` after changing the engine or the script');
    const text = JSON.stringify(committed);
    assert.equal(/@|https?:\/\//.test(text), false, 'no emails or links');
    assert.equal(/\d{4}-\d{2}-\d{2}T/.test(text), false, 'no timestamps');
});

test('sample report excerpt shows a decision, its recorded result and a learning takeaway from the real report logic', () => {
    const ex = sampleExcerpt();
    assert.equal(ex.chapter.chapter, 2);
    assert.ok(ex.quarters.length >= 4 && ex.quarters.every(q => Number.isFinite(q.playerOrder) && Number.isFinite(q.demandActual)));
    assert.ok(ex.chapter.bullwhipRatio > 1.5);
    assert.match(ex.insight.headline, /Bullwhip amplification detected/);
    // the takeaway is exactly what the PDF's insight function produces for this report
    const { report, overall } = JSON.parse(readFileSync(new URL('../src/data/sample-report.json', import.meta.url), 'utf8'));
    assert.deepEqual(buildInsights(report, overall)[0], ex.insight);
});
