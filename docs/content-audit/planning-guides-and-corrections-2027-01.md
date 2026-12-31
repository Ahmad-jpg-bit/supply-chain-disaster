# Planning guides and article corrections, 31 December 2026

Baseline: `a3d6808` (release `3d51836`). Branch: `content/forecasting-seasonal-spares-2027-01`.

## New articles

| Page | Job |
|---|---|
| `/demand-forecasting-small-business` | Repair the history, test four methods, separate error from bias, turn the result into an order |
| `/seasonal-inventory-planning` | A purchase that can be made only once: quantity, cash, leftovers, order date |
| `/spare-parts-inventory-management` | Rare demand: importance, lead time, availability, repairable parts, vans |

All three are desk research. Examples are invented and pinned in `tests/planning-guides.test.mjs`. No product was tested and no specialist has reviewed them. The spare parts page says so to the reader.

## Corrections

90 before/after changes: adaptive inventory (30), data literacy (25), JIT risk (22), collaboration costs (13). Main ones:

| Page | Was | Now |
|---|---|---|
| `/adaptive-inventory-policies` | Code did not parse. Risk score multiplied the service level, which hit its cap at a score of about 8.4. Reorder logic ignored stock on order | Risk changes the expected lead time and its variation. Same formula as the reorder point guide. 515 and 1,001 units; reorder points 2,515 and 3,601 |
| `/predictive-analytics-jit-risk` | Random train/test split, undefined key, unsupported downtime and warning figures | Split by date with a gap, unsupported figures removed |
| `/supply-chain-data-literacy` | 4 late of 6 called 67% on time. 12 weeks said to show seasons. Formulas did not fit the export | 33%. 12 weeks shows recent variation only. Layout and formulas match |
| `/collaboration-costs-supply-chains` | Unsourced 23% case and 8–15% saving. One dead source | Removed. A labelled hypothetical example (132 to 99 units) replaces the case |

Added to the approved text of `/adaptive-inventory-policies`, as the owner asked: the 95% service level is stated as an assumption, the two kinds of variation are explained, and the page says that the method is simplified, is no guarantee and has had no specialist review. Wording that still described risk multipliers was aligned with the new method.

**False claims about this site** (hazard intelligence, supplier visibility, alerts) removed from `/jit-vulnerability-framework`, `/predictive-risk-complex-adaptive-systems` and, found during this work, `/digital-automation-supply-chain`. These pages were not otherwise reviewed, so their dates are unchanged.

## Checks and limits

- Safety stock formula: checked by hand, against the reorder point guide, and by simulation. Coverage 94.9% and 94.8% with normal lead times, 94.1% and 93.9% with skewed ones, for a 95% target.
- Published Python ran on Python 3.14, pandas 3.0, Prophet 1.6 and LightGBM 4.7. Python 3.9, which the pages used to name, was not tested, and the pages now say which versions were.
- Spreadsheet formulas ran in HyperFormula 2.7.1, not in Excel.
- Vendor pages were read on 31 December 2026. Recheck prices by the end of March 2027.

## Open

- Specialist review: safety stock method, spare parts sections on quantity and the expensive part.
- Visible backticks in code on `/jit-vulnerability-framework`, `/predictive-risk-complex-adaptive-systems` and `/digital-supply-chain-risk-management`.
- Two pages list this site's homepage among their sources: `/digital-supply-chain-risk-management`, `/scres-strategies-redundancy`.
- Unsourced 57%, 90% and Fowler statements on `/supply-chain-data-literacy-signs`, `/information-technology-supply-chain` and `/supply-chain-talent-gap`.
- The site-wide vendor disclosure question is unchanged.

## Release record

- Released 31 December 2026, 23:29 Pakistan time, with the site owner's approval. Commit `24ced46`, deployment `dpl_A9d7mgRuuG9QLkLoZUScuKCCVn2Z`, branch `content/forecasting-seasonal-spares-2027-01` (not merged to `master`). This branch is now the source of the live www site.
- Rollback: `dpl_B8vN9vDGuNZRYC63QWuEZYTqNUAx`.
- Before release: 377 of 377 tests, production build, 3,574 internal links on 113 pages with none broken.
- Checked live: 112 of 113 built pages match the live copy (one old URL redirects, as before); sitemap 103 URLs; all links on the seven articles work; twelve changed pages checked at 375 and 1280 pixels; game page, checkout, cloud-save and statistics services respond.
