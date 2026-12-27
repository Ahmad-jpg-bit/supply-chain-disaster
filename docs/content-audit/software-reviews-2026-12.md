# Software reviews (Phase 2): source and verification log

Status: approved for release by the owner on 27 December 2026. Base: `a3a429b` (live release `ea9ccea`).
All vendor pages were read on 27 December 2026. Desk research only: no product was tested and no customer was interviewed.

Pages: `/katana-mrp-review`, `/inflow-inventory-review`, `/fishbowl-inventory-review`, `/cin7-review`, `/netsuite-erp-review`.

## Katana
- **Confirmed:** Free plan (30 SKUs incl. materials and archived items, unlimited users, 15 unlimited days, Shopify only); one paid plan (Advantage, custom annual contract); priority-based allocation; weekly throughput as the only capacity input; nested recipes; moving average default, FIFO for new Advantage accounts only; auto-renewal, non-refundable, 30 days' notice of price changes.
- **Plan-dependent:** AI replenishment, custom integrations/dashboards, live support, all sales channels (Advantage).
- **Beta:** AI replenishment, Traceability Explorer.
- **Conflicts shown to readers:** Free locations (3 vs unlimited); implementation included vs 2,000 USD / 2,300 to 7,500 USD; "all features" on Free vs exclusions.
- **Unresolved:** the Advantage price.

## inFlow
- **Confirmed:** full price list for Inventory and Manufacturing (annual billing); 499 USD onboarding required except on the lowest plan; nested sub-assemblies (help pages "manufacture orders" and "bill of materials"); mostly one-way QuickBooks sync; four costing methods; 12-month renewal, 30 days' notice, 90 days' notice of price changes.
- **Plan-dependent / add-on:** bundles and kits need Manufacturing; lot and serial tracking are add-ons below the top plan; API, batch picking, locations, users.
- **Conflicts shown to readers:** 30-day refund (pricing page) vs non-refundable (terms); lot/serial "included" in one comparison vs add-on on the pricing page.
- **Not found:** time-phased MRP, capacity scheduling. **Unresolved:** price of Extensiv Integration Manager; scope of onboarding.

## Fishbowl
- **Confirmed:** two products; cloud prices 229/429/729; Advanced from 595/675; required implementation package, price unpublished; MRP row included on both Advanced editions only; 60 days' non-renewal notice; costing method permanent after go-live.
- **Conflicts shown to readers:** the plan table includes demand forecasting on every cloud plan, the help centre says the cloud product has none; traceability on Scale vs no reverse lot report; transfer orders in use vs "coming soon"; Xero for Advanced missing from one FAQ answer; Production Scheduling "beta" vs released app.
- **Unresolved:** implementation price, extra-user price, date for cloud manufacturing.

## Cin7
- **Confirmed:** Core prices, users, order and integration allowances; MRP add-on/included/included; advanced warehouse app no/add-on/included; production module not available/add-on/add-on; Omni lists MRP and advanced warehouse as N/A; costing methods; onboarding durations; terms.
- **Conflicts shown to readers:** the MRP help article says an add-on is required, the pricing page includes it from Pro; EDI is described differently on different pages.
- **Unresolved:** all add-on prices, onboarding price, what happens above the order allowance.
- Two help articles (costing, MRP) return 403 to scripts and open normally in a browser.

## NetSuite
- **Confirmed:** pricing structure (platform, modules, users, one-time implementation) with no published figures; WMS as add-on; MRP in the planning module; costing method cannot change after an item is saved; routings need standard or average cost; standard scheduling uses infinite capacity; finite scheduling in Advanced Manufacturing; advanced bins required for WMS; two releases a year; Oracle Subscription Services Agreement v061526 (US), sections 2, 4 and 5; Basic/Premium support per the support data sheet.
- **Vendor's own claims, labelled as such:** 100 days, three to six months, five to eight months for manufacturing.
- **Unresolved:** any price; data retrieval period after termination (seen only in a search excerpt, so not stated in the article); reducing users mid-term. Regional contracts may differ from the US agreement.

## Changes to live guides
- Contextual links added to four guides. Dates unchanged.
- `/inventory-management-software-small-manufacturers`: replaced "We could not confirm ... whether a bill of materials can contain another one" with the confirmed inFlow answer.
- `/inventory-management-software-small-business`: added that Fishbowl's help centre omits forecasting for the cloud product.
- No link added to the courses guide, `/excel-supply-chain-management`, `/barcode-scanner-excel-inventory`, `/small-business-purchasing-process` or `/warehouse-picking-devices`: each already links to the comparison guides, and a product review would be a forced link there.

## Recheck
Vendor prices and plans quarterly; Fishbowl's cloud comparison page before every edit. Before any affiliate link goes live, replace the disclosure text on the affected page.

## Release record
- Released 27 December 2026 with the owner's approval. Commit `0175192`, deployment `dpl_EQbqWtbMT5u1tUczC4aYK2X27KKf`, branch `content/software-reviews-2026-12` (not merged to `master`). This branch is now the source of the live www site.
- Rollback: `dpl_GHTWJqjnuwe7iy14ZUwBUk4fw3co`.
- Checked live: every built page matches the live copy (one old URL redirects, as before); reviews, edited guides and blog pages at 375 and 1280 px without errors; homepage, checkout, cloud-save and statistics services respond; the game opens and accepts a first-quarter plan (it uses the same files as before the release).
