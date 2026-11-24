# Release record — trust and conversion (homepage, /play entry, /about)

**Release time, deployment, commit and rollback target:** see the table at the end (filled in at deploy).
Base: production `daaf425` (`dpl_DkLtL1rw3NDUybJcouFbgmsVLbUZ`, the navy theme + Guided order timing + same-conditions replay).
Branch `feat/trust-conversion`, built in worktree `scd-trust`.

**Treat improved conversion as a hypothesis.** Nothing here has post-release data yet.

## Findings on the live site (before)

* Homepage: strong first screen (turquoise CTA, real decision screenshot) but a generic headline, two competing hero actions
  ("Play the free scenario" + "Watch 30-sec Demo"), no worked example, and **no difference for a visitor with a saved
  campaign** — the CTA led to `/play?start=1`, which on phones scrolled past the Continue card to the industry picker.
* `/play` (fresh): the only free industry still had to be selected, previewed and started in three steps; the first button
  was "Choose your industry ↓". With a saved run the Continue card was good but sat under the hero text.
* `/about`: three short sections, no company/payment facts, an unsupported figure ("40%+ overordering from a 5% fluctuation").
* Unsupported claims found on the homepage FAQ and its JSON-LD: the same 40%+ figure; "10–15 minutes per chapter / 2.5 hours /
  2–3 minutes per turn" (no completion data exists); "the first three chapters can be completed free" (an old model).
  Also "costs real companies millions" and "scenarios drawn from real supply chain crises, not hypotheticals".

## What changed

**Homepage (`index.html`, `src/home.js`)**
* Promise grounded in a decision: "Can you keep customers supplied without running out of cash?" plus a plain description.
* One dominant action: "Play Chapter 1 free" → `/play?start=1&industry=fmcg&begin=1`. Quiet secondary: "View a sample report"
  (opens the real excerpt dialog). Commitment beside it: "No account or card needed · four quarterly decisions · saved on this
  device" — verified by playing the free chapter without either. No time estimate.
* **Worked example** directly under the hero, recorded from the real engine (`scripts/make-worked-example.mjs` →
  `src/data/worked-example.json`; `tests/trust-conversion.test.mjs` re-runs the engine and checks every number on the page).
  Fixed seed 1, the "Cash Surplus / Inventory Deficit" start, briefings in source order, standard options: start with 270
  units; Q1 demand 944, sold 270, **674 unfilled**; the 1,000-unit order reached stock as 972 in Q2 (28 faulty removed) —
  after Q1's customers had bought; Q2 demand 1,588, sold 972, 1,290 unfilled. Labelled as a scripted run, not a player;
  states another run can differ.
* "What $7.99 adds after Chapter 1" above the pricing tiers: leads with Chapter 2 (the bullwhip effect, from the game's own
  chapter hook), then the verified inclusions with **per-campaign** counts ("each with 10 chapters (40 quarterly turns per
  campaign)") and a link to the sample report. The price block and checkout are untouched (`OFFERS.core`, price guard).
* Saved campaign: `src/shared/saved-campaign.js` reads the run index without loading the game. With an in-progress guest run
  every "Play Chapter 1 free" link becomes "Resume campaign" → `/play?resume=<runId>` and the hero names the industry, chapter
  and quarter. A run parked on a finished Chapter 1 summary is not "in progress" (existing paywall rules apply on `/play`).
* Trust row under pricing: About, refund policy, restore a purchase, contact. FAQ rewritten without unsupported figures; the
  bullwhip answer cites Lee, Padmanabhan & Whang (1997), MIT Sloan Management Review.

**/play (`src/ui/pregame-page.js`, `src/logic/play-entry.js`, `src/dashboard.js`)**
* Fresh visitor: hero primary "Start free Chapter 1" starts the free FMCG chapter directly (no industry step); it names the
  industry in plain language and the first decision. Quiet: "View a sample report", "Browse the three industries". Industry
  browsing, the Electronics preview, restore and paid options stay below, unchanged.
* Saved visitor: the Resume card (now "Resume campaign" with industry · chapter · quarter) moves to the top of the page and is
  the primary action. Core Game Pass owners keep "Choose your industry".
* `entryIntent` (pure, tested): `?begin=1` starts a free run **only** when none is in progress; `?resume=<id>` resumes exactly
  that unfinished run or does nothing; `?start=1` / `?industry=` still only preselect. The params are single-use (stripped from
  the URL), so a refresh never repeats them. Existing deep links keep working.
* A "?start=1&industry=fmcg" link no longer scrolls phones past the hero (only paid-industry cards still do).

**/about** — rewritten around the questions a buyer has: who makes it (Ahmad Faruqi, as already published in the page's
Organization JSON-LD), why it exists, who it is for (and that it has no classroom features), what it models (the quarter order of
play), **how to read a result** (demand is a random draw around ~1,000 units ±8% for FMCG — numbers pinned to engine constants by
a test; simplified single-company model; quantities are simulated, not forecasts), what the sample report shows, sourced
real-world grounding (Sloan Management Review; ASCM CSCP page; not affiliated/endorsed/accredited, certificate issued by this
product), and buyer paths (free chapter, $7.99 one-time, 7-day technical-issue refund, restore, contact).

**Analytics** — see `docs/analytics/progress-funnel.md` ("Trust & conversion release"). Two new events, one new parameter value
set; no event renamed.

## Owner follow-ups and open gaps

1. **NextTrack Systems.** The repository shows `hello@nexttracksystems.com` in the legal pages' JSON-LD/contacts and the
   Lemon Squeezy store slug `nexttracksystems`, but `nexttracksystems.com` publicly describes a separate AI development agency and
   says nothing about this product, and the terms say the game is "operated by Supply Chain Disaster". The relationship could not
   be substantiated, so `/about` states only the verifiable fact that checkout opens under the store name "nexttracksystems".
   **Please confirm the relationship (and legal operator name) if you want it stated.**
2. **Refund wording.** The 7-day/14-day conflict reported earlier is already resolved in production (`refund.html` §2 says 7 days
   since the $7.99 release). A test now pins "7-day" and forbids "14-day" on refund, pricing, about, homepage and the /play FAQ.
   No owner decision is needed unless the intended policy is something else.
3. Not changed (outside scope, still unsupported): `public/llms.txt` (bullwhip "5%→40%" example) and the blog post
   `supply-chain-talent-gap` ("2.5 hours of exactly that").
4. GA4 account actions: register `placement`, `visitor`, `entry`, `source` (existing) as event-scoped custom dimensions; mark
   the internal-traffic filter Active when verified; build the funnel explorations in the analytics doc. Lemon Squeezy is the
   paid-order source of record — its API key in Vercel is expired (401), so pull orders from the dashboard export.
5. The completion-time claim stays out until real (non-automated) completion data exists.

## Verification

Unit tests 274 pass (new: `tests/trust-conversion.test.mjs`); production build clean. Visible Chrome at 1280px and 375px:
fresh homepage → free CTA → first decision → Q1 result; direct `/play` → free chapter without industry selection; saved
campaign → homepage "Resume campaign" and `/play` "Resume campaign" → same run id and quarter; a begin link with a saved campaign
starts nothing; an unknown resume id does nothing; sample report from every new placement (dialog semantics, contrast, Escape,
focus returns); free chapter → $7.99 offer, ordinary replay, same-conditions replay; entitled player (dev fixture) keeps the
industry choice and continues into Chapter 2; heading order, contrast (all measured ≥ 5.1:1), keyboard focus rings, no
horizontal overflow. Checkout handoff verified read-only (no payment).

## Deployment

| | |
|---|---|
| Release time | **2026-11-24 08:10:01 PKT (03:10:01 UTC)** — events before this carry none of the new experience or fields |
| Production deployment | `dpl_4PoFWUcSAF6ZUF1nxrGuCCAghTHk` (`https://supply-chain-game-fapewskm9-ahmad-fs-projects.vercel.app`), aliased to supplychaindisaster.com and www |
| Commit | `ea41d9b` on `feat/trust-conversion` (code in `9e5cc6d`; not merged to master or pushed) |
| Rollback target | `dpl_DkLtL1rw3NDUybJcouFbgmsVLbUZ` (`daaf425`) — `vercel rollback https://supply-chain-game-dui7nohzw-ahmad-fs-projects.vercel.app` |
