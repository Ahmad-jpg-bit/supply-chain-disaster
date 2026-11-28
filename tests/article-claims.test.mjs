// Public articles, calculator and llms.txt: removed claims stay removed, worked numbers add up, structured data matches.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bullwhipRatio } from '../src/logic/bullwhip.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const jsonLd = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));

test('Six Sigma article: no 320% illustration or unsupported Pareto shares; the hypothetical table is calculated correctly', () => {
    const t = read('six-sigma-kaizen-supply-chain.html');
    assert.doesNotMatch(t, /320%|LIVE SIMULATION DATA|4\.2×|typically reach|20% of suppliers|80% of the problem|50–60%/);
    assert.match(t, /Hypothetical example/);
    assert.match(t, /not a law/);
    const rows = [...t.matchAll(/<tr><td>(Consumer demand|Retailer orders|Distributor orders)<\/td>(.*?)<\/tr>/g)]
        .map(m => [...m[2].matchAll(/<td>([^<]*)<\/td>/g)].map(c => c[1]));
    const series = rows.map(r => r.slice(0, 4).map(x => Number(x.replace(/,/g, ''))));
    assert.equal(bullwhipRatio(series[0], series[1]), 3.25);
    assert.equal(bullwhipRatio(series[0], series[2]), 9.25);
    assert.deepEqual([rows[1][4], rows[2][4]], ['3.25', '9.25']);
    jsonLd(t);
});

test('supplier metrics article: the $184 million figure and unsupported benchmarks are gone, and the title makes no prediction claim', () => {
    const t = read('supplier-performance-metrics.html');
    assert.doesNotMatch(t, /184 million|\$184|99\.5%|supplyhive|scribd|60-90 days|That Predict Resilience|directly correlate/);
    assert.match(t, /editorial selection, not a validated index/);
    assert.doesNotMatch(read('blog.html'), /That Predict Resilience/);
    jsonLd(t);
});

test('job titles article: pay and demand figures come with their official source and scope', () => {
    const t = read('supply-chain-job-titles.html');
    assert.doesNotMatch(t, /Employers prioritize|5-10x|1,500 roles|decade faster|\$30,000|\$140,000|20-40%/);
    assert.match(t, /\$82,320 for logisticians in May 2025/);
    assert.match(t, /bls\.gov\/ooh\/business-and-financial\/logisticians\.htm/);
    assert.match(t, /one occupation in one country/);
    jsonLd(t);
});

test('calculator: every FAQ in the structured data is shown on the page with the same words; flat orders are not praised', () => {
    const ld = jsonLd(read('bullwhip-effect-calculator.html')).find(x => x['@type'] === 'FAQPage').mainEntity;
    const src = read('src/bullwhip-effect-calculator.js');
    // The page renders this array as its visible FAQ
    const start = src.indexOf('const FAQ = [') + 'const FAQ = '.length;
    const visible = new Function(`return ${src.slice(start, src.indexOf('];', start) + 1)};`)();
    assert.deepEqual(visible.map(f => [f.q, f.a]), ld.map(x => [x.name, x.acceptedAnswer.text]));
    assert.ok(src.includes('FAQ.map('));
    assert.match(src, /ratio === 0\) return \{ label: 'ORDERS UNCHANGED'/);
    assert.doesNotMatch(src, /EFFICIENT'|safe thresholds/);
});

test('llms.txt and homepage: no exam-preparation, case-study or learning-efficacy claims', () => {
    const t = read('public/llms.txt');
    assert.doesNotMatch(t, /CSCP-aligned|designed specifically for|core APICS|35–50%|Real case studies|real case studies|19\.3 trillion|by 40%|8\.8 billion|NVIDIA|Resilience Score|Capsim|Kinaxis SCM Game/);
    const home = read('index.html');
    assert.doesNotMatch(home, /theory to mastery|Better than a textbook|second one\.|into a real job|just like the real world|Learn what actually works|amplify through the network/);
});
