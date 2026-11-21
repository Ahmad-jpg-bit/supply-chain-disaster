# Staged releases (resource downloads + picking-devices guide)

> **Status: all five releases were published together on 2026-11-15; the one-per-day schedule and its Windows task were cancelled.**
> `calendar.json` now has every release at that instant. The original schedule is kept in `tests/fixtures/staged-calendar.json`
> (it still drives the gate/runner unit tests). `node scripts/release/run.mjs --verify-only` checks the live site.
> The scheduling and `test-states.mjs` sections below describe the cancelled plan.

Five releases go live one per day at **10:00 Asia/Karachi (05:00 UTC)**. Calendar: `calendar.json`.

| # | Instant (PKT) | Release id | What goes live |
|---|---|---|---|
| 1 | Mon 16 Nov 2026 10:00 | `day1-inventory-workbook` | Inventory workbook + instructions on `/barcode-scanner-excel-inventory` |
| 2 | Tue 17 Nov 2026 10:00 | `day2-supplier-workbook` | Supplier comparison workbook + instructions on `/supplier-total-cost-comparison` |
| 3 | Wed 18 Nov 2026 10:00 | `day3-classroom-pdfs` | Student + facilitator PDFs on `/inventory-management-classroom-activity` |
| 4 | Thu 19 Nov 2026 10:00 | `day4-picking-guide` | New article `/warehouse-picking-devices` (page, blog index, sitemap) |
| 5 | Fri 20 Nov 2026 10:00 | `day5-reciprocal-links` | Links from the equipment hub and scanner guide to the picking guide; collection check |

## How it works

A deployment is a pure function of **(source, clock, holds)**. `vite build` reads the clock once
(`scripts/release/gate.mjs`), decides which releases are live and omits everything else:

* `data-release="<id>"` / `data-release-until="<id>"` markers in article sources keep or drop elements;
  `data-file-size="<file>"` is replaced by the real size of the published file. Unknown ids fail the build.
* Files in `releases/assets/` are emitted to `/downloads/<file>` only when their release is live (they are not in `public/`).
* The new article is not built, indexed, listed, in the sitemap or in related reading until its release.
* `dateModified`, `article:modified_time`, the "Updated" line and sitemap `lastmod` take the release date
  (Karachi calendar day) only when that release is live. `datePublished` of the new article is its release day.
* Each build publishes `/release-state.json` (which releases it contains).

The **runner** (`scripts/release/run.mjs`) is idempotent: it compares the live `/release-state.json` with the state
due now and deploys only when they differ, then waits for the live site, verifies it (`verify.mjs`, ~50 checks:
assets byte-for-byte, headers, absence of anything not yet due, dates, sitemap, canonical, structured data) and, if a
release fails verification, holds just that release (and dependents) and redeploys once. Running it twice, late, or
from two triggers cannot duplicate anything. It sends no emails, posts or announcements.
Exit codes: 0 ok/nothing to do, 1 error, 2 live site unreachable, 3 verification failed. Log: JSON lines.

## Scheduling

Windows Task Scheduler task `SCD-Staged-Releases-Pack03` runs `C:\Users\MUHAMMAD AHMED\scd-release\run-release.cmd`
at 10:00 and a backup at 10:30 on each release day (local time = Asia/Karachi). It runs an **immutable copy** of the
project in `scd-release\site` (so later edits to the working folder cannot change what is published). Settings: runs
when the user is logged on, start when available (missed runs happen at next opportunity and catch up all due
releases), wake to run, retry 3 times / 10 min. **The PC must be on, with the user signed in, at or after 10:00.**
Logs: `scd-release\logs\run.jsonl`; `complete.json` appears after release 5 is verified.
GitHub Actions is not used: the repo's existing `publish-blog.yml` deploys `master` (which lacks this work) and its
schedule file is exhausted.

## Commands (run from the snapshot, or the repo for local checks)

```bash
node scripts/release/run.mjs --dry-run                 # show the plan, change nothing
node scripts/release/run.mjs --verify-only             # verify the live site against what is due now
node scripts/release/run.mjs --dry-run --now 2026-11-18T10:00:00+05:00   # plan for another moment
node scripts/release/test-states.mjs                   # build + verify 14 pretend-clock states (both sides of every boundary)
SCD_RELEASE_ALL=1 npx vite build --outDir /tmp/all     # preview with everything live (SCD_RELEASE_NOW=<ISO> for one moment)
```

## Hold a release / roll back

* **Hold one release** (and its dependents): add its id to `scd-release\site\releases\holds.json`, then run
  `node scripts/release/run.mjs --force` there. Remove it later the same way.
* **Stop the schedule first** whenever you roll back by hand: `Disable-ScheduledTask SCD-Staged-Releases-Pack03`
  (otherwise the next trigger redeploys the due state). Remove it with `Unregister-ScheduledTask`.
* **Full rollback:** `npx vercel rollback https://supply-chain-game-5q8sshm7m-ahmad-fs-projects.vercel.app`
  (the deployment live before this work, containing packs 01 and 02), or promote any earlier deployment.

## QA record

`QA-native-excel-2026-11-15.json`: both workbooks run in desktop Microsoft Excel 2013 (build 4420): 88 checks passed,
0 failed, plus recorded edge cases (leading-zero SKUs, 16-digit SKUs, validation bypass). Excel showed a licensing
activation dialog; it was dismissed, not completed. Other Excel versions, Excel for the web, Mac, Google Sheets and
LibreOffice were not tested; the articles say so.
