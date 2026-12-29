# Industry software guides: source log and QA report (December 2026)

Status: **approved for release by the site owner on 29 December 2026.** See the release record below. Every page below was read on **28 December 2026** and opened again on **29 December 2026**. This is desk research. No product was installed, tried or observed.

Specialist review is still useful for:
- **Wholesale guide**: credit limits and holds, price order, backorder and allocation behaviour, EDI, the point at which an ERP is needed.
- **WMS guide**: put-away, picking, refill and count behaviour, the refill calculation, the go-live steps and the "record or direct" test.

## Corrections of 29 December 2026

A claim check found six contradicted and 27 partly supported claims. All were corrected, and a second check of 224 claims found none left. The change log, claim table and recalculated costs are kept with the owner's review package, outside this repository.

Main changes to the evidence:
- Zoho Standard can be extended with order packs (7.50 USD a month for 500, billed yearly).
- Veeqo High Volume has no order threshold. Inventory costs 59 USD a month at 900 orders.
- ShipHero counts shipping labels for consumer sales and orders for trade sales. The cost total was removed.
- Cin7 order volume and connections are included amounts, and more can be bought. Accounting links are listed separately.
- inFlow keeps a part-shipped order in one piece only if it is invoiced once, at the end.
- The Veeqo stock-status sentence linked to the wrong page. It now links to the stock allocation and inventory rules pages.

## Files
- New: `inventory-management-software-wholesalers-distributors.html`, `inventory-management-software-ecommerce.html`, `warehouse-management-software-small-business.html`, three diagrams in `public/images/articles/`, `tests/industry-guides.test.mjs`, this file.
- Limited updates: `barcode-inventory-management-implementation.html` (one section and a disclosure), `multi-warehouse-inventory-management.html` (one section with one table), `inventory-management-software-small-business.html` (Cin7 Core Standard: 6,000 orders a year are included, and more can be bought).
- Wiring: `vite.config.js`, `public/sitemap.xml`, article counts in `tests/blog.test.mjs`.

## Conflicts and gaps in vendor information

| Item | What was found | Treatment |
|---|---|---|
| SOS extra user | 30 USD in the price table, 25 USD in the FAQ | Both stated; 30 used |
| inFlow plugins | 9 USD a month each on the price page, "free during beta" on a help page | Both stated; 108 USD a year shown as an addition |
| Zoho credit limit | Documented in help, missing from the plan table | Reader told to confirm it for Premium |
| Zoho advanced warehousing add-on | Price shown, contents not explained. A help page mentions an "Advanced Warehouse Operations" add-on with stock counts | Both names shown; reader told to ask |
| Zoho Standard invoices | 500 a month in the plan table. Not clear whether order packs raise that | Stated next to the cost table |
| inFlow batch picking | Core: add-on and "free during beta" in one row | Both stated |
| SKULabs batch picking | Table ticks it from Basic; plan summary mentions it from Growth | Both stated |
| Cin7 standard warehouse app | One location on the price page; help page says it moves stock between locations | Both stated |
| Cin7 trade portal and credit hold | Three statements on one page do not fit together | All shown |
| Cin7 auto-assembly | Not clear what happens with parts for only some of the sets | Reader told to ask |
| Unleashed put-away | Introduction says guided; instructions show scanning or typing a location | Both stated |
| Unleashed amount limit | Needs Xero and an advanced setting | Stated |
| Unleashed portal on Pro | Shown in pounds on a dollar page | Not quoted |
| SOS credit hold | Described only in the guide to the older version (V8) | Stated |
| SKULabs guided scanning | Table ticks it on every plan; plan summary suggests Basic | Both stated |
| Finale order allowance and overage | Not published | Prices shown as "from" |
| Cin7 portal, Linnworks, NetSuite, Acumatica | No public price | Stated, no figure |
| Odoo and Shopify prices | Page depends on country | Not quoted |
| Veeqo first stock update | Help page is unclear about what is sent on activation | Reader told to check listings |
| SKUSavvy and Etsy | Vendor lists Etsy; Shopify says new Etsy connections are not possible | Shopify's statement used |
| Sync intervals | No vendor gives a guaranteed maximum | Reader told to time it |
| Amazon cancellation target | Not verified on an Amazon page | Left out |
| Fishbowl cloud transfers | "Coming soon" | Fishbowl left out of the multi-warehouse table |
| Vendor accuracy, speed and savings claims | Cannot be verified | Left out |

## Worked figures
All example businesses are invented and labelled. Every total is recalculated in `tests/industry-guides.test.mjs`. Zoho and inFlow prices assume annual billing.

## Overlap and search intent
- 9-word phrase overlap between the three guides is 87, 78 and 76 phrases of about 3,200 to 3,500 (under 3%), mostly the shared disclosure. Overlap with any older article is 45 or less.
- `inventory-management-software-small-business` stays the general guide. The wholesale guide starts from one trade order, the ecommerce guide from stock shown in two channels, and the WMS guide from the work inside the building.
- Closest pair by topic: the WMS guide and `barcode-inventory-management-implementation`. The first helps with choosing a system; the second is a set-up guide.
- No search volume or ranking data was available, so none is claimed.

## Checks
- Production build: passed.
- Tests: 370 passed, 0 failed (363 before this batch, 7 new).
- Links on the five pages: 97 internal links work. 120 external addresses requested on 29 December: 104 answered 200, and 16 refused the script with 403 (5 Cin7 and 11 Shopify help pages, whose text we read separately).
- Layout at 375 and 1280 pixels on eight pages: no sideways page scroll, no skipped heading levels, no console errors. One older formula block in the multi-warehouse guide scrolls inside its own box.
- Each new page has one canonical address, one breadcrumb block, one sitemap entry and no rating or FAQ markup.
- Scope: no change to `src/`, `api/`, `lib/`, `vercel.json`, the game, checkout or sign-in.

## Not covered by these checks
- Hands-on product behaviour, support quality and speed.
- Shopify and Cin7 help pages answer automated link checks with 403. Shopify's page text was fetched on the research date; Cin7's text was read through its help-centre interface.
- Prices for other countries, taxes and negotiated discounts.

## Sources opened (96)

| Key | Page | Used in |
|---|---|---|
| `acumatica-pricing` | https://www.acumatica.com/pricing/ | Wholesale guide |
| `boxhero-pricing` | https://www.boxhero.io/pricing | WMS guide |
| `cin7-autoassembly` | https://help.core.cin7.com/hc/en-us/articles/11952177561743-Auto-assembly | Ecommerce guide |
| `cin7-b2b-credit` | https://help.core.cin7.com/hc/en-us/articles/9034587821967-Using-Credit-Accounts-in-B2B-eCommerce-Portal-Transactions | Wholesale guide |
| `cin7-b2b-settings` | https://help.core.cin7.com/hc/en-us/articles/10553627040655-B2B-portal-settings | Wholesale guide |
| `cin7-backorders` | https://help.core.cin7.com/hc/en-us/articles/9034480522511-Backorders-and-Split-Orders | Wholesale guide |
| `cin7-credit` | https://help.core.cin7.com/hc/en-us/articles/9034450723215-Credit-limits-and-holds | Wholesale guide |
| `cin7-fba` | https://help.core.cin7.com/hc/en-us/articles/9329287187215-Fulfillment-by-Amazon-FBA | Ecommerce guide |
| `cin7-picking` | https://help.core.cin7.com/hc/en-us/articles/10664584451215-Picking-stock-with-WMS | WMS guide, Barcode section |
| `cin7-pricing` | https://www.cin7.com/pricing/ | Wholesale guide, Ecommerce guide, WMS guide, Multi-warehouse section |
| `cin7-putaway` | https://help.core.cin7.com/hc/en-us/articles/9034497973647-Directed-put-away | WMS guide |
| `cin7-returns` | https://help.core.cin7.com/hc/en-us/articles/10553599470479-Return-orders-Process-returned-products | Ecommerce guide |
| `cin7-shopify-stock` | https://help.core.cin7.com/hc/en-us/articles/11797001436943-Stock-levels-in-Shopify | Ecommerce guide |
| `cin7-sps` | https://help.core.cin7.com/hc/en-us/articles/9982508337039-Implementing-an-EDI-Solution-with-Cin7-Core-and-SPS-Commerce | Wholesale guide |
| `cin7-stocktake` | https://help.core.cin7.com/hc/en-us/articles/10664511012111-Stocktake-with-WMS | WMS guide |
| `cin7-wms-permissions` | https://help.core.cin7.com/hc/en-us/articles/9034570840719-WMS-user-permissions | WMS guide |
| `cin7-wms` | https://help.core.cin7.com/hc/en-us/articles/9034461577487-Introduction-to-Warehouse-Management-System-WMS | WMS guide, Barcode section |
| `finale-counts` | https://www.finaleinventory.com/features/stock-take-software-for-cycle-count/ | WMS guide |
| `finale-fba` | https://www.finaleinventory.com/features/fba-replenishment/ | Ecommerce guide |
| `finale-kitting` | https://www.finaleinventory.com/features/product-kitting-and-bundling/ | Ecommerce guide |
| `finale-pricing` | https://www.finaleinventory.com/pricing/ | Ecommerce guide, WMS guide |
| `finale-transfers` | https://www.finaleinventory.com/features/stock-transfer-software/ | WMS guide, Barcode section |
| `finale-wms` | https://www.finaleinventory.com/features/warehouse-management-system/ | WMS guide |
| `fishbowl-pricing` | https://www.fishbowl.ai/pricing | Wholesale guide, WMS guide |
| `inflow-credit` | https://www.inflowinventory.com/support/cloud/how-to-set-customer-credit-limits | Wholesale guide |
| `inflow-partial` | https://www.inflowinventory.com/support/cloud/how-do-i-partially-ship-an-order | Wholesale guide |
| `inflow-plugins` | https://www.inflowinventory.com/support/cloud/plugins-add-new-features-to-inflow | Wholesale guide |
| `inflow-pricing` | https://www.inflowinventory.com/software-pricing-inflow | Wholesale guide, WMS guide, Multi-warehouse section |
| `inflow-schemes` | https://www.inflowinventory.com/support/cloud/how-do-i-give-special-pricing-for-wholesale-vip-etc | Wholesale guide |
| `inflow-showroom` | https://www.inflowinventory.com/support/cloud/showroom-inflows-b2b-portal | Wholesale guide |
| `inflow-split` | https://www.inflowinventory.com/support/cloud/can-i-provide-a-list-of-back-ordered-items-on-an-order | Wholesale guide |
| `inflow-volume` | https://www.inflowinventory.com/support/cloud/how-to-set-up-volume-pricing | Wholesale guide |
| `linnworks-pricing` | https://www.linnworks.com/pricing/ | Ecommerce guide |
| `linnworks-warehouse` | https://www.linnworks.com/solutions/warehouse-management/ | Ecommerce guide |
| `netsuite-credit` | https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_N1080144.html | Wholesale guide |
| `odoo-barcode` | https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/barcode.html | WMS guide |
| `odoo-storage` | https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/inventory/shipping_receiving/daily_operations.html | WMS guide |
| `odoo-waves` | https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/inventory/shipping_receiving/picking_methods/wave.html | WMS guide |
| `shiphero-pricing` | https://www.shiphero.com/pricing | WMS guide |
| `shiphero-product` | https://www.shiphero.com/warehouse-management-software | WMS guide |
| `shopify-b2b-plans` | https://help.shopify.com/en/manual/b2b/getting-started/plan-features | Wholesale guide |
| `shopify-bins` | https://help.shopify.com/en/manual/inventory-and-locations/setup/bin-locations | Ecommerce guide, WMS guide |
| `shopify-bundles` | https://help.shopify.com/en/manual/products/bundles/shopify-bundles | Ecommerce guide |
| `shopify-locations` | https://help.shopify.com/en/manual/inventory-and-locations/locations/setup | Ecommerce guide, Multi-warehouse section |
| `shopify-marketplace` | https://help.shopify.com/en/manual/online-sales-channels/marketplaces/marketplace-connect | Ecommerce guide, WMS guide |
| `shopify-oversell` | https://help.shopify.com/en/manual/inventory-and-locations/setup/selling-when-out-of-stock | Ecommerce guide |
| `shopify-returns` | https://help.shopify.com/en/manual/fulfillment/managing-orders/returns/processing-returns | Ecommerce guide |
| `shopify-routing` | https://help.shopify.com/en/manual/fulfillment/setup/order-routing | Ecommerce guide |
| `shopify-states` | https://help.shopify.com/en/manual/inventory-and-locations/fundamentals/inventory-states | Ecommerce guide |
| `shopify-stocky` | https://help.shopify.com/en/manual/inventory-and-locations/transitioning-from-stocky | Ecommerce guide |
| `shopify-transfers` | https://help.shopify.com/en/manual/inventory-and-locations/inventory-transfers | Ecommerce guide, Multi-warehouse section |
| `skulabs-counts` | https://www.skulabs.com/help/en/articles/900971-cycle-counts | WMS guide |
| `skulabs-pricing` | https://www.skulabs.com/pricing | Ecommerce guide, WMS guide |
| `skulabs-replenishment` | https://www.skulabs.com/help/en/articles/9213414-how-to-replenish-inventory-for-order-fulfillment | WMS guide |
| `skulabs-wms` | https://www.skulabs.com/features/warehouse-management | WMS guide |
| `skusavvy-counts` | https://www.skusavvy.com/cycle-counting-software | WMS guide |
| `skusavvy-integrations` | https://www.skusavvy.com/integrations | WMS guide |
| `skusavvy-permissions` | https://www.skusavvy.com/docs/guides/employees/permissions-reference | WMS guide |
| `skusavvy-picking` | https://www.skusavvy.com/order-picking-software | WMS guide |
| `skusavvy-pricing` | https://www.skusavvy.com/skusavvy-pricing | WMS guide |
| `skusavvy-replenishment` | https://www.skusavvy.com/blog/automated-replenishment | WMS guide |
| `sortly-pricing` | https://www.sortly.com/pricing/ | WMS guide |
| `sos-customer` | https://help.sosinventory.com/v8-customer-field-descriptions | Wholesale guide |
| `sos-pricing` | https://sosinventory.com/pricing/ | Wholesale guide |
| `sos-tiers` | https://help.sosinventory.com/v9-price-tiers | Wholesale guide |
| `unleashed-allocation` | https://help-unleashed.theaccessgroup.com/en/articles/15601062-understand-how-stock-allocation-and-deallocation-affect-orders | Wholesale guide |
| `unleashed-b2b` | https://help-unleashed.theaccessgroup.com/en/articles/11582440-b2b-portal-introduction | Wholesale guide |
| `unleashed-backorder` | https://help-unleashed.theaccessgroup.com/en/articles/11582097-manage-backorders | Wholesale guide |
| `unleashed-customers` | https://help-unleashed.theaccessgroup.com/en/articles/11582127-customers | Wholesale guide |
| `unleashed-picking` | https://help-unleashed.theaccessgroup.com/en/articles/13036022-picking-with-the-warehouse-management-app | WMS guide, Barcode section |
| `unleashed-price-rule` | https://help-unleashed.theaccessgroup.com/en/articles/11582144-what-is-the-customer-pricing-hierarchy | Wholesale guide |
| `unleashed-pricing` | https://www.unleashedsoftware.com/pricing/ | Wholesale guide, WMS guide |
| `unleashed-putaway` | https://help-unleashed.theaccessgroup.com/en/articles/13035966-put-away-with-the-warehouse-management-app | WMS guide |
| `unleashed-shipments` | https://help-unleashed.theaccessgroup.com/en/articles/11582061-create-and-manage-shipments | Wholesale guide |
| `unleashed-transfer` | https://help-unleashed.theaccessgroup.com/en/articles/11581951-add-warehouse-transfers | Multi-warehouse section |
| `unleashed-wms` | https://help-unleashed.theaccessgroup.com/en/articles/12951884-introduction-to-warehouse-management | WMS guide |
| `veeqo-about` | https://www.veeqo.com/about-us | Ecommerce guide |
| `veeqo-allocated` | https://help.veeqo.com/en/articles/6752435-inventory-control-overview | Ecommerce guide |
| `veeqo-allocation` | https://help.veeqo.com/en/articles/3804463-stock-allocation | Ecommerce guide |
| `veeqo-bundles` | https://help.veeqo.com/en/articles/6715069-bundles-overview | Ecommerce guide |
| `veeqo-pricing` | https://www.veeqo.com/pricing | Ecommerce guide |
| `veeqo-rules` | https://help.veeqo.com/en/articles/3804436-inventory-rules-for-your-stores | Ecommerce guide |
| `zoho-allocation` | https://www.zoho.com/us/inventory/help/settings/stock-allocation.html | Wholesale guide |
| `zoho-amazon` | https://www.zoho.com/us/inventory/help/marketplaces/amazon.html | Ecommerce guide |
| `zoho-backorder` | https://www.zoho.com/us/inventory/help/backorder/backorders.html | Wholesale guide |
| `zoho-bins` | https://www.zoho.com/us/inventory/help/bin-locations/ | WMS guide |
| `zoho-composite` | https://www.zoho.com/us/inventory/help/items/composite-items.html | Ecommerce guide |
| `zoho-counts` | https://www.zoho.com/us/inventory/help/items/stock-counts.html | WMS guide |
| `zoho-credit` | https://www.zoho.com/us/inventory/help/contacts/customer-credit-limit.html | Wholesale guide |
| `zoho-inventory-pricing` | https://www.zoho.com/us/inventory/pricing/ | Wholesale guide, Ecommerce guide, WMS guide |
| `zoho-picklists` | https://www.zoho.com/us/inventory/help/picklist/ | WMS guide |
| `zoho-plans` | https://www.zoho.com/us/inventory/pricing-comparison/ | Wholesale guide, Ecommerce guide, WMS guide, Multi-warehouse section |
| `zoho-portal` | https://www.zoho.com/us/inventory/help/customer-portal/ | Wholesale guide |
| `zoho-replenishment` | https://www.zoho.com/us/inventory/help/items/replenishments.html | WMS guide |
| `zoho-returns` | https://www.zoho.com/us/inventory/help/sales-returns/sales-returns-overview.html | Ecommerce guide |
| `zoho-shopify` | https://www.zoho.com/us/inventory/help/marketplaces/shopify.html | Ecommerce guide, Multi-warehouse section |

## Release record
- Released 29 December 2026, 23:42 Pakistan time, with the site owner's approval. Commit `3d51836`, deployment `dpl_B8vN9vDGuNZRYC63QWuEZYTqNUAx`, branch `content/industry-software-guides-2026-12` (not merged to `master`). This branch is now the source of the live www site.
- Rollback: `dpl_6nFtwzVT6FxMHuCpJDx2DuiJemjq`.
- Checked live: 109 of 110 built pages match the live copy (one old URL redirects, as before); sitemap 100 URLs; the three new diagrams load; eight pages checked at 375 and 1280 pixels; game page, checkout, cloud-save and statistics services respond.
- Outstanding: specialist answers, vendor answers to the gaps listed above, and a separate site-wide review of disclosure statements.
- Recheck vendor prices by the end of March 2027.
