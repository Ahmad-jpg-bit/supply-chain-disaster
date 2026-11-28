// Real-company statements in the game: sourced or labelled illustrative; invented game inputs are not pinned on real firms.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHAPTERS } from '../src/data/chapters.js';
import { EXPANSION_CHAPTERS } from '../src/data/expansion-chapters.js';
import { CHAPTER_SCENARIOS } from '../src/data/scenarios-expanded.js';
import { EXPANSION_CHAPTER_SCENARIOS } from '../src/data/expansion-scenarios.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const chapters = [...CHAPTERS, ...EXPANSION_CHAPTERS];
const NAMED = /\b(NVIDIA|Apple|Samsung|TSMC|Kimberly-Clark|Pfizer|Moderna|McKesson|Roche|Zara|Toyota|Procter|Unilever|Nestl|Walmart|Amazon|Coca-Cola|Fairphone|Patagonia|AstraZeneca|Ranbaxy|Baxter|Maersk|Ever Given|Tylenol|Costco|Home Depot|Target|Fanuc|Resilinc|Crisp|Foxlink|Llamasoft|TradeLens|Hapag|Samsara|Kinpo|HSBC|Guardian|LinkedIn|Twitter)\b/;

test('every chapter example that names a real company or event carries a source link; the rest name none', () => {
    for (const c of chapters) {
        for (const [industry, text] of Object.entries(c.realWorldExample)) {
            const source = c.realWorldSource?.[industry];
            if (source) {
                assert.match(source.url, /^https:\/\//, `${c.id}.${industry}`);
                assert.ok(source.label.length > 10, `${c.id}.${industry} label`);
            } else {
                assert.doesNotMatch(text, NAMED, `${c.id}.${industry} names a company without a source`);
                assert.doesNotMatch(text, /\d/, `${c.id}.${industry} is illustrative, so it states no figures`);
            }
        }
    }
});

test('chapter descriptions and key points state no unsupported multipliers or percentages', () => {
    for (const c of chapters) {
        const text = [c.description, ...c.keyPoints].join(' ');
        assert.doesNotMatch(text, /\d+ ?%|\d+x\b|within 24 hours|double shipping costs/i, c.id);
    }
});

test('scenario briefings do not attach invented facts to real companies, and the corrected facts stay corrected', () => {
    const all = JSON.stringify([...Object.values(CHAPTER_SCENARIOS), ...Object.values(EXPANSION_CHAPTER_SCENARIOS)]);
    assert.doesNotMatch(all, NAMED);
    assert.doesNotMatch(all, /Section 232|Chapter 11|historically precedes|country-specific REACH|Eco-Design Regulation label/);
    assert.match(read('src/dashboard.js'), /Fictional scenario: the companies, events and figures are invented game inputs\./);
    assert.match(read('src/ui/concept-card.js'), /Illustrative Example/);
});
