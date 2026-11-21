# First-sale funnel — what to measure and how

Goal: find out whether someone who has played a meaningful decision pays to continue. **Primary outcome: a
confirmed paid order. Main diagnostic: unique, purchase-eligible players who actually saw the offer.**

Source of truth for money: **Lemon Squeezy confirmed live orders** (test mode off). GA4 is the source for *where
people stop*; it cannot be the source for sales (see "What GA4 can and can't prove").

## Events (all through the existing GA4 tag; no new vendor, no personal data)

| Event | When it fires | What it proves |
|---|---|---|
| `pregame_view` | `/play` start page rendered | a visit to the game entry page |
| `run_started` | first quarter of a campaign run begins (once per run) | a campaign run exists |
| `turn_completed` (`turn`, `chapter`) | a quarter resolved (once per run+quarter) | a quarter was played |
| `chapter_completed` | the chapter summary was reached (once per run+chapter) | the chapter was finished |
| `free_scenario_complete` | the free FMCG Chapter 1 ended on the access boundary | the player reached the debrief offer |
| `core_offer_view` | the priced offer **was on screen** (see below) | the offer was seen |
| `checkout_start` | the server created a checkout and this browser is being sent to Lemon Squeezy | **a hand-off to checkout.** Not that the page rendered, that anything was typed, or that anyone paid |
| `purchase_confirmed` | back on `/success`, the server confirmed a signed **live** Lemon Squeezy order for this browser's checkout | a verified live sale, seen in a browser that GA4 can join |

`core_offer_view` fires only when the priced button/dialog is really visible: the pricing page and Chapter 1 debrief
use an `IntersectionObserver` on the priced button (≥ 90 % visible, once per page load); the offer dialog and the
Electronics preview fire when they are rendered/revealed. `paid_offer_open` is the older "someone asked for the
dialog" event — keep it out of funnels; `core_offer_view` is the impression.

### Parameters on the offer events (`core_offer_view`, `checkout_start`, `purchase_confirmed`)

| Parameter | Values |
|---|---|
| `placement` | `pricing`, `chapter_1_debrief`, `locked_industry`, `industry_preview`, `play_access`, `nav`, `hud`, `locked_mode`, `resume_locked`, `certificate` (`unknown` on `purchase_confirmed` if the claim predates this release) |
| `offer`, `offer_version`, `price`, `currency` | `core`, `core-2026-11-p799`, `7.99`, `USD` — generated from `OFFERS.core`. A later price change gets a new `offer_version` |
| `eligibility` | `eligible` (new potential purchaser), `owner` (already paid/restored/promo), `prelaunch_run` (has a campaign saved before packaging — may finish free), `internal` (owner/test browser) |
| `industry_id`, `chapter`, `source` | existing identifiers (`fmcg`/`pharma`/`electronics`, chapter number) |
| `value`, `currency` (`purchase_confirmed` only) | the verified base amount paid (before tax), from the provider order |
| `traffic_type` | `internal` on every event from a `?stats=off` browser or an automated browser |

**Never sent:** email, claim/order/checkout IDs, codes, payment data. The order ID is used only inside the browser to
avoid double counting.

### Create the custom definitions once (GA4 → Admin → Custom definitions → Event-scoped)

`placement`, `eligibility`, `offer_version`, `industry_id`, `chapter`, `price`, `value`. Also create the **internal
traffic data filter** (Admin → Data settings → Data filters → "Internal Traffic") keyed on `traffic_type = internal`
and activate it after testing. Until the definitions exist, GA4 explorations can't break results down by them.

## The exploration (GA4 → Explore → Funnel exploration)

Settings: **Open funnel: off** (strict order), **Show elapsed time: on**, **Make open funnel** off, Breakdown as below,
Segment: *eligible users* (User segment → condition: event `core_offer_view` or `pregame_view` with
`eligibility = eligible`; to be strict, **exclude** events where `eligibility` ≠ `eligible` and `traffic_type` =
`internal`). Date range: the day the $7.99 offer went live → today (use *since launch*, not a rolling window, and
write the launch date next to the numbers).

Steps (metric = **Active users**, i.e. unique users):

1. `pregame_view` — reached `/play`
2. `run_started` — started a campaign run
3. `turn_completed` where `turn` = 1 — completed a first quarter *(use the `turn` event parameter; for the funnel
   it is the first quarter of Chapter 1)*
4. `free_scenario_complete` — finished free Chapter 1
5. `core_offer_view` — saw the offer (any placement)
6. `checkout_start` — handed off to checkout
7. `purchase_confirmed` — verified live purchase seen in this browser

**Breakdown by placement:** add *Event parameter → placement* as the breakdown dimension (shows where offer views and
checkout starts happen). **By device:** switch the breakdown to *Device category*.

### Second exploration: people who never play the free chapter (direct buyers and locked-industry visitors)

A separate **Funnel exploration** (Open funnel **on**, because these visitors skip steps):

1. `core_offer_view` with `placement` ∈ {`pricing`, `locked_industry`, `industry_preview`, `play_access`, `nav`}
2. `checkout_start` (same placement set)
3. `purchase_confirmed`

Breakdown: `placement`, then `device category`. Compare each placement's step 1 → 2 rate; the pricing page and the
debrief should be the strongest.

Also build a **Free-form table**: rows = `placement`, columns = `core_offer_view` users, `checkout_start` users,
`purchase_confirmed` users — the compact scoreboard.

### Sanity checks before trusting any number

* `core_offer_view` users ≈ users who reached the surface. If `placement = chapter_1_debrief` is far below
  `free_scenario_complete`, the offer is below the fold on that device — check the mobile layout first.
* `eligibility` ≠ `eligible` rows are existing players and the owner. They are in the data on purpose (so you can see
  them) but out of every conversion rate.
* `purchase_confirmed` should be **≤** Lemon Squeezy live orders. It misses buyers who never returned to `/success`
  in the same browser. A *higher* number is a bug — investigate.

## What GA4 can and can't prove

* GA4 sees the **browser**. `purchase_confirmed` fires only when the buyer lands on `/success` in the browser that
  started the checkout *and* the server has a verified live order for that checkout. Buyers who close the tab after
  paying, switch device, or block analytics are real sales GA4 never sees; restore flows and refreshes are
  deliberately not counted.
* There is no reliable join between a GA4 user and an order beyond that same-browser return. Do not infer
  attribution from timestamps.
* Therefore **sales and revenue come from Lemon Squeezy** (Orders → filter *Live mode*, product *Core Game Pass*,
  status *Paid*, exclude refunded). GA4 answers "how many eligible people saw the offer and how far did they get".
* Test-mode checkouts are never counted: the production deployment only accepts live orders and the success page
  sends `purchase_confirmed` only for `mode: live`.

## Net revenue per eligible offer viewer

```
net revenue per eligible offer viewer
  = (Σ Lemon Squeezy LIVE paid orders since launch, base price − refunds − provider fees, excluding legacy/other products)
    ÷ (GA4 unique users with core_offer_view, eligibility = eligible, since launch)
```

* Numerator: Lemon Squeezy → Orders, *Live* mode, product *Core Game Pass*; subtract refunded orders and
  Lemon Squeezy's fee (merchant-of-record fee + payment processing) shown per order. Tax is collected for the
  authorities and is **not** revenue.
* Denominator: GA4 funnel step 5 for the same dates (**users**, not events).
* Report it with the date range and the offer version (`core-2026-11-p799`). Because purchases by people who never
  appear as eligible viewers (e.g. a returning buyer who skips the offer) also land in the numerator, label the
  figure "per eligible offer viewer, upper bound" until you have checked that few such orders exist.

## Pre-launch numbers (historical aggregates — not unique players)

The public counters (117 campaigns, 358 completed quarters) come from `/api/community`: distinct *run IDs* with at
least one completed quarter and distinct run+scenario completions. They are **not** unique people and **not** offer
impressions; do not use them as the top of this funnel.

## First numbers to review after launch (in this order)

1. Unique eligible offer viewers (`core_offer_view`, `eligibility = eligible`) — by placement and device
2. Checkout starts (`checkout_start`) and the viewer → start rate
3. Confirmed live paid orders (Lemon Squeezy) vs `purchase_confirmed`
4. Net revenue per eligible offer viewer
