# Release record — remaining accuracy findings (2026-11-29)

**Checklist file:** `SupplyChainDisaster-accuracy-corrections.md` could not be read (searched the user folders, session
folders and drive D:). This reconciles the 18 findings of the previous record and the items named in the request. It is
not a reconciliation against the attached brief.

## Deployments

| Project (domain) | Live now | Rollback (immediately preceding) | Source |
|---|---|---|---|
| supply-chain-game (www) | `dpl_42pXwXkiNAnXx5xMhXrvz71KbhmA` (2026-11-29 08:48 PKT) | `dpl_HMvtjh6VYMrdyMmZbZU5m8qNThjR`; before this work `dpl_8s2tRAUiCymcUqcwipCiM6137nUZ` | `origin/feat/accuracy-followup`, commit `d228070` |
| supply-chain-disaster-tools (tools) | `dpl_3pxLNS8Bwu3nVx8puwGMGmZwxJBm` | `dpl_GjeBA2dm24WzP77tkizisPvHasc` | same branch, `tools-pSEO/`, commit `101ce97` |
| scd-game (play) | `dpl_EYfbCDeVZahNzz9dzkgo5cDTF9jv` | `dpl_Bsy99j2LeFpBJsD3ruCFjPgNoa5H` | repo `supplychaindisaster-next`: previous live source + commit `914690e` on `origin/fix/accuracy-content` |

The previous branch was pushed: `origin/feat/accuracy-corrections` = `62b94b1` (contains `b8faa04`).

**Play is not reproducible from git.** Its previous live source (all 170 files matched `D:\supplychaindisaster-next` by
SHA-1) included uncommitted changes made earlier (payments, links, industry difficulty). Those still exist only in that
folder. This release added content edits there and committed only those edits, on top of `HEAD`.

## Service-level evidence

`engine.js` `processTurn`: `sales = min(inventory, demand + backlog)`; `backlog = demand + backlog − sales`;
`missedSales = max(0, demand − inventory)`. No order or demand cohort is tracked: **aggregate units only**. The shortage
figure compares new demand with all stock, so it does not allocate oldest-first either. The game's help text says waiting
customers are served first; the engine neither enforces nor contradicts that in its totals.

The report now says "On-time service (waiting orders first)" and that it is the lowest on-time share the totals allow.
Zero new demand → "—". Older saves are recalculated from saved turns (`backlog + sales − demand` gives the waiting
units); without enough history they show "—"; the old number is kept in `legacy…` fields. Tests:
`tests/service-level.test.mjs`.

## Reconciliation

| Finding | Status | Where / test |
|---|---|---|
| Previous 1–4: bullwhip ratio, zero ratio, averaging, badge | Fixed (previous release); calculator zero-ratio "efficient" label was **still present**, fixed now | `/bullwhip-effect-calculator`, `tests/article-claims.test.mjs` |
| 5–6: service level; "lost" sales | Label corrected; two quarter cards still said lost/missed revenue, fixed | `tests/service-level.test.mjs` |
| 7: benchmark | Fixed earlier; retained. New: no deviation % against a 0 benchmark (was "+0.0%") | paid PDF, same test |
| 8–11: concept cards | Fixed on www earlier; **were still present on play**, fixed | play `/levels`, level data |
| 12–13: guide, certificate | Fixed earlier | `tests/accuracy-corrections.test.mjs` |
| 14: CSCP claims | **Were still present** in `llms.txt`, blog meta, broadcast email template and play; fixed | `tests/article-claims.test.mjs`, play pages |
| 15: `llms.txt` | Further fixes: scenario table, decision list, competitor table, article statistics | `/llms.txt` |
| 16–18: talent-gap, calculator, worked example | Fixed earlier | existing tests |
| Six Sigma 320% and Pareto shares | Fixed: labelled hypothetical calculation (3.25, 9.25) | `/six-sigma-kaizen-supply-chain` |
| $184m statistic | Removed. Secondary reporting: Interos vendor survey, April–May 2021, 900 procurement and IT-security decision makers at companies over $1bn revenue, self-reported average annual lost revenue; not "manufacturers". Interos and press pages refused access | `/supplier-performance-metrics` |
| Other supplier-metric claims | Removed (99.5% was automotive on the cited page; unsupported benchmarks) | same |
| Chapter real-world examples | 10 sourced, 20 labelled illustrative with no company or figure | concept card, guide, `tests/game-facts.test.mjs` |
| Scenario named-company figures | Invented facts removed from real firms; legal wording corrected; fictional label on briefings | `/play`, same test |
| `llms.txt` competitor comparison | Table removed; two dated vendor descriptions kept | `/llms.txt` |
| Job-titles hiring claim | Fixed: article rewritten around one BLS figure | `/supply-chain-job-titles` |
| Homepage efficacy claims | Fixed | `/` |
| Calculator FAQ structured data | Fixed: all five visible, same words | `/bullwhip-effect-calculator` |
| `#bullwhip-ratio-display` | **Unused**: `renderGameState` clears `.main-view`, removing the Analytics tab and card at the first render. Not in any play state on www. Code left in place | `src/dashboard.js` |
| Tools calculator | Fixed (ratio 1 for constant demand, "perfectly efficient", thresholds as standards) | tools `/bullwhip-effect-calculator/` |
| Tools "LIVE 2026 DATA" and data-source attribution | Fixed: stated as static estimates | tools `/` and lane pages |

## Subdomains

- **tools** — public: `/`, `/lead-time-calculator`, `/bullwhip-effect-calculator`, 1,027 lane pages, sitemap. Linked from
  www homepage, nav and footer. Owner: `tools-pSEO/` in this repo (Vercel project not connected to git).
- **play** — public: `/` → `/levels`, `/pricing`, `/play/[level]/[chapter]`, `/login`, `/purchase/success`, legal pages,
  sitemap. No www page links to it; only the paused broadcast email template (`api/unsubscribe.js`). Owner:
  `supplychaindisaster-next`. Its pricing ($19.99 / $49.99) differs from www and was not changed.

## Sources and how far each was checked

Read directly: [Lee et al.](https://sloanreview.mit.edu/article/the-bullwhip-effect-in-supply-chains),
[Samsung Q1 2021](https://news.samsung.com/global/samsung-electronics-announces-first-quarter-2021-results),
[University of Gothenburg](https://gu.se/en/news/the-cost-of-the-suez-canal-blockage),
[FDA testimony 2017](https://www.fda.gov/news-events/congressional-testimony/examining-hhs-public-health-preparedness-and-response-2017-hurricane-season-10242017),
[HHS-OIG Ranbaxy](https://oig.hhs.gov/fraud/enforcement/generic-drug-manufacturer-ranbaxy-pleads-guilty-and-agrees-to-pay-500-million-to-resolve-false-claims-allegations-cgmp-violations-and-false-statements-to-the-fda),
[AHA News](https://www.aha.org/news/headline/2020-08-17-hhs-awards-mckesson-contract-distribute-covid-19-vaccine),
[melamine, EHP](https://pmc.ncbi.nlm.nih.gov/articles/PMC2799451/),
[FDA history](https://www.fda.gov/about-fda/histories-product-regulation/promoting-safe-effective-drugs-100-years),
[MarineLink](https://www.marinelink.com/news/maersk-diverts-vessels-red-sea-510583) (trade press, not Maersk),
[ISM](https://www.ism.ws/logistics/supplier-evaluation/),
[QSTRAT](https://qstrat.com/supplier-performance-management-checklist/),
[Ivalua](https://www.ivalua.com/blog/supplier-performance-management/).

Search excerpts only — open once to confirm:
[Samsung Note7 cause](https://news.samsung.com/global/samsung-electronics-announces-cause-of-galaxy-note7-incidents-in-press-conference)
(page confirms the announcement; the "batteries" wording was seen only in the excerpt),
[BLS logisticians](https://www.bls.gov/ooh/business-and-financial/logisticians.htm) (refuses automated requests).

## Verification

- `npm test` 317 pass at `d228070`; www, tools and play builds succeed (play also type-checks).
- Live (www, tools, play): page text and structured data; checkout availability; free Chapter 1; sample report from `/`
  and `/play`; saved-campaign resume; tools calculator with constant demand.
- Fixture or local only: paid report PDF and debrief screen (including an old record without history), sourced concept
  card, www calculator interaction, play build with placeholder service values.
- Not done: no charge or checkout click; no play level played through; no play sign-in or purchase.

## Still open

| Page or key | Needed |
|---|---|
| The attached brief | The file, to reconcile against it |
| play scenario text (120 scenarios) and `insightBody` | Fact audit; same kinds of claims were found on www |
| `supply-chain-job-titles-dead-end.html` | Salary and hiring figures need sources |
| `automotive-supply-chain-resilience.html` | Cited statistics not re-checked against the sources |
| `excel-…`, other blog statistics | See `docs/content-audit/blog-corrections.md` |
| tools lane pages and `/lead-time-calculator` | Sources for rates, transit times, surcharges, CBAM intensities |
| tools `next@14.2.5` | npm reports a security vulnerability; upgrade separately |
| Report "Stockouts" and the in-game shortage figure | Compare new demand with all stock, ignoring waiting orders; a rules decision |
| Legal operator identity (NextTrack Systems) | Owner confirmation |
| Lemon Squeezy API key | Expired |
