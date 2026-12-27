# Release record: inventory software and courses cluster (2026-12-27)

| Item | Value |
|---|---|
| Live deployment | `dpl_GHTWJqjnuwe7iy14ZUwBUk4fw3co` (project `supply-chain-game`, www), promoted 2026-12-27 about 15:37 PKT |
| Source | `ea9ccea` on `origin/content/inventory-software-cluster-2026-12`, based on `95b5f2f`. Not merged to `master`, like the previous www releases |
| Rollback | `dpl_2eiSHxJhyghN2awvs9f8Woyx6T4v` (`9573c93`) |
| Process | `vercel deploy --prod --skip-domain`, comparison with the live site, then `vercel promote` |

**Published:** `/inventory-management-software-small-business`, `/inventory-management-software-small-manufacturers`, `/best-mrp-software-small-manufacturers`, `/when-to-replace-excel-inventory-management`, `/best-supply-chain-courses-certifications`.

**Updated (links and Udemy disclosure; dates unchanged):** `/excel-supply-chain-management`, `/barcode-scanner-excel-inventory`, `/small-business-purchasing-process`, `/warehouse-picking-devices`, `/supply-chain-books`, `/supply-chain-audiobooks`.

## Checks

- 343 tests pass; production build passes; sitemap has 81 URLs (76 before, none lost). The source file has 80: the build adds `/warehouse-picking-devices` from the release calendar.
- Live, 11 pages at 375 and 1280 px: 200, one canonical, no `noindex`, no console errors, no page overflow, images load, disclosure directly above the Udemy band on the six updated pages, no band on the five new ones.
- Live links: 32 of 32 internal targets and 44 of 44 outbound links respond. ISM pages send scripts to a login page and open normally in a browser.
- Unrelated pages (home, play, pricing, contact, legal, calculators, `llms.txt`, `robots.txt`, checkout availability) match the pre-release copies apart from line endings.
- Live game: free Chapter 1 started and one quarter played through to results and a device save. No purchase, sign-in or cloud save was exercised.

## Open

- The Udemy band still has no affiliate disclosure on the homepage and the other articles.
- `fix/contact-form-spam` (`e36effb`) is finished but was not part of this release and is not live.
- `privacy.html` must be updated before any lead-sharing workflow.
- Recheck vendor prices and certification fees quarterly, and the CSCP wording after 31 May 2027.
