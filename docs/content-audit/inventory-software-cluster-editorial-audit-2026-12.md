# Editorial audit: inventory software and courses cluster

Written on 2026-12-27 from a full read of the HTML source, **before** corrections. Severity: **A** = must fix before publishing, **B** = should fix, **C** = polish.

## Findings that apply to several articles

| # | Severity | Finding |
|---|---|---|
| X1 | A | The three comparison articles invite readers to send requirements. The privacy policy and process are not ready, so the section must go. |
| X2 | A | No article ends with a conclusion. After the FAQs the reader gets a game prompt and a source list, not a recommendation. |
| X3 | B | A few generalisations have no source ("often disappoints", "many fund certification", "usually says more than three certificates"). |
| X4 | B | Disclosures differ in wording and position. |

## 1. Small business software

**Works:** direct opening, honest quick picks, first-year cost table, feature tests, "who should skip it" notes.

- **A:** Purchase orders, stock adjustments, supplier records and reorder points are only named in a test table. A first-time buyer is never told what they do.
- **A:** Retailer, wholesaler and distributor are not distinguished. Two of them share one paragraph.
- **B:** Reorder point has no worked number.
- **B:** E-commerce connections are described for Katana and Cin7 only.
- **B:** "Do you need software yet?" gives signs for buying but not a clear list of who should wait.

## 2. Small manufacturer software

**Works:** inventory/MRP/ERP distinction, plan-level comparison, "not stated" treated as a question.

- **A:** No explanation of how the software follows a job from purchase to finished goods. The brief's central topic is missing.
- **A:** Lot traceability is a single line in a table plus one paragraph; no example of a trace.
- **B:** Material availability (on hand, committed, expected) is never explained, although it is the main benefit.
- **B:** The typical ERP example has 60 people; the guide says it is for up to about 50.
- **B:** Five to ten person cost table mixes plans with and without MRP, without a warning.

## 3. MRP software

**Works:** the lamp example, plan-level MRP status, demo script.

- **A:** Gross and net requirements are used as column headings but never defined.
- **A:** Scheduled receipts are not explained. The 50 shades count only because they arrive before week 7, and the article does not say so.
- **B:** No time-phased view, although timing is what separates MRP from a reorder point.
- **B:** "NetSuite offers the widest planning features here" is stated as fact. It rests on vendor pages.
- **B:** Does not say directly that MRP cannot guarantee a correct plan.
- **B:** The late lamps in the supplier-delay case are not dated.

## 4. Replacing Excel

**Works:** answer in the first sentence, fixes before purchase, override for traceability.

- **A:** The inFlow price and product appear before the disclosure.
- **A:** Break-even omits staff setup time and does not state its assumptions or what happens in year two.
- **A:** Nothing on when barcode workflows become worthwhile. Purchasing automation gets one table row.
- **B:** The scoring instruction ("happens most weeks") does not fit standing conditions such as "we hold stock in several places".
- **B:** The checklist has an empty column that looks broken.
- **B:** "Better than many inventory systems do" is unsupported.
- **C:** FAQ says to switch "after a quiet period". It should be during one.

## 5. Courses and certifications

**Works:** four credential types, version warning for the CSCP, no invented prices.

- **A:** Guidance is by job role only. Beginners, working professionals and experienced practitioners need their own path.
- **A:** ISM's entry-level APSM is missing, so procurement beginners are pointed at a certification they cannot yet hold.
- **B:** Renewal obligations are mentioned but not given.
- **B:** The claim that the Airbus series "does not teach contract law or advanced negotiation" needs checking against the syllabus.
- **B:** MITx prerequisites say "confirm"; look for MIT's own statement.
- **B:** No visual. A pathway diagram would help here more than in any other article.

## Images

| Article | Decision |
|---|---|
| Small business | Add a decision diagram: it routes readers to the right guide or product group |
| Courses | Add a pathway diagram by experience level |
| Manufacturers, MRP, Excel | Keep; check after text changes |

---

# Results after corrections (2026-12-27)

Every finding above was corrected, then all five articles were read again in full.

| Finding | Correction |
|---|---|
| X1 | Enquiry section removed from the three comparison articles; a test blocks its return |
| X2 | "Our recommendation" added to every article |
| X3 | Unsupported generalisations removed or softened |
| X4 | One disclosure wording, directly after the introduction. A test checks that nothing commercial comes before it |
| Small business | Plain explanations of each function, reorder point worked example, accounting and e-commerce table, separate retailer, wholesaler and distributor cases, "who can wait" list, decision diagram |
| Manufacturers | One job followed from order to shipment, on hand / committed / expected example, forward and backward lot trace, ERP example of 45 people, MRP column and warning in the cost table |
| MRP | Four defined terms, stated assumptions, week-by-week grid, dated late case, revised purchase quantities, "What MRP cannot promise" |
| Excel | Disclosure moved up, scoring scale rewritten, barcode section, purchasing automation steps, break-even with setup time and a second year |
| Courses | Three pathways, APSM, renewal rules, eligibility column, Airbus and MITx statements checked against the providers, pathway diagram |

## Found in the second review and corrected

- inFlow Lite was treated as fixed at two users and one location. Both can be extended, so a cost row was added.
- The distributor example pointed to a Fishbowl plan whose table marks transfer orders as "coming soon". It now compares inFlow Core and Cin7 Core.
- The Excel conclusion told every reader to spend four weeks on the sheet, although the checklist sends scores of 12 or more to a shortlist. The two now agree.
- Cin7's multi-level BOM entry did not mention that complex production BOMs are an add-on.
- "Barcode scanning on all five" was too broad for NetSuite, whose plans are not published.
- Two diagrams had text touching the box edge at phone size.

## Status

| Article | Status |
|---|---|
| Small business | PASS WITH MINOR NOTES: longest of the five (16 minutes); Cin7 onboarding and NetSuite prices are unpublished and marked so |
| Manufacturers | PASS WITH MINOR NOTES: three vendor-page conflicts or gaps are shown to readers as questions |
| MRP | PASS |
| Replacing Excel | PASS |
| Courses | PASS WITH MINOR NOTES: CSCP dates and exam prices are time-sensitive; APSM price and Coursera prices not printed |

The review was done by the same assistant that made the changes. No outside subject expert has read the articles, and no product was tested.
