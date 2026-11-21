/**
 * The Sample report's content, separated from the DOM so tests can pin it.
 * Data: src/data/sample-report.json (scripts/make-sample-report.mjs).
 */

import sample from '../data/sample-report.json' with { type: 'json' };
import { buildInsights } from './report-content.js';

export function sampleExcerpt(data = sample) {
    const { report, overall } = data;
    const chapter = report.chapters.find(c => c.chapter === 2) || report.chapters[report.chapters.length - 1];
    const quarters = report.quarters.filter(q => q.quarter >= 4);
    const insight = buildInsights(report, overall).find(i => /bullwhip/i.test(i.headline)) || buildInsights(report, overall)[0] || null;
    return { chapter, quarters, insight, policy: data.policy, seed: data.seed };
}

