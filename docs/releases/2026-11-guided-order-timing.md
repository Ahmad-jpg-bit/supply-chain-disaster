# Release record — order timing and same-conditions replay (Guided FMCG Chapter 1)

Deployed 2026-11-22 ~22:05 PKT. Production deployment `dpl_FjUN6KjuAPmVKuBBeY7GrP8hpAF4`
(`https://supply-chain-game-geoowu2xe-ahmad-fs-projects.vercel.app`), source commits `0cbf16a` + `cfbc5e8`
on `feat/guided-order-timing`, based on `51048ec`.

**Rollback target:** `dpl_5b4Ewxdo9mDaRXau9jZH46PJomDc`
(`https://supply-chain-game-6q9bynn4w-ahmad-fs-projects.vercel.app`, the $7.99 release, `51048ec`).
`vercel rollback https://supply-chain-game-6q9bynn4w-ahmad-fs-projects.vercel.app`. Saves written by this release
carry extra fields (`conditionsSeed`, `replay`, `runKind`, receipts); older code ignores them. No env vars changed.

## Scope

"Guided" = `isBeginnerChapter(state, 'story')`: campaign play of FMCG Chapter 1 (the vanilla game has no
Guided/Normal/Expert tiers). Pharma, Electronics, FMCG Chapter 2+, Endless and the weekly challenge are unchanged
(browser-checked with the DEV owner bypass: no timing box, original "customer orders" wording).

## Engine facts the guidance relies on (`GameEngine.processTurn`)

Each quarter: (1) shipments due this quarter arrive, (2) customers buy from stock (waiting demand first), (3) the new
order leaves the supplier. Lead time is never under one quarter, so an order never helps the quarter it is placed in.
While the decision screen is open, a shipment due this quarter is **not yet in stock** — it is labelled "due".

| Term | Engine field | Meaning |
|---|---|---|
| ordered | `orderQuantity` / in-transit `orderedUnits` | units the player ordered |
| reached stock ("received") | `unitsReceived`, `receipts[].units` | usable units + faulty units that passed inspection (the engine sells both) |
| unfilled | `backlog` | **units** of customer demand not yet served (not a count of orders) |
| units short | `missedSales` | demand a quarter's stock could not fill (summed for the chapter tile) |

## What the player sees

* Before submitting: `#pw-timing` under the quantity — "1,000 units (about 972 reach your stock) · Expected arrival Q3",
  plus "arrives after this quarter's customers", chapter-end and delay-event notes. Follows supplier/shipping/quantity.
* Results: "Orders and deliveries" — unfilled units, recorded receipts per order, the order's due quarter. No claim that
  another choice would have prevented a shortage.
* Next decision: "Your Q2 order is due this quarter: 1,093 of the 1,100 units ordered will reach your stock before
  customers buy." / "…arrived in Q3…" / "Nothing is due this quarter…". Older saves (no order bookkeeping) get an
  aggregate, never an invented order.

## Same-conditions replay

Offered on the free-chapter debrief ("Replay the same conditions"). Same: starting archetype (cash, stock, modifiers),
event order of the chapter, and every external draw — a run started from this release carries `state.conditionsSeed`;
the crisis roll and demand variation of quarter *t* come from `mulberry32(hash(seed, t, channel))`, independent of
anything the player did. Differs: whatever the player decides and its consequences (world memory, backlog, cash).

Evidence: `tests/order-timing.test.mjs` (60 seeds, cautious vs bold decisions, identical crisis ids and demand
variation, including delay and supply-cut events; identical decisions reproduce identical digests); browser runs
compared the saved snapshots of three attempts (identical seed, archetype, scenario order, per-quarter variance and
crisis); identical decisions gave identical results.

Limits: runs started before this release have no seed and are not replayable. The comparison baseline is stored in the
replay's own save and shown at the replay's debrief; after leaving that debrief a finished free run's Continue opens the
Core offer (existing behaviour), so it cannot be re-opened. Paid/grandfathered players moving on to Chapter 2 do not see
the offer. The Help glossary still says "Customer orders still waiting".

## Analytics

New param `run_kind` (`new` | `free_replay` | `same_conditions`) on `game_start`, `run_started`,
`first_turn_complete`, `free_scenario_complete` and every run progress event; new event `replay_same_conditions_start`
(`attempt`). No existing event name or trigger changed. See `docs/analytics/progress-funnel.md`.

## Verification

248 tests pass (golden fixture unchanged: rules untouched); `vite build` clean. Visible Chrome, desktop and 375px, from
`/play` and the `?start=1&industry=fmcg` route, locally and on production: four quarters, supplier/shipping probes,
refresh + resume, debrief, replay twice with identical decisions (identical results) and once changed. Production:
`/api/create-checkout` = available, `/pricing` shows $7.99, the debrief buy button returned the existing live checkout
URL (redirect aborted, no payment).
