# Transport around town

Status: shipped (0.20.0)
Issue: https://github.com/waypoints-pwa/waypoints/issues/105
Builds after: none

## Problem
Journeys and expenses have one kind of transport. A taxi to the museum sits next to a flight to Tokyo:
it can change the time zone of what you add next, it counts as a journey in the trip report, and the
Money tab lumps the metro in with the train tickets.

## Behavior
1. **Two groups of modes on a journey.** The journey form's **How** chips come in two labelled rows:
   - **Between cities**: ✈️ Flight, 🚆 Train, 🚌 Bus, 🚗 Car, ⛴️ Ferry, 🧭 Other (unchanged keys and order).
   - **Around town** (new): 🚕 Taxi, 🚇 Metro, 🚍 City bus, 🚋 Tram.
   A new journey still starts on Flight. Saved journeys keep their mode; nothing is migrated.
2. **The form for a ride around town.** With an around-town mode picked, **From** and **To** are plain
   text fields (no city list, and they don't set a time zone), with placeholders "Hotel" and "Museum".
   Everything else is the same form. Switching back to a between-cities mode brings back the city
   (or airport, for Flight) fields with what was typed kept.
3. **Rides don't move you.** A ride around town never decides the time zone of things added after it
   (`zoneOnDay` skips it). It still shows on the Plan on its day and time, with its own emoji, like any journey.
4. **Trip report.** "N journeys", the mode chips, the time travelling and the longest journey count only
   between-cities journeys. Rides around town get their own line under them: "3 rides around town"
   followed by their mode chips (e.g. "🚕 Taxi × 2 🚇 Metro"). With no rides, no line. With rides but no
   journeys, only the rides line shows. The busiest day still counts every ride (it counts what's planned).
5. **Expense categories.** The expense category `transport` is relabelled **✈️ Journeys** and a new
   category **🚕 Getting around** (`localTransport`) follows it in the chips. The Money tab's category
   bars and the trip report's spending by category show them apart. Existing expenses keep `transport`
   (so an old taxi expense shows under Journeys until someone changes it); nothing is migrated.

Example: a trip with a flight Lisbon → Tokyo (14 h), a train Tokyo → Kyoto and two taxis in Kyoto. The
report says "2 journeys, 16 h travelling" with ✈️ Flight and 🚆 Train chips, then "2 rides around town"
with "🚕 Taxi × 2". An activity added the day after the second taxi is in Kyoto's zone because of the train,
whatever zone the taxis were saved with.

**Mixed versions.** An older app shows the new modes and the new category as "Other" (as `labelOf` already
does) and treats rides like journeys (their time zone is the city's own, so no harm). A report kept on the
server by an older phone has no `local` field: rides are then counted in its journeys. Offline and sync:
nothing new, these are ordinary records.

## Out of scope
- Migrating or re-sorting existing journeys or expenses.
- Linking an expense to a journey or ride, or suggesting a category from the mode.
- Hiding rides from the Plan, Bookings, Connections or the calendar export: they stay as they are.
- A "car around town" mode, walking, bikes or scooters.
- Budgets per category (`specs/trip-budget.md` picks the new category up on its own).

## Constraints
- Records keep unknown modes/categories (`src/domain/records.ts`: `mode` and `category` are open `WORD`s): no validation change, no Dexie version, no link or backup change, no server change.
- Keys are stored in shared trips forever: `taxi`, `metro`, `cityBus`, `tram`, `localTransport` must never be renamed.
- `REPORT_FORMAT` stays 1: `journeys.local` is a new optional field, and `count`/`byMode` keep meaning "journeys" (older apps had no rides). `readReport` must check the new field.
- `src/domain` never imports `src/i18n`.
- All text in both `src/i18n/en/` and `src/i18n/pt/` (the typecheck fails otherwise); Portuguese per the glossary in `specs/translation-layer.md`.

## Context for implementers
- `src/db/types.ts:78` `TRANSPORT_MODES` and `:134` `EXPENSE_CATEGORIES`: the stored keys.
- `src/ui/labels.ts`: `TRANSPORT_MODES` and `EXPENSE_CATEGORIES` label maps (emoji + `m.labels.*`); `labelOf` falls back to "other".
- `src/i18n/en/labels.tsx` and `src/i18n/pt/labels.tsx`: the label words.
- `src/ui/components/fields.tsx:62` `ChoiceChips`: one radiogroup of chips; used for kinds, modes and categories everywhere.
- `src/ui/items/transport.tsx` `TransportForm`: `PlaceField` is `AirportField` or `CityField`; `onZone` sets the zones. `TextField` is in `fields.tsx`.
- `src/domain/itinerary.ts:69` `zoneOnDay` (used by `useItemZone` in `src/ui/items/zone.ts`); tests in `src/domain/itinerary.test.ts` (`describe('zoneOnDay')`).
- `src/domain/report.ts`: `ReportJourneys` (l. 94), `journeysOf` (l. 284), `readReport`'s `journeys` block (~l. 422); tests in `src/domain/report.test.ts` ("lists the stays and journeys", "a kept report").
- `src/ui/components/ReportView.tsx` ~l. 375: the journeys line and mode chips; `m.report.journeyCount` in `src/i18n/en/report.tsx` uses `plural`.
- `scripts/guide/demo-trip.ts:97`: the subway expense (`t.subway`) is a `transport` expense; it becomes `localTransport` so the Money screenshot shows both bars.
- `GUIDE.md` §4 "Stays, transport and activities" (l. 79) and `GUIDE.pt.md`'s same section; Money section for categories.
- Decided: new mode keys `taxi`, `metro`, `cityBus`, `tram`; new category key `localTransport`; `other` stays between cities (so unknown future modes count as journeys); `bus` stays between cities, its label unchanged.
- Don't touch: `src/domain/records.ts`, `src/domain/sync.ts`, `src/db/db.ts`, `server/`, `src/domain/bookings.ts`.

## Tasks
1. **Mode keys and "around town" in the domain**
   - Change: in `src/db/types.ts` append `'taxi', 'metro', 'cityBus', 'tram'` to `TRANSPORT_MODES` (after `'other'`). In `src/domain/itinerary.ts` export `LOCAL_MODES: readonly string[] = ['taxi', 'metro', 'cityBus', 'tram']` and `isLocalRide(r: Pick<Transport, 'mode'>): boolean`. Make `zoneOnDay` filter out local rides before building `arrivals` and `departures`. Add tests in `itinerary.test.ts`: a taxi saved in another zone after a train doesn't change `zoneOnDay`; with only a taxi and no stays, `zoneOnDay` is undefined.
   - Depends on: none
   - Done when: `npx vitest run src/domain/itinerary.test.ts` passes, including the two new tests.
   - Executor: sonnet

2. **Labels and grouped chips on the journey form**
   - Change: in `src/i18n/en/labels.tsx` add to `transport`: `taxi: 'Taxi', metro: 'Metro', cityBus: 'City bus', tram: 'Tram'`, and to `expense`: `transport: 'Journeys'`, `localTransport: 'Getting around'`. In `src/i18n/pt/labels.tsx`: `taxi: 'Táxi', metro: 'Metro', cityBus: 'Autocarro urbano', tram: 'Elétrico'`, `transport: 'Trajetos'`, `localTransport: 'Transportes locais'`. In `src/i18n/*/journeys.tsx` add `betweenCities` ("Between cities" / "Entre cidades"), `aroundTown` ("Around town" / "Na cidade"), `hotel` ("Hotel" / "Hotel"), `museum` ("Museum" / "Museu"). In `src/ui/labels.ts` add the four modes (🚕 🚇 🚍 🚋). Give `ChoiceChips` an optional `groups?: { label: string; keys: K[] }[]` prop: when given, it renders one small heading (`<small className="muted">`) and one `.chips` row per group, still inside the one radiogroup. In `TransportForm` pass the two groups (between cities = every `TRANSPORT_MODES` key not in `LOCAL_MODES`; around town = `LOCAL_MODES`), and when `isLocalRide({ mode })` use `TextField` for From/To with the `hotel`/`museum` placeholders and no `onZone`.
   - Depends on: task 1
   - Done when: `npm run typecheck` and `npm run lint` pass; `grep -c "cityBus" src/i18n/en/labels.tsx src/i18n/pt/labels.tsx src/ui/labels.ts` prints 1 for each file; in `npm run dev`, a new journey shows two labelled chip rows, and picking Taxi turns From/To into plain fields with "Hotel"/"Museum".
   - Executor: sonnet

3. **"Getting around" expense category**
   - Change: in `src/db/types.ts` add `'localTransport'` to `EXPENSE_CATEGORIES` right after `'transport'`; in `src/ui/labels.ts` set `transport` to ✈️ (🚆 in 0.20.0) and add `localTransport: { label: m.labels.expense.localTransport, emoji: '🚕' }` after it (the words come from task 2). In `scripts/guide/demo-trip.ts` change the `t.subway` expense's category to `'localTransport'`.
   - Depends on: task 2
   - Done when: `npm run typecheck` passes and `npx vitest run scripts/guide` passes.
   - Executor: sonnet

4. **Rides apart in the trip report**
   - Change: in `src/domain/report.ts` add `local?: { count: number; byMode: { mode: string; count: number }[] }` to `ReportJourneys` (doc comment: rides around town, left out of the rest). `journeysOf` puts local rides (`isLocalRide`) only in `local` (omitted when there are none; `byMode` most first, same sort as now) and everything else in the existing fields. `readReport` reads `local` with the same checks as `byMode` and `whole(count)`, dropping it when broken. In `src/i18n/en/report.tsx` add `rideCount: (n: number): string => plural(n, 'ride around town', 'rides around town')` (the plural must be given: the default would add "s" to "town") and in `pt/report.tsx` `rideCount: (n) => plural(n, 'viagem na cidade', 'viagens na cidade')`. In `ReportView.tsx` render the rides line plus chips after the journeys block when `journeys.local`, also when `journeys.count` is 0. Tests in `report.test.ts`: the example under Behavior (2 journeys + 2 taxis → `count: 2`, `local: { count: 2, byMode: [{ mode: 'taxi', count: 2 }] }`, longest is the flight even if a taxi were longer), and a kept report with `local` reads back equal; one with `local.count: 'x'` reads without `local`.
   - Depends on: task 1
   - Done when: `npx vitest run src/domain/report.test.ts` passes, including the new tests; `npm run typecheck` passes.
   - Executor: sonnet

5. **Guide, both languages**
   - Change: `GUIDE.md` §4: "**Transport** is a flight, train, bus or ferry" becomes a line that also names rides around town (taxi, metro, city bus, tram), and a sentence that rides don't change the time zone of what you add next. In the Money section (around the `money.png` picture, l. 192), add one sentence that taxis and the metro go under **Getting around**, and journeys between cities under **Journeys**. Same changes in `GUIDE.pt.md` (same sections). Re-run `npm run guide:screenshots` (both languages): `money.png` must show a "Getting around" / "Transportes locais" bar for the subway, and `expense.png` (the Shinkansen expense) shows ✈️ Journeys / Trajetos; no other picture needs to change.
   - Depends on: tasks 2–4
   - Done when: `npx vitest run scripts/guide` passes; every **bold** label added to the guides is found by `grep -rn "<label>" src/i18n`; `git diff --stat docs/guide` shows `money.png` and `pt/money.png` changed.
   - Executor: sonnet

6. **Release bookkeeping**
   - Change: `package.json` (and `package-lock.json`'s top-level version) to `0.20.0` (or the next minor after whatever `main` has). Top entry in `CHANGELOG.md` and `CHANGELOG.pt.md`, e.g. "Journeys can now be rides around town: taxi, metro, city bus or tram. They show on the plan but don't change the time zone of what you add next, and the trip report counts them apart. Expenses have a new **Getting around** category; **Transport** is now called **Journeys**."
   - Depends on: tasks 1–5
   - Done when: `npx vitest run src/domain/changelog.test.ts` passes.
   - Executor: haiku

## Acceptance criteria
- [ ] `zoneOnDay` ignores taxi/metro/cityBus/tram journeys (unit tests in `itinerary.test.ts`).
- [ ] The journey form shows "Between cities" and "Around town" chip rows; with an around-town mode, From/To are plain text fields that don't change the zone (manual check in `npm run dev`).
- [ ] A saved journey with an unknown mode (e.g. `'hovercraft'`) still opens and shows 🧭 Other (manual check, or existing `labelOf` behaviour unchanged).
- [ ] Trip report counts rides apart (`report.test.ts`), and `readReport` keeps a valid `local` and drops a broken one.
- [ ] The expense form offers ✈️ Journeys and 🚕 Getting around; the Money tab shows them as separate bars (`money.png` in the guide).
- [ ] Both languages have every new string (`npm run typecheck`).
- [ ] `package.json` version bumped and changelog entries in both languages (`changelog.test.ts`).

## Verification
`npm run lint && npm run typecheck && npm test && npm run build && npm run smoke`: all pass.
`npm run guide:screenshots` regenerates `docs/guide/money.png` and `docs/guide/pt/money.png`.

## Escalate when
- Any change looks needed in `src/domain/records.ts`, `src/db/db.ts`, `src/domain/sync.ts`, `server/` or `REPORT_FORMAT`.
- Another screen breaks because `TRANSPORT_MODES` or `EXPENSE_CATEGORIES` now has more keys (e.g. a layout that assumed six chips).
- The Portuguese wording conflicts with `specs/translation-layer.md`.
- A check fails twice after a fix attempt.

## Open questions
- None.

## Notes
- Local modes are new keys in the same `mode` field, not a separate flag: no schema change, older apps
  show them as "Other", and a journey is in exactly one group.
- `bus` stays the between-cities bus with its label unchanged, so old journeys keep their meaning; the new
  `cityBus` is the local one. `car` has no local twin (taxi covers it), as decided while speccing.
- Old `transport` expenses aren't moved: we can't tell a taxi from a train ticket. People recategorize if they want.
- `specs/trip-budget.md` (draft) budgets by `EXPENSE_CATEGORIES`; it reads the list, so it gains the new
  category with no work. Not a build-order dependency.
- As shipped: the Portuguese word for a ride is "viagem na cidade" / "viagens na cidade" (report and guide).
  "viagem" is also the glossary's word for a trip; a dedicated glossary entry for "ride" may follow.
- As shipped: calendar export (`MODE_EMOJI` in `src/domain/calendar.ts`) has no emoji for the new modes, so
  rides show 🧭 there, as the spec left calendar export unchanged.
