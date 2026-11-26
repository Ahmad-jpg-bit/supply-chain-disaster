# Release record — accuracy corrections (learner-facing material and public copy)

Base: the trust and conversion release (`dpl_4PoFWUcSAF6ZUF1nxrGuCCAghTHk`, `ea41d9b`), preserved on
`origin/feat/trust-conversion` (`c5b0c11`). Branch `feat/accuracy-corrections`.
No findings file was attached to the brief; the audit below was done against the engine and the sources cited.

## Deployment

| | |
|---|---|
| First deploy (corrections) | `dpl_GGUEfqgTVY47LA3ztFEiG2m2vMbX`, commit `36f0310`, 2026-11-25 22:14:53 PKT |
| Second deploy (CSCP claims) — **currently live** | `dpl_8s2tRAUiCymcUqcwipCiM6137nUZ`, commit `b8faa04`, 2026-11-25 22:32:52 PKT (17:32:52 UTC) |
| Rollback (immediately preceding) | `dpl_GGUEfqgTVY47LA3ztFEiG2m2vMbX` |
| Rollback to before any accuracy change | `dpl_4PoFWUcSAF6ZUF1nxrGuCCAghTHk` (`https://supply-chain-game-fapewskm9-ahmad-fs-projects.vercel.app`) |

Saves, earned badges and purchases are unaffected. Older saved reports keep the numbers they recorded; they are read
with the new averaging rules.

## Findings and fixes

| # | Finding (old) | Fix | Where |
|---|---|---|---|
| 1 | Bullwhip ratio used `variance(demand) \|\| 1`: constant demand produced a made-up number (or 1.0) | Undefined (`null`, shown "—") | `logic/bullwhip.js`, engine, dashboard, insight, calculator |
| 2 | Ratio 0 (orders never changed, including ordering nothing) praised as "excellent buffering", "Orders track demand closely", "Strong demand smoothing" | Neutral "orders did not change"; the ratio is never praised on its own | dashboard, live preview, report |
| 3 | Insight averaged the ratio without zeros (sample: 9.68) while the narrative included them (4.84) | One rule: zeros count, undefined excluded | `logic/report-content.js`, report screen/PDF |
| 4 | Bullwhip Tamer badge earned with constant or zero orders | Requires orders that varied and a defined ratio below 1.5; earned badges kept | `logic/achievements.js` |
| 5 | Service level = sales ÷ (sales + missed): units served late counted as served; plain mean across unequal quarters | On-time share of each quarter's new demand (waiting units served first), weighted by demand | `logic/service-level.js`, engine, report |
| 6 | Unmet demand called "lost revenue", "lost" | Described as delayed (backlog), which is how the engine works | report, in-game insight |
| 7 | "Optimal order" / "ideal solution path" | "Benchmark": a simple order-up-to reference rule that ignores backlog and longer lead times | report, PDF, sample dialog |
| 8 | MAPE card/recall: "20% MAPE = 1 in 5 units excess or stockout", "miss rate… how often" | Typical size of the miss as % of actual; worked example | `cscp-definitions.js`, `recall-questions.js` |
| 9 | ROP card: safety stock "held above the ROP" | Safety stock is part of the reorder point; inventory position; worked example 100×10 + 1.65×30 ≈ 1,050 | same |
| 10 | Bullwhip card: "first described by P&G… modelled by Hau Lee at Stanford", "one of the most tested" | Forrester; P&G naming; Lee, Padmanabhan & Whang (1997) | same |
| 11 | Other cards: exam-frequency guarantees, "85% vs 15%", "35–50% higher", 1-10-100 as a ratio, "$3 billion" Note 7 | Removed or labelled as rules of thumb | same |
| 12 | Guide: "prepared for senior supply chain leadership roles"; "Mastery" labels | Simulation concept score; not a professional assessment | guide, report, certificate |
| 13 | Certificate silent about status | "Not an ASCM/APICS credential" | certificate |
| 14 | CSCP "three domains" (SCD/SCPE/SCIBP) mapping, "exam-ready", "real exam concepts/formulas", "50,000 holders, 8–12% growth", "only … maps directly" | ASCM's current content (v5.0) has eight modules; cards show a topic; copy says not mapped, not exam prep, not affiliated | cards, homepage + FAQ JSON-LD, `llms.txt`, RSS, pricing, /play |
| 15 | `llms.txt`: bullwhip "5% → 40%+" and "$300 billion"; "industry benchmark" 2.0; inconsistent safety-stock example; "Developer: NexTrack Systems" | Sourced text; consistent example; maker named as on /about | `public/llms.txt` |
| 16 | Talent-gap article: "2.5 hours of exactly that: real … decisions" | "a simulation for practising exactly that" | article |
| 17 | Bullwhip calculator: "$300 billion", "13–25%", "four times", thresholds as standards, ratio forced to 1 for constant demand | Removed; bands labelled a rule of thumb; ratio undefined | calculator page, JSON-LD, script |
| 18 | Homepage example: Q2 mixed carried-over and new demand | Separate columns; 674 + 1,588 − 972 = 1,290 | homepage, generator, test |

Already resolved before this release: the refund wording conflict; the 40%+ and completion-time claims on the homepage
and About page (trust release).

## Examples

**Lesson (free Chapter 1 card).** Before: "A 20% MAPE means 1 in 5 units is either excess stock … or a stockout" and
"Think of MAPE as your 'miss rate'". After: "A 20% MAPE means your forecasts missed actual demand by about 20% on
average, in either direction … MAPE gives the size of the typical miss, not how often you were wrong"; example:
forecasts 900 and 1,100 against 1,000 and 1,000 → MAPE 10%.

**Report (sample run, seed 20261121, Q5).** Inputs: 954 units of new demand, 1,447 units already waiting, 875 received
and sold. Old: 875 ÷ (875 + 79 missed) = **91.7%** service. New: max(0, 875 − 1,447) = 0 on-time units → **0.0%**; the
backlog grew to 1,526. Ratios per chapter 0.00 (constant 1,000-unit orders) and 9.68 → average **4.84** (the old
insight said 9.68).

## Unresolved — evidence still needed

| Key / page | Claim | Needed |
|---|---|---|
| `tools-pSEO/pages/bullwhip-effect-calculator.js` (tools.supplychaindisaster.com, separate project) | Same unsupported calculator claims | Apply the same edits and deploy that project |
| Next.js fork (play.supplychaindisaster.com) | Its own concept cards/CSCP wording not audited | Audit that repository |
| `src/data/chapters.js` `realWorldExample`, `scenarios-expanded.js` outcome figures | Real-company figures (e.g. Zara cycle times) | A source per figure |
| `public/llms.txt` competitor table "Real case studies" and unverified competitor columns | Comparative claims | Vendor pages, dated |
| Homepage "Why this works" copy and other blog statistics | Outcome claims not re-audited here (see `docs/content-audit/blog-corrections.md`) | Sources or removal |
| `bullwhip-effect-calculator.html` JSON-LD | One FAQ entry (difference vs demand variability) is not visible on the page | Show it on the page or drop it |
| `scripts/blog` articles on CSCP careers (`supply-chain-job-titles.html`) | "Employers prioritize APICS CSCP certifications" | A hiring-data source |
| Engine ordering benchmark | Ignores backlog and longer lead times (now disclosed) | A rules decision if it should include them |

Sources used: Lee, Padmanabhan & Whang, MIT Sloan Management Review (1997); ASCM 2026 CSCP module content outline and
2024 CSCP brochure. The eight-module structure was confirmed from web search results citing the ASCM material; text
could not be extracted from the ASCM PDF itself.

Also open, flagged in earlier releases: the NextTrack Systems relationship is unverified (removed from `llms.txt`; legal
pages' JSON-LD and addresses still use nexttracksystems.com); the Lemon Squeezy API key has expired.

## Verification

- `npm test`: 300 pass at `b8faa04`; production build clean.
- Built output (`dist`): no "2.5 hours", "300 billion", "40%+", "1 in 5 units" or "fluctuated four times"; JSON-LD
  parses on the calculator, homepage, About and talent-gap pages.
- Fixture-based (local dev server, entitlement fixture; not production): paid report PDF, guide PDF, debrief screen
  (average ratio 4.84), live order preview (constant orders "0.00× orders unchanged", neutral; 2,600-unit order
  "72.22× severe"). The `#bullwhip-ratio-display` card was not in the rendered DOM; its logic is covered by unit tests.
- Production (`dpl_8s2tRAUiCymcUqcwipCiM6137nUZ`, www, analytics blocked and stats opted out): public copy by curl;
  checkout availability reports Core live at $7.99; free Chapter 1 completed with the new MAPE card; sample report from
  the homepage and /play (on-time 25.1%, ratio 4.84); saved-campaign resume from both; free replay and same-conditions
  replay at 375 px. The checkout button was not clicked in this release and no charge was made.
