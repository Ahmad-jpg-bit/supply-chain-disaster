# Older pages: code marks and unsourced figures

Baseline `b067552`. Sources read on 31 December 2026.

## Code marks

| Page | Change |
|---|---|
| `/predictive-risk-complex-adaptive-systems` | Ten code blocks rebuilt with line breaks |
| `/digital-supply-chain-risk-management` | Code, sample data and formula rebuilt; scoring rubrics, weights and alert levels are now lists |
| `/jit-vulnerability-framework` | Two formulas set as code |
| Six other pages with stray backslashes (`\$`, `\_`) | Backslashes removed. Two source links were affected and now open |

Changes in the predictive risk code beyond layout, needed for it to do what the page says:

- `*` signs lost in two formulas are back. `main.py` now imports `datetime`. Suppliers now carry `latitude` and `longitude`, which the hazard check reads. `scipy` is in the install line because PageRank needs it.
- Links run from supplier to customer, so the old code counted a node's suppliers, not the nodes that depend on it. In a test network it ranked the final factory second. It now uses `out_degree` and a reversed network for PageRank.
- Test 2 created a mock hazard but never used it. It now does.

The code was taken from the page and run on Python 3.14 with invented suppliers and a stand-in for the weather service. The real weather service was not called.

## Figures

| Figure | Result |
|---|---|
| 90% lack talent (three pages) | Real. Now cites McKinsey 2024 |
| 48% struggle to fill roles | Real. Now cites Deloitte 2025 |
| 80% of retailers have dashboards | Replaced: 79% of respondents, McKinsey 2023 |
| 53% rate master data adequate | Replaced: "just over half", McKinsey 2022. The cited page credits McKinsey, but the McKinsey pages read do not show 53% |
| 35.1 inventory reading | Kept, new source. The old link opens a home page. The researchers credit holiday sales, not a return to just-in-time |
| 57% cite visibility (two pages) | Removed. **Both cited pages do state it, but neither names the survey.** The earlier correction review said that it was not on the Procurement Tactics page. That was wrong; the removal stands because no original was found |
| 80% lack digital skills | Removed. The cited page names no survey and gives two meanings |
| 76%, 96%, 55.6% | Removed. Not on the cited pages |
| 80% of delays, 48% on-time gain, 89% faster, 12 days, 48-72 hours, 15-30%, 15% and 25-40% variance, 38%/25%, 62%, ADEC USA, Karyl Fowler | Removed. No source given or found |

Also corrected: 63% (WTW) and one in three (Xeneta) now say who was surveyed, 45% (Achilles) is described as a Gartner forecast, and the 2,971-firm study is described by what it did.

The predictive risk page still named this site as a hazard data source in its prerequisites. Removed.

## Vulnerability score

The old formula was `(Buffer_Days × Daily_Consumption) / (Lead_Time × Variance_Coefficient)`. It divided units by days, so the same risk scored 7.5 at 10 units a day and 75 at 100. The new one is `Buffer_Days / (Lead_Time × Variance_Coefficient)`: buffer divided by the standard deviation of lead time, both in days. Two instructions that treated a high score as high risk are reversed, and the page now says that the limits are starting points. One in six is the normal-distribution share beyond one standard deviation (15.9%). No specialist has reviewed the method.

## Open

- The Columbus Global page (431%, 22%, 54%) refuses automated requests and was not checked.

## Release record

- Released 1 January 2027, 00:04 Pakistan time, with the site owner's approval. Commit `3f30ae9`, deployment `dpl_G1Wn8coxeBom5qeiQCCaev4f3F3G`, branch `content/older-page-fixes-2027-01` (not merged to `master`). This branch is now the source of the live www site.
- Rollback: `dpl_A9d7mgRuuG9QLkLoZUScuKCCVn2Z`.
- Before release: 380 of 380 tests and a production build. Live: 112 of 113 built pages match (one old URL redirects, as before), sitemap matches, eight pages checked at two widths, game page, checkout, cloud-save and statistics services respond.

## Second release: Step 9 and source lists

- `Optimal_Buffer_Days` on `/jit-vulnerability-framework` multiplied a probability by a cost ratio, so its result was not a number of days. It is replaced by a day-by-day comparison: add a day of buffer while the stoppages it prevents cost more than holding it. The invented example gives three days, and a test confirms that no buffer from 0 to 6 days costs less. No specialist has reviewed it.
- This site's homepage is removed from the source lists of `/bayesian-inference-vs-traditional`, `/cybersecurity-vs-financial-risk`, `/digital-automation-supply-chain`, `/scres-strategies-redundancy` and `/supply-chain-decision-making-framework`. A test keeps it out. Dates are unchanged for this edit.
- Released 2 January 2027, 14:04 Pakistan time, with the site owner's approval. Commit `0aa5de9`, deployment `dpl_CD4z6EtXX75abdns7UGh8szppEJ7`, rollback `dpl_G1Wn8coxeBom5qeiQCCaev4f3F3G`. 382 of 382 tests. Live: 112 of 113 built pages match (one old URL redirects, as before), sitemap matches, eleven pages checked at two widths.
