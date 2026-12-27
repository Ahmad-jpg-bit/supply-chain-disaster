# Inventory comparisons and operational guides: gap matrix and source log

Status: prepared, NOT approved for release. Base: `9d7b206` on `content/software-reviews-2026-12` (live content `0175192`).
Desk research only: no product or device was tested and no customer was interviewed. Vendor and reference pages were read on 27 December 2026.
Pages carry the release date 2026-12-28 (page, structured data, sitemap). Sources were read on 2026-12-27.

## Content-gap matrix

Audit basis: 76 existing articles, the blog index, the two calculators. None of the 11 slugs existed.

| Proposed topic | Existing relevant articles | Already covered | Genuinely missing | Why a separate article | URL | Main reader problem |
|---|---|---|---|---|---|---|
| Katana vs inFlow | Both reviews, small-manufacturers guide, MRP guide | Each product alone; one row each in five-way tables | Matching plans, one situation run through both, cost by team size | A shortlist of two needs switch rules, not a list of five | `/katana-vs-inflow` | Which order gets the material? |
| Fishbowl vs inFlow | Both reviews, small-business guide | Each product alone; first-year costs | Four products under two names paired correctly; two-year known cost with the unpriced part shown | Readers compare the wrong pair | `/fishbowl-vs-inflow` | Which edition do I compare with which? |
| Katana vs Fishbowl | Both reviews, MRP guide | MRP in general; Auto Create in the Fishbowl review | Stocked sub-assemblies in both; who maintains the system | The two MRP methods differ in kind | `/katana-vs-fishbowl` | Will it buy parts I already have? |
| Cin7 vs NetSuite | Both reviews | Each product alone | One container followed to the ledger; reconciliation hours as a value test | The decision is about accounts, which neither review centres on | `/cin7-vs-netsuite` | Do we need to replace accounting too? |
| ERP vs inventory software | Small-manufacturers guide (short section), Excel FAQ | Three-row table for manufacturers | Three levels for any business, late freight through each, multi-company, three-year frame, readiness test | The existing section is for manufacturers only | `/erp-vs-inventory-management-software` | Someone says I need an ERP. Do I? |
| Multiple warehouses | Small-business guide (one paragraph), Excel guide | Location as a feature to look for | Balances, in-transit location, move log, allocation, transfer size, month-end check | No method existed anywhere on the site | `/multi-warehouse-inventory-management` | Total stock is fine, but it is in the wrong place |
| Raw, WIP, finished goods | Small-manufacturers guide | Seven-step flow, scrap allowance | Value at each stage, yield cost, backflush variance, WIP at month-end | Accounting and shop-floor link was missing | `/raw-materials-wip-finished-goods-inventory` | Stock disappears between purchase and sale |
| Inventory accuracy | Classroom activity, barcode/Excel article | A paper exercise; one variance example | Score with tolerance, count frequencies, tracing a cause, adjustment control | The activity teaches a class, not a business | `/inventory-accuracy-stock-discrepancies` | Records are corrected but keep going wrong |
| Reorder points, safety stock | Excel guide section, Python articles, lead time calculator | The formula and cells | Data cleaning, simple method, what drives the result, fixed order days, items the formula does not suit | Existing text serves spreadsheet or Python users | `/reorder-points-safety-stock-guide` | What number do I put in the reorder field? |
| Automated purchase orders | Purchasing process, Excel-replacement guide (four-step list) | Approval roles; the idea of stages | Suggestion arithmetic, limits, partial receipts, three-way match, safeguards | Process article stops before automation | `/automated-purchase-orders-inventory-replenishment` | How do I automate without repeating a mistake nightly? |
| Barcode implementation | Scanner for Excel, picking devices, equipment guide | Scanner choice and a workbook | Item data, SKU/GTIN, symbols, labels, scan points, pack-size errors, rollout | Existing articles are about devices | `/barcode-inventory-management-implementation` | Where do I start, before buying scanners? |

No proposed topic was dropped. Device selection, the workbook and the MRP calculation are linked, not repeated.

## Sources by article

- **Katana, inFlow, Fishbowl, Cin7, NetSuite facts:** the vendors' pricing pages, help centres and contract terms, linked in each article. Base facts are in `software-reviews-2026-12.md`; the additions are below.
- **Accuracy:** GAO-02-447G (targets, blind counts, duties, error codes); DeHoratius and Raman 2008 (65% of nearly 370,000 records, 37 stores, one US retailer); Chicago Booth Review.
- **Reorder points:** NC State University SCRC tutorials (formulas, cycle service level vs fill rate); Hyndman and Athanasopoulos (Croston, bias); Katana's published safety stock formula.
- **WIP:** IAS 2 (IFRS Foundation); IFRScommunity (abnormal waste, storage, normal capacity, standard cost, net realisable value); Deloitte IAS Plus 2004 (US abnormal spoilage and normal capacity); Journal of Accountancy 2015 (US lower of cost and net realisable value); AccountingTools (backflush costing); IRS Publication 538.
- **Cin7 vs NetSuite, accounting:** Cin7 help centre (financial module, costing methods, average cost, landed costs, Xero reconciliation, QuickBooks Online integration, manage subscription, advanced manufacturing); NetSuite documentation (costing methods, default costing method, landed cost with separate bills, intercompany stock).
- **Purchase orders:** The Rockefeller University (three-way match); GAO guide (separation of duties).
- **Barcodes:** GS1 US and GS1 (symbols, GTIN, RFID, Sunrise 2027); Zebra (thermal printing); University of Kansas technical report, 2005 (UHF tags near metal and water).
- **Multiple warehouses:** transfer documentation of inFlow, Katana, Cin7 Core; Fishbowl plan table; Microsoft (SUMIFS).

## Additional vendor facts and conflicts shown to readers

- **inFlow:** transfers have an in-transit status but "select plans or add-ons" is not explained; the reorder list uses stock after open orders.
- **Katana:** automatic sub-assembly orders ignore stock; transfer quantities lock once in transit; setup shown as included on one page and priced on another.
- **Fishbowl:** transfer orders are "coming soon" on the cloud price table, Advanced-only in the help centre, and described without an edition on a marketing page. Demand planning conflicts in the same way.
- **Cin7:** MRP included from Pro on the pricing page, an add-on in the help centre. Core shows an average cost for information only; cost of goods sold uses FIFO, FEFO or batch/serial. Core has its own financial module, while the marketing pages present it beside QuickBooks Online or Xero.
- **NetSuite:** no published price, so none is given.

## Unresolved (each has a question for the vendor in the article)

Katana Advantage price and setup fee; Fishbowl implementation price, cloud transfer date and Xero support on Advanced; which inFlow plans include transfers; Cin7 add-on prices and multi-company support in Core; every NetSuite price.

## Our own rules of thumb, labelled as such in the text

Pilot targets for barcodes; the 70% accepted-suggestions figure; approval and tolerance amounts; the ERP readiness test; setup-time ranges per level.

## Corrections made to an existing article

`/inventory-management-software-small-manufacturers`: inFlow multi-level BOM changed from "Confirm" to supported (help centre); Katana accounting row now includes QuickBooks Desktop (Katana's QuickBooks page).

`/cin7-review`: average cost is displayed for information only (it said none was found). `/inventory-management-software-small-business`, FAQ: Cin7 Core's own financial module is now mentioned.

## Independent editorial-readiness review, 27 December 2026

Desk review by the same author process (AI-assisted), not by a second person or a qualified accountant.

- **Errors corrected, Cin7 vs NetSuite:** "General ledger: No" for Core; the late-freight example (a bill that never reaches Cin7 leaves both systems in agreement and both wrong); "no average cost"; "nothing to check" in NetSuite; accounts "carry on as before".
- **Errors corrected, WIP:** backflush timing contradicted the oil example; the batch value ignored the abnormal loss it had just expensed (522.19, not 526.40 USD).
- **Qualifications added:** normal capacity, excluded overhead, drying versus finished-goods storage, scrap value, thin yield evidence, standard cost drift, lower of cost and net realisable value, recoverable tax, allocation bases, late cost dated in a later month, intercompany set-up.
- **Wording softened elsewhere** where desk research could not support the certainty: Katana vs inFlow, Fishbowl vs inFlow, Katana vs Fishbowl, ERP vs inventory software. One unclear sentence in the multi-warehouse guide.
- **No change needed:** accuracy, reorder points, purchase orders, barcodes.

### Needs a qualified person

1. Accountant: overhead rate and normal capacity; the normal/abnormal loss line; net realisable value; effect of a costing-method change; tax rules for small producers.
2. Accountant with Cin7 Core experience: whether its financial module can serve as the only books for tax, payroll entries, audit and year-end.
3. NetSuite and Cin7 implementers: late landed cost, period cut-off and sync behaviour in a live account.
4. Tax and customs adviser: transfer pricing, duty and intercompany elimination.

## Links that refuse scripts but open in a browser

`ifrscommunity.com/knowledge-base/cost-of-inventories/`, Cin7 help article 9034527490063.

## Recheck

Vendor prices and beta labels: by the end of March 2027, or earlier if a release is delayed by more than a month.

## Release record
- Released 28 December 2026 with the owner's approval. Commit `f6584ae`, deployment `dpl_6nFtwzVT6FxMHuCpJDx2DuiJemjq`, branch `content/software-reviews-2026-12` (not merged to `master`). This branch stays the source of the live www site.
- Rollback: `dpl_EQbqWtbMT5u1tUczC4aYK2X27KKf`.
- Two earlier deploy attempts failed on a network error and created nothing.
- Checked live: 106 of 107 built pages match the live copy (one old URL redirects, as before); sitemap 97 URLs; all 11 diagrams load; game page, checkout, cloud-save and statistics services respond.
