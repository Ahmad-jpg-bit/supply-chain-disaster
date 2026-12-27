# Inventory software and courses cluster: sources and implementation record

Branch `content/inventory-software-cluster-2026-12`, based on `95b5f2f` (`feat/accuracy-followup`, the committed production source). Research date: 2026-12-27. Release approved 2026-12-27; see `docs/releases/2026-12-inventory-software-cluster.md`.

## Articles

| URL | Topic | Primary search intent | Products or programmes |
|---|---|---|---|
| `/inventory-management-software-small-business` | Tools | Owner choosing an affordable system | inFlow, Cin7 Core, Fishbowl, Katana, NetSuite |
| `/inventory-management-software-small-manufacturers` | Tools | Maker linking materials, BOMs and stock | Katana, inFlow Manufacturing, Cin7 Core, Fishbowl Advanced, NetSuite |
| `/best-mrp-software-small-manufacturers` | Operations | Manufacturer who needs material and date planning | Katana, Cin7 Core, Fishbowl Advanced, NetSuite, inFlow Manufacturing |
| `/when-to-replace-excel-inventory-management` | Operations | Spreadsheet user deciding whether to switch | Mentions inFlow, Cin7, Katana |
| `/best-supply-chain-courses-certifications` | Career | Learner choosing a course or certification | 6 Coursera programmes, MITx MicroMasters, CSCP, CPIM, CLTD, APSM, CPSM |

Intent comes from the questions in the brief and the site's existing topics. No keyword tool was available, so search volume, difficulty and CPC were **not measured**.

## Facts and where they were read

"Browser" = page opened and read in a real browser. "Fetch" = text read through a fetch tool.

| Fact used | Source | How read |
|---|---|---|
| inFlow plan prices, users, locations, add-ons, 499 USD onboarding (optional on the lowest plan, required above) | inflowinventory.com/software-pricing-inflow | Browser |
| inFlow Manufacturing features; no MRP or scheduling described | inflowinventory.com/inflow-manufacturing | Browser |
| Cin7 Core prices, order and integration caps, MRP and add-on status | cin7.com/pricing (plan table) | Browser |
| Cin7 group onboarding "four weeks"; multi-level BOM; 14-day trial | cin7.com onboarding, BOM and pricing pages | Fetch / browser |
| Fishbowl prices, plan table, implementation package, no trial | fishbowl.ai/pricing | Browser |
| Fishbowl Inventory: single-level builds with add-on | fishbowl.ai/inventory-management-software | Browser |
| Katana Free and Advantage, 30 SKUs, 15-day window | katanamrp.com/pricing | Browser / fetch (FAQ text) |
| Katana Free plan, feature by feature: manufacturing, traceability, warehouse, scanning and purchasing included; AI replenishment and custom work not; Shopify is the only e-commerce connection | katanamrp.com/pricing (plan table and FAQ) | Browser |
| Katana lists separate setup services | katanamrp.com/implementation-overview | Browser |
| Katana priority-based MRP | katanamrp.com/features/manufacturing/mrp-software | Browser |
| NetSuite license structure, inventory included, MRP in Demand Planning module | netsuite.com inventory, MRP, manufacturing, SuiteSuccess pages | Browser |
| Coursera course hours, level, issuer, credit statements | Each programme page | Fetch |
| MITx workload, duration, audit track, 40+ programmes | ctl.mit.edu FAQ | Browser |
| CSCP, CPIM, CLTD exam prices; CSCP eligibility removed | ascm.org | Browser |
| CSCP content and learning-system change dates (2027) | ascm.org exam-details page | Browser |
| CPSM three exams; three or five years' experience; all-in cost ranges; 60 hours every three years | ismworld.org CPSM page (browser), certification handbook (PDF) | Browser / text extracted |
| APSM one exam, valid five years, not renewable, converts to CPSM | ismworld.org APSM page | Browser |
| ASCM maintenance: 75 points every five years | ascm.org certification maintenance | Browser |
| MITx 1,524.60 USD programme price, 6 to 13 hours a week, no listed prerequisites for the first course | learn.mit.edu | Browser |
| Cin7 point of sale is an add-on; complex production BOMs belong to an add-on | cin7.com/pricing (plan table) | Browser |
| Excel co-authoring rules; row limit | support.microsoft.com | Fetch |

## Conflicts found, and what the articles do

- **Fishbowl cloud manufacturing:** the product page describes a manufacturing add-on; the pricing table marks "AI Manufacturing" as coming soon. The article states both and tells readers to ask.
- **Fishbowl traceability and Xero:** the plan table includes lot, serial and expiry tracking from Growth, but the Scale card is the one that lists forward and backward traceability. The table lists Xero for Advanced; the FAQ mentions only QuickBooks there. The articles state both.
- **Katana implementation:** the pricing FAQ says included with Advantage; the services page lists fees. The article prints no fee and tells readers to get it in writing.
- **Coursera prices:** different amounts appeared on different connections, plus a temporary offer. No price is printed.
- **Coursera durations:** page headers and FAQs disagree. Listed course hours are used instead.
- **ISM fees:** individual fee documents disagree. The article prints the all-in range from ISM's CPSM page, attributed to ISM, and no APSM price.
- **Microsoft "Show Changes" retention:** could not be confirmed, so it is not mentioned.

## Commercial status

- Affiliate links live: **none**. Katana, inFlow and Coursera wait for programme approval and tracking URLs.
- To activate one: replace the `href`, set `data-link-kind="affiliate"` and `rel="noopener sponsored"`, and update that page's disclosure. `tests/software-cluster.test.mjs` will fail until its "source" rule is deliberately changed.
- Lead CTA: **removed** from the three comparison pages on 2026-12-27. The only `/contact` link is the site-wide "Suggest a correction" link. No visitor data is collected for or sent to vendors.
- `privacy.html` covers replying to contact messages. It does not describe introductions to vendors. **Update it before any lead-sharing workflow is approved.**
- The site-wide Udemy band is switched off on these five pages (`data-no-ai-cta`).
- The six updated existing articles keep the band. Each now has a visible affiliate disclosure directly above it (static `.skip-note` followed by `#ai-cta-slot`). The shared component and other pages are unchanged.

## Recheck before publishing, then every quarter

1. All prices and plan tables above.
2. `datePublished` in the page metadata, JSON-LD and header, and `lastmod` in the sitemap, if the release date is not 2026-12-27.
3. CSCP wording after 31 May 2027.
