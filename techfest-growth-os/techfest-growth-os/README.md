# Techfest Growth OS — RISA Labs Growth APM Assignment

# Product focus: Techfest Growth OS

The website is configured only for **Techfest, IIT Bombay**. Its attendance targets,
initiative budgets and funnel are proposed planning figures, not approved plans
or Techfest actuals. CampusFest 2025 is shown only as a separate historical
reference; it is not Techfest's past performance.

**Candidate:** Pratham Pandit · **Institute:** IIT Bombay · **Roll number:** 23B0633
**Selected challenge:** Challenge A — Attendee Growth
**Festival modelled:** Techfest, IIT Bombay (Mumbai) — *for this exercise only; nothing here is an officially approved Techfest plan, budget or partnership.*

---

## 1. Project overview

This submission is a complete attendee-growth plan and a working growth-ops product for Techfest, built as a Growth APM exercise. It has three parts:

1. **`Techfest_Growth_Strategy.pdf`** (also `.pptx`) — the required 3-slide growth strategy.
2. **Techfest Growth OS** — a working analytics dashboard, campaign manager, task manager and embedded AI Growth Analyst: **https://claude.ai/artifact/85KDR5fVtgDX6wYETY63VW**
3. This README, plus a full calculation record in a linked working document (§5, §8).

## 2. Problem statement

Maximise the number of **unique people who actually attend** Techfest — not registrations, not impressions — under a limited budget and a fixed pre-event window, using evidence rather than guesswork to set the target.

## 3. Selected challenge and rationale

Challenge A (Attendee Growth) was selected per the brief. The provided Attendee Dataset gives a full, person-level funnel (identification → registration → confirmation → verified admission) rich enough to ground every number in this submission in real data rather than invented percentages.

## 4. Festival assumptions and context — read this before anything else

**The provided historical dataset is CampusFest 2025 — a different, fictional festival — supplied purely as reference data.** It is *not* Techfest's history. Every conversion rate, CAC and channel benchmark in this submission that is sourced "from the dataset" comes from CampusFest 2025 and is used as a **planning assumption** for Techfest, never presented as Techfest's own past performance. Techfest's own campaign records (§7) are **simulated planning data**, clearly flagged `is_simulated: true` in the schema, representing where a real Techfest growth team's campaigns might realistically stand partway through a 16-week pre-event cycle.

Festival identity used throughout: **Techfest, IIT Bombay**, Mumbai, two-day event. City choice (Mumbai) is justified in the Slide-1 deck and the linked calculation doc (§8) using independent public research (Mumbai college density, Mood Indigo precedent, Mumbai suburban rail connectivity) — not from the CampusFest dataset, which contains no city information at all.

## 5. Historical dataset analysis (CampusFest 2025 reference)

Full analysis lives in the linked calculation document (§8 below); headline figures:

| Stage | Actual (CampusFest 2025) |
| --- | --- |
| Identified external people | 3,625 |
| Registrations (external) | 2,800 |
| Confirmed registrations | 2,500 |
| Unique verified external attendees | 2,050 |
| Marketing spend | ₹274,000 |

Cleaning rules applied before any aggregation: excluded `internal`/`staff`/`test` person types; deduplicated exact-ID import copies (`history_id`, `activity_id`, `event_id`); took the **latest `effective_at` version per `registration_id`** for status; counted attendance only where `result=admitted` **and** `verification=verified`; attributed each registration to its own `campaign_id` (first-touch, one campaign per registration — no double-counting across channels). Biggest finding: **confirmed-registrant no-shows (23%) were a bigger leak than registration volume (10.7% registration→confirm loss)**, and the two weakest-economics channels (Paid Social, Creator Partners) took 55% of spend for 25% of attendance.

## 6. Data dictionary

### 6a. Source reference dataset (CampusFest 2025, as provided)
See `docs/field_guide_reference.md` (reproduced from the dataset's own "Field guide" sheet) for the full table/field list across `event`, `targets`, `campaigns`, `campaign_daily`, `people`, `lead_interactions`, `registrations`, `registration_history`, `checkins`.

### 6b. Techfest Growth OS's own data model (simulated, `data/*.json`)

**`campaigns`** (one doc per campaign, keyed by `id`):

| Field | Type | Meaning |
| --- | --- | --- |
| `id`, `name`, `channel` | string | Stable key, display name, channel code (maps to a `CHANNEL_BENCHMARKS` entry in `analyst.js`) |
| `owner`, `status` | string | Owner name; `Planned`/`Active`/`Paused`/`Completed` |
| `start_date`, `end_date` | date | Campaign window, used for pacing-based forecasting |
| `budget`, `spend` | number (₹) | Approved budget vs. spend to date |
| `target_identified/registrations/confirmed/attendees` | number | Proposed Techfest targets for this campaign (derived from the Slide-1 model) |
| `actual_identified/registrations/confirmed/attendees` | number | Progress to date (simulated). `actual_attendees` is genuinely `0` for every campaign because Techfest hasn't happened yet in this exercise — the chatbot is instructed to explain this rather than call it underperformance |
| `notes`, `is_simulated` | string, bool | Free text; `is_simulated` always `true` for data created by this submission |

**`tasks`**: `id, title, campaign_id, owner, deadline, priority (High/Medium/Low), status (Not Started/In Progress/Done), comments[], is_simulated`.

**`targets`** (singleton `targets_v1`): `historical_reference_actual_attendees, base_case_target, stretch_case_target, base_case_budget, stretch_case_budget, committed_target, notes`.

### 6c. Key formulas (implemented in `app/js/analyst.js`, function `deriveMetrics`)

```
registration_conversion   = actual_registrations / actual_identified
confirm_rate              = actual_confirmed / actual_registrations
pacing_fraction            = clamp(days_elapsed_in_campaign / total_campaign_days, 0.12, 1)
forecast_confirmed_final   = min(actual_confirmed / pacing_fraction, target_confirmed * 1.3)
forecast_attendees         = round(forecast_confirmed_final * channel_benchmark_showup_rate)
cost_per_forecast_attendee = budget / forecast_attendees
on_track_ratio             = forecast_attendees / target_attendees
```
`channel_benchmark_showup_rate` is the CampusFest-reference show-up rate for that channel (§5), used as the planning assumption until Techfest has its own post-event data.

## 7. Growth strategy

See the 3-slide deck for the full narrative. In one paragraph: Mumbai's college density and Mood Indigo precedent put plenty of addressable demand within reach; CampusFest's reference data shows that demand response differs hugely by channel (69–108 ₹/attendee for owned/referral channels vs. 274–337 ₹/attendee for paid/creator channels) and that the single biggest fixable leak is the 23% no-show rate among *confirmed* registrants, not top-of-funnel reach. Techfest's plan therefore prioritises scaling the cheap, high-intent channels and fixing show-up rate, while only optimising (not blindly scaling) the two weak-economics channels.

## 8. Base-case and stretch-case calculations

**Full step-by-step calculations, data-cleaning methodology, segment sizing, sensitivity analysis and the Slide-1 content draft are in this linked working document** (12 sections, built and verified during this exercise): **https://claude.ai/artifact/XuQZuk39Z4QAQGFmeL2kLe**

Headline reconciliation (CampusFest-reference-based Slide-1 model → Techfest proposed targets, identical numbers, just relabelled since nothing Techfest-specific exists yet to project from):

| Metric | Base case | Stretch case |
| --- | --- | --- |
| Reach (identified) | 4,368 | 5,691 |
| Registrations | 3,522 | 4,605 |
| Registration conversion | 80.6% | 80.9% |
| Attendance conversion (confirmed→attended) | 82.9% | 86.3% |
| **Actual unique attendees** | **2,766** | **3,766** |
| Incremental vs. 2,050 historical reference | +716 (+34.9%) | +1,716 (+83.7%) |
| Total marketing budget | ₹313,587 | ₹378,023 (+₹20,000 Strategy-2 tooling = ₹398,023 fully loaded) |
| Cost per actual attendee | ₹113 | ₹100 |

## 9. Five prioritised growth initiatives

| Rank | Strategy | Incremental attendees | Budget | ICE |
| --- | --- | --- | --- | --- |
| 1 | Referral-led group attendance | +365 | ₹10,315 | 8.0 |
| 2 | Registration→attendance conversion campaign (enabling, embedded in 1/3/4/5, not additive) | ~327 | ₹20,000 | 7.7 |
| 3 | Inter-college ambassador network expansion | +355 | ₹16,030 | 7.7 |
| 4 | College partnerships & student communities | +447 | ₹16,551 | 7.3 |
| 5 | Performance marketing & creator partnerships (optimise, don't blind-scale) | +367 | ₹57,305 | 6.7 |

Full rationale, risks, timelines and owners: see Slide 2 of the deck and §12 of the linked calculation document.

## 10. Prioritisation framework

**ICE** (Impact / Confidence / Ease, each 1–10, simple average) — chosen over RICE because Techfest's own campaigns have no "Reach" figure independent of the budget/spend already captured in Impact, and ICE is faster to defend verbally in an interview, where the ask is "why this order" rather than a precise score.

## 11. KPI definitions and formulas

See §6c above for the core formulas. Dashboard-displayed KPIs: forecast unique attendees, registrations-to-date, spend-to-date vs. budget, cost per forecast attendee, registration conversion, confirm rate, forecast CAC per campaign, on-track ratio vs. base/stretch target.

## 12. Dashboard functionality

The **Overview** tab shows the proposed Techfest base and stretch attendance
targets, budgets, venue utilization, the base-case funnel, ranked strategy
contributions and clearly labelled CampusFest reference evidence. It does not
present simulated campaign data as current Techfest performance. The strategy
tab includes owners, risks, scale/stop thresholds and a proposed 30/60/90-day
rollout. The simulator starts from the base-case assumptions and labels its
outputs as directional planning estimates.

The site remains dynamic: initiative and task edits persist locally or through
the available app data store, and the navigation, charts and responsive layout
are retained. The dashboard's proposed targets remain distinct from editable
initiative progress.

## 13. Campaign and task management functionality

**Campaigns tab:** create / edit / delete campaigns; set owner, budget, dates, status (`Planned/Active/Paused/Completed`), and all funnel-stage targets and actuals; notes field. **Tasks tab:** create / edit / delete tasks; link to a campaign; owner, deadline, priority, status, append-only comments; inline status dropdown; automatic overdue flagging (red, "(overdue)") and a pending/overdue count summary. Both persist via the artifact's `db` capability (or `localStorage` as an automatic, clearly-flagged fallback — see §15).

## 14. AI chatbot architecture and capabilities

**The honest architecture note (read this — it matters for how "real LLM integration" was interpreted):** this app is a Claude Artifact, which runs in a sandboxed browser frame whose content-security policy **blocks all outbound `fetch`/`XHR`/`WebSocket` to any third-party host** (confirmed directly against the platform's own documentation before building). That means a client-side call to an external LLM API (OpenAI, Gemini, etc.) literally cannot execute here — this is a platform constraint, not a missing API key, and claiming otherwise would mean faking a "live AI integration" that the brief explicitly asked not to fake.

So the real-LLM path uses the Claude Artifact platform's own **`sample` capability** (`claude.use("sample")`), which lets this page ask Claude directly, **with tool-calling**, grounded entirely in this app's live data:
- `get_totals`, `get_campaigns`, `get_bottlenecks` — read-only tools returning the exact computed metrics from §6c
- `simulate_budget_change` — runs the same what-if model the deterministic engine uses
- `propose_task`, `propose_budget_change` — **draft-only**: these never write to the database themselves; they return a drafted change that the UI renders as a confirm/dismiss card, and only the user's click calls `Store.saveTask`/`Store.saveCampaign`

**Graceful fallback:** if `sample` is not granted in a given viewing context (shown via a status note in the Analyst tab), the chatbot falls back automatically to a **deterministic analysis engine** — the exact same functions the AI's tools call — so every answer is still computed from real, live data, never hardcoded, with or without the LLM layer. This was verified directly (§16) by unit-testing the deterministic engine against the seeded data.

Capabilities demonstrated: performance analysis (best/cheapest/most-expensive campaign), diagnosis (bottleneck flags, segment comparison), recommendations (prioritisation calls), follow-up memory (pronoun resolution — "What if we increase **its** budget by 20%?" resolves to the last-discussed campaign), execution hooks (propose task / propose budget change, with confirmation), and honest uncertainty handling (explicit "I can't answer that from the current data" fallback, and fact/calculation/assumption/forecast/recommendation tags on every answer).

## 15. Database schema and data flow

`app/js/data.js` wraps two interchangeable backends behind one `Store` API:
1. **Primary:** the Claude Artifact `db` capability — `campaigns/{id}`, `tasks/{id}`, `targets/targets_v1`, declared with `write:"interact"` so the signed-in viewer can edit, `read:"view"` for shared visibility. This is genuinely persistent (survives refresh, reachable from other devices/sessions as the owner).
2. **Fallback:** browser `localStorage` under one key, used automatically if `db` isn't granted in a given context (e.g. previewing outside claude.ai) — still demonstrates full CRUD + persistence-across-refresh, but scoped to that one browser only. The sidebar's connection status line (`● Connected · data persists` vs. `○ Local demo mode`) always tells you which one is active.

Flow: `index.html` loads `seed.js` (embedded JSON seed) → `data.js` (`Store.init()`, seeds the backend once if empty) → `analyst.js` (pure functions: metrics, forecasting, chat tools) → `app.js` (rendering, CRUD, chat UI). Every write goes through `Store.save*`/`Store.delete*`, followed by `refreshAll()`, which re-derives `DATA` from scratch and re-renders everything — there is no separate cached "dashboard state" to go stale.

## 16. Technology stack

- **Frontend-only, no backend server:** self-contained HTML/CSS/vanilla JavaScript, published as a Claude Artifact (`app/index.html`, `css/style.css`, `js/*.js`).
- **Charts:** Chart.js (via cdnjs, one of the artifact platform's allow-listed script hosts).
- **Persistence:** Claude Artifact `db` capability (fallback: `localStorage`).
- **AI:** Claude Artifact `sample` capability (fallback: deterministic JS engine, `analyst.js`).
- **Slides:** Python (`python-pptx` + matplotlib for chart images), converted to PDF with LibreOffice headless.

**Why not the suggested Next.js/Supabase/Vercel stack:** this exercise ran in a sandboxed environment with no outbound package-registry access (`npm`/`pip` install blocked) and no deployment credentials, so a framework requiring `npm install` or a live cloud database could not actually be built and deployed from here. The Claude Artifact platform's own `db`/`sample` capabilities give equivalent persistence and AI integration **and** a working, immediately-accessible deployment URL without either dependency — which matched "prioritise working functionality... over unnecessary technical complexity" better than scaffolding a stack that couldn't actually run end-to-end in this environment. This trade-off is stated plainly rather than hidden.

## 17. Setup instructions

No setup needed to view/use it: open **https://claude.ai/artifact/85KDR5fVtgDX6wYETY63VW**. To run the raw files elsewhere: serve `app/` as static files (e.g. `python3 -m http.server` from inside `app/`) — the `db` and `sample` capabilities will simply resolve to `null` outside claude.ai, and the app automatically falls back to `localStorage` persistence and the deterministic analyst engine, so it still fully functions.

## 18. Environment variables and API key configuration

**None required.** There is deliberately no API key field anywhere in the app: given the fetch-blocking CSP (§14), a "paste your Gemini/OpenAI key here" field would be fake — it could never actually reach that provider from inside this artifact. The AI layer instead uses the host platform's built-in `sample` capability, which needs no key or environment variable from the user at all.

## 19. Deployment instructions

Already deployed: publishing *is* the deployment on this platform. The app is a live, owner-accessible page at the URL in §17; no build step, server or hosting account needed. To redeploy after editing the files in `app/`, republish them as a new version of the same artifact (`mcp__claude-artifacts__publish_files`, same slug).

## 20. Data sources and assumptions

- **Historical facts:** CampusFest 2025 dataset (provided), after the cleaning rules in §5/§8.
- **External research facts (cited in the deck and linked doc):** University of Mumbai college/enrolment figures, Mood Indigo attendance precedent, Mumbai suburban rail ridership.
- **Explicit planning assumptions (not sourced, flagged throughout):** reach-growth multipliers, show-up-rate uplifts, spend-scaling exponents, the ~3,000/day capacity ceiling, segment addressable-market sizes for two of five segments, walk-in growth multipliers. Full list in §10 of the linked calculation document.
- **Simulated data:** every Techfest campaign/task/target record in `data/*.json` (`is_simulated: true`) — invented for this exercise to give the product something real to display and compute against, explicitly not Techfest's actual plans.

## 21. Testing performed

- **Unit-tested the entire metrics/forecast/diagnosis engine in Node** against the seeded data (not just eyeballed): verified `deriveMetrics` (pacing, forecast, CAC), `onTrackCheck`, `bestCampaignByAttendees`/`lowestCacCampaign`/`highestCacCampaign`, `bottleneckDiagnosis` (correctly flags the Performance Marketing & Creator campaign), and `simulateBudgetChange` all produce correct, internally-consistent numbers.
- **Unit-tested the deterministic chatbot parser** against representative questions, including the brief's own example ("Which campaign is performing best?" → "What if we increase its budget by 20%?" — confirmed the pronoun-follow-up correctly resolves to the previously-named campaign), a two-campaign comparison, an unanswerable question (confirmed it declines rather than guessing), and a task-creation request (confirmed it drafts rather than writing directly).
- **Unit-tested the persistence layer's `localStorage` fallback path** end-to-end in Node: seed → list → update a campaign's spend → re-list and confirm the change → delete a task → re-list and confirm the count dropped.
- **Syntax-checked every JS file** (`node --check`) after every edit.
- **Not tested:** live click-through of the rendered UI (charts, modals, buttons) in an actual browser, and the live `db`/`sample` capability paths against the real platform backend — this session had no connected browser tool available. The code against both is written directly to the platform's documented capability API and degrades to the tested fallback paths automatically if either is unavailable, but a first real session should click through the 11 QA scenarios listed in the assignment brief directly.

## 22. Known limitations and future improvements

- No browser was available in this session to visually QA the rendered charts/modals — please click through once after opening.
- The AI layer's "real LLM" path depends on the `sample` capability being granted in the viewing context; if it silently fails for a reason other than `not_granted`, the fallback still engages but the status note may not update until the next message.
- Forecast formula (§6c) is a simple pacing-based projection, not a full statistical model — reasonable for a planning tool, not a substitute for in-flight campaign-tracking software.
- Segment addressable-market sizes for 2 of 5 segments are deliberately left unquantified (risk of double-counting overlap) rather than guessed — see §10 of the linked calculation doc.
- Multi-touch attribution isn't possible from the source data (first-touch only) — channel-level numbers are acquisition *credit*, not sole causation.
- A real production build would move the deterministic engine's channel benchmarks from hardcoded constants into the `targets` collection so they can be edited without a code change.

---

### File map
```
/techfest-growth-os
  /app                 — the published Growth OS source (index.html, css/, js/)
  /data                — seed JSON (campaigns, tasks, targets) + field-guide reference
  /docs                — Techfest_Growth_Strategy.pdf / .pptx, chart source images
  README.md            — this file
```

## Techfest-only website

### Product overview
The website is configured solely for the proposed **Techfest, IIT Bombay**
growth plan. It does not include alternate event profiles. Techfest targets and
initiative budgets are planning estimates, while CampusFest 2025 is clearly
labelled as a different festival's historical reference.

### Main features
- Techfest base/stretch targets, budgets, capacity and planning funnel
- Attendance scenarios chart and ranked strategy contributions
- CampusFest reference insights with clear separation from Techfest results
- Initiative cards and table, filtering, pause/resume and create/edit/delete
- Strategy owners, risks, scale/stop thresholds and 30/60/90-day rollout
- What-if simulator based on the deck's base-case assumptions
- Kanban and list task workspaces with initiative, owner and priority filters
- Techfest planning analyst with proposed-vs-actual caveats

### Tech stack
- Vanilla HTML, CSS and JavaScript
- Chart.js, bundled locally
- Browser `localStorage` persistence with automatic fallback
- Optional Claude Artifact database and sampling integration in the prior
  deployment architecture
- Local royalty-free Unsplash-derived event photography

### Calculation methodology
- Reach and engagement are unique-person campaign fields
- Registrations and confirmations are deduplicated in-product counts
- Cost per registration = spend / registrations
- Cost per attendee = spend / forecast or actual attendees
- Attendance conversion = attendees / registrations
- Forecast attendance uses campaign pacing and channel show-up assumptions
- Total forecast attendance is capped at confirmed unique people and event capacity
- Campaign attribution is not presented as causal incremental impact
- All demo campaign, event and target data is simulated planning data

### AI functionality
The deterministic analyst answers only from the current `DATA` snapshot. It
supports best/worst campaign analysis, bottleneck diagnosis, target gaps,
budget interpretation and task-drafting confirmations. No important change is
executed before confirmation.

When run inside a Claude Artifact host that grants the `sample` capability,
the original platform integration can format live-data analysis. Outside that
host, the transparent deterministic engine remains fully functional.

### Environment setup
No API key is required for local use. Serve `app/` from a static web server:

```powershell
cd app
python -m http.server 4173
```

Open `http://localhost:4173`.

### Google Gemini backend
The chatbot uses a local Node proxy so the API key is never sent to browser
JavaScript or committed to source. Configure the ignored `.env` file:

```env
GEMINI_API_KEY=your_new_gemini_key
GEMINI_MODEL=gemini-3.8-flash
PORT=4173
```

Start the product with:

```powershell
npm start
```

The backend exposes `/api/chat` and `/api/status`. If Gemini is unavailable or
rate-limited, the chatbot transparently falls back to the deterministic
current-data engine.

### Testing performed
- JavaScript syntax checks for all app scripts
- Fresh browser load and local demo migration
- Dashboard, campaign cards, campaign edit modal, strategy, simulator, task
  Kanban and analyst chat browser checks
- Data consistency check that forecast attendance does not exceed confirmed
  people or event capacity
