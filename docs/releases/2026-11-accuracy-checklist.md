# Release record — accuracy checklist of 23 November 2026 (completed 2026-11-29)

Checklist: `SupplyChainDisaster-accuracy-corrections.md`. It extends `2026-11-accuracy-followup.md`, whose statement that
the file could not be read was my search error (it was in `D:\Users\…\Downloads`, below the depth searched).

**Verdict:** every checklist item is corrected or was already correct on www, with two partial items (shared calculation;
wider article statistics) listed under "Unresolved".

## Promotions

| # | Domain | Commit (branch) | Deployment | Promoted (PKT) | Immediate rollback |
|---|---|---|---|---|---|
| 1 | play | `787d2cc` (`release/play-production-2026-11`) | `dpl_A8ZCx4ro64euWoFNbo1QXBWLsKS5` | 09:53 | `dpl_EYfbCDeVZahNzz9dzkgo5cDTF9jv` |
| 2 | tools | `c90bcc0` (`feat/accuracy-followup`) | `dpl_6KaQUPDeq95ResyQ8tHEGzfWvXmT` | 09:58 | `dpl_3pxLNS8Bwu3nVx8puwGMGmZwxJBm` |
| 3 | www | `c90bcc0` | `dpl_FQ2rHWWUKvmEKDoSVm8W9FPv2MdH` | 10:00 | `dpl_42pXwXkiNAnXx5xMhXrvz71KbhmA` (before this pass) |
| 4 | www | `5807f7a` | `dpl_H9cNp8t7SApZGNvmWKZ2LSVy2Tpo` | 10:03 | `dpl_FQ2r…` |
| 5 | www **(live)** | `9573c93` | `dpl_2eiSHxJhyghN2awvs9f8Woyx6T4v` | 10:51 | `dpl_H9cN…` |

Each candidate was checked through `vercel curl` before promotion.

## Play source

Baseline `dpl_EYfb…` matched the local folder on all 170 uploaded files. Local edits not in that deployment: none.
Payment diff and the 34 previously local commits (pushed with `fix/accuracy-content`; private repository) were scanned
for credential patterns: no matches. The production source is committed
(`8ada340`, `491cfa3`); a fresh clone matched all 118 tracked deployed files (line endings aside), type-checked and built.
Not committed: `android/` (ignored, unused by the web build), `next-env.d.ts`, `tsconfig.tsbuildinfo`.
**Deploy play only from `release/play-production-2026-11`**: `D:\supplychaindisaster-next` was left as it was and now
lacks `787d2cc`.

## Checklist, row by row

Environment: **P** production, **L** local build or dev server, **F** local entitlement fixture, **T** automated test
(`tests/checklist.test.mjs` unless named).

| Requirement | Status | Surface / source key | Evidence | Env |
|---|---|---|---|---|
| MAPE wording and 100/120 example | Fixed now | `cscp-definitions.demand_forecasting`; play level 1 | "If demand is 100 and you forecast 120, the absolute percentage error for that period is 20%. Whether you run short depends on stock and deliveries." | T, F, P bundle |
| Zero actual demand and handling | Fixed now | same card; `dashboard.js` forecast scoring | "A period with zero actual demand has no percentage error…; the game leaves such a quarter out" (`result.demand > 0`) | T, F |
| Remove "1 in 5", "miss rate" | Already correct on cards; email template fixed now | `api/recall-cron.js` | "every fifth unit" removed | T |
| Reorder point, 100 + 20 = 120, inventory position | Fixed now | `jit_safety_stock` | "…your reorder point is 120"; on hand + on order − backorders | T, F, P bundle |
| Normal assumption, cycle service level, quarterly vs continuous | Fixed now | same | "roughly normally distributed"; "This game works differently from continuous review: you decide one order each quarter" | T, F |
| Safety-stock formulas on calculators | Fixed now (an example said 157 units; correct is 495) | `/lead-time-calculator` | 10 × √10 → 52 units; 1.65 × 100 × 3 = 495; both questions now visible | P |
| Bullwhip: authors, Pampers, four causes | Already correct, reworded | `bullwhip_effect` | "Lee, Padmanabhan and Whang published an analysis of its causes in 1997" | T, F |
| Countermeasure per cause; no blanket cure | Fixed now | card; recall question; email template | "Order batching: make smaller, more frequent orders practical…" | T, P bundle |
| No exam predictions | Already correct | cards | no exam wording | T |
| Four quality-cost categories and inspection example | Fixed now | `quality_management` | "Inspection costs money now. A defect caught before shipment may avoid rework at the customer or a return." | T, F |
| Remove 1:10:100 and "always" | Fixed now (card, chapter points, "10x" outcome, play level 7) | `chapters.js`, scenarios, play | absent in cards, recall, play bundle | T, P |
| Recovery rates | Rates already removed; wording fixed now | `sustainability_circular` | "A repair may preserve a product's function. Recycling can recover some of its materials. Compare…" | T, F |
| RPO, physical stock separate | Fixed now | `global_crisis_management` | "a four-hour RPO allows for up to four hours of missing updates…"; "Physical stock lost… is a separate loss" | T, F, P play |
| Risk: likelihood or impact; calculable case | Fixed now | `risk_management` | (15% − 5%) × $200,000 = $20,000 | T, F |
| Freight depends on route, shipment, service; comparison | Fixed now | `logistics_transportation` | $3,000/4 days vs $2,300/7 days → $700 for 3 days | T, F |
| Nearshoring either direction; comparison | Fixed now (card, chapter 10, recall) | `multi_regional_networks` | ($44 − $40) × 10,000 = $40,000 | T, F |
| CSCP domains, exam readiness, unique-market claims | Already correct | homepage, `llms.txt`, metadata, cards | remaining mentions are disclaimers or reference links | L, P |
| Guide, certificate | Fixed now: guide still said "VP-level and above roles" | `digital-guide.js`, `certificate.js` | removed; certificate says it is not an ASCM/APICS credential | T, F |
| Translations | Not applicable | `src/i18n/locale.js` | game and pre-game are English only | L |
| One shared bullwhip calculation | **Partial** | game uses `logic/bullwhip.js` | calculators (www, tools) keep their own copies; live preview compares orders including the proposed one with demand so far, and says so | T, F, P |
| Insufficient history vs constant demand, exact sentence | Fixed now | dashboard preview, report screen and PDF, calculators | "Demand did not vary, so this ratio cannot be calculated." | T, F, P calculators |
| Zero ratio kept: [0,0,0,0] vs [90,110,90,110] | Already correct | `bullwhipRatio` | 0, "Orders did not change" | T, P calculators |
| Undefined excluded from summaries and new badges; earned kept | Already correct; reasons and legacy recalculation added | `report-content.js`, `achievements.js`, `upgradeRatios` | mean of [null, 0, 3] = 1.5 over 2; stored unlock survives | T |
| No tracking or buffering claims; service discussed separately | Already correct; badge text fixed | `bullwhip_tamer` | "…your order sizes varied, by less than 1.5 times as much as demand did" | T |
| Average does not mean every chapter; 1.5 is a game target | Fixed now | report insight and narrative | "in 1 of 2 measured chapters… An average does not show that every chapter amplified demand" | T, F, P sample |
| Count and denominator once | Fixed now | over-benchmark insight | "3 of 3 quarters with a benchmark above 0" (5 others: benchmark 0) | T, F |
| "Optimal" → benchmark / not demonstrated | Benchmark already; decision labels fixed now | report, guide, outcome screens | "Concept-aligned" | T, F |
| Recovery promises → "Check which shipments could arrive…" | Fixed now | report, turn card, chapter diagnosis | exact sentence | T, F |
| Service measure and label | Already correct (volume-weighted) | `service-level.js` | 10/10 then 0/90: product 10% (plain mean would be 50%); 10 waiting + 20 new, 15 sold: 25%; zero demand "—"; old saves recalculated or "—" | T, F, P sample |
| Pampers kept, no 5% → 40% | Already correct | homepage, About, `llms.txt` | absent | P |
| Time sentence; no completion time | Fixed now | homepage FAQ and JSON-LD, `llms.txt` | "Four quarterly decisions in the free chapter. A full campaign has 10 chapters." | P |
| Six Sigma illustration, Pareto | Already correct | `/six-sigma-kaizen-supply-chain` | labelled hypothetical, 3.25 and 9.25; "Count defects by cause" | T, P |
| $184m | Already omitted | `/supplier-performance-metrics` | Interos announcement refused access (403) | P |
| 60–90-day warning | Already removed | same | fresh production response has none | P |
| 98% first-pass yield | Fixed now | same | "An illustrative company policy might require 98%…; not an industry benchmark" | P |
| `llms.txt` exclusivity, price/TCO ranges, company savings | Already correct; calculator description fixed | `/llms.txt` | no longer says the lead-time tool computes safety stock | P |
| FAQ answers match structured data | Fixed now (9 pages differed) | all sitemap pages | 30 of 30 match | L, P |
| Historical / hypothetical / engine / observed | Fixed now: news feed and 2 crisis messages carried invented claims about real organisations; outcome screens unlabelled | `crisis-ticker.js`, `crisis-engine.js`, `dashboard.js` | fictional headlines; labels | T, P |
| Exact company figures retained | Traced | chapter examples | Suez: 6 days, March 2021 (Gothenburg); Ranbaxy: US$500m, May 2013 (HHS-OIG); melamine: ~294,000 cases, 6 deaths, China, to 1 Dec 2008 (EHP); Tylenol: 7 deaths, Chicago, 1982 (FDA) | L |
| Galaxy Note7 source | Fixed now | chapter 7 | [Samsung infographic](https://news.samsung.com/global/infographic-galaxy-note7-what-we-discovered), read | P bundle |
| Logistician pay | Already correct | `/supply-chain-job-titles` | US median annual wage, logisticians, $82,320, May 2025 ([BLS](https://www.bls.gov/ooh/business-and-financial/logisticians.htm), read) | P |
| Other salary claims | Fixed now | `…-dead-end` | Indeed figures could not be opened (bot check): removed; Inbound Logistics range kept with its limits | P |
| Other company and savings claims found by scan | Fixed now | 12 articles | e.g. "30% of supply chain activities" replaced by McKinsey 2025: 82% of respondents affected by tariffs | P |
| **Statistics elsewhere in articles** | **Unresolved** | about 50 pages contain percentages | not traced, for example the 44% inventory figure in the automotive articles | — |

## Paid and downloadable outputs (fixture, rendered and inspected)

All ten concept cards (no overflow or placeholders); report PDF (current, constant-demand, full 40-quarter campaign);
12-page guide; certificate. Defects fixed: certificate printed `[object Object]` for industry and the guide dropped its
examples; report pages carried two page numbers; score labels overlapped bars; chapters 9–10 printed "0/100" although they
are not scored; "all 10 chapters" now requires ten played chapters.

## Verification

- `npm test` 335 pass at `9573c93`; www and tools build; play type-checks and builds from a clean clone.
- The engine fixture changed only in two crisis message strings (8 + 5 occurrences).
- Production: 24 corrected routes on three domains; FAQ data on 30 pages; free Chapter 1 with save/resume to the debrief
  and learning card; sample report from `/` and `/play`; calculators; offer dialog at $7.99; checkout button requests the
  Core checkout (blocked before loading); free player locked out of Pharma; `/success` without payment grants nothing;
  invalid token refused. `npm run verify:offer` read the hosted checkout: US$7.99, one-time, variant 2278087.
- Not done: no purchase; purchase restore not exercised; play not played through, signed into or bought.

## Proposed gameplay changes (not made)

1. The shortage figure compares new demand with all stock, ignoring waiting orders.
2. The ordering benchmark ignores backlog and longer lead times.
3. Chapters 9–10 have no concept score, so mastery is "of 8".
4. The live ratio preview mixes the proposed order with past demand.
5. Copy says "5-page" report; a full campaign produces 8 pages.

## Wider audit coverage

- **Play, 120 scenario narratives:** pattern scan of all 10 level files (company names, quality-cost ratios,
  certification wording, recovery rates, legal references, RPO, years, absolutes); flagged passages for the first six
  categories reviewed and confirmed repeats fixed. Not done: reading every scenario, answer keys and arithmetic,
  insight text, the "always/guarantee" hits.
- **Tools data:** inspected home, both calculators, the lane template, compliance entries and the data file's risk, CBAM,
  duty, product and port tables. Fixed an out-of-date EUDR date
  ([Commission](https://trade.ec.europa.eu/access-to-markets/en/news/delay-until-december-2026-and-other-developments-implementation-eudr-regulation),
  search excerpt; the date is 30 December 2026, so re-check it). Not verified: freight rates, transit times, surcharges,
  duty averages, CBAM intensities and price, risk multipliers, other directive dates, 1,000+ lane pages individually.

## Tracked separately

| Item | State | Blocked a requested check? |
|---|---|---|
| Next.js advisory | `tools` on 14.2.5 warns at install; play not audited | No |
| Lemon Squeezy API key | Reported expired | Price and checkout checked without it; purchase restore, which uses the API, was not exercised |
| Operator identity | Owner to confirm | No |
| Disk | C: under 1 GB free; builds ran on D: | No |
