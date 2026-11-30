# Photos by city

Status: shipped (0.19.0)
Issue: https://github.com/waypoints-pwa/waypoints/issues/102
Builds after: none

## Problem
A photo can belong to the whole trip or to one item (a stay, journey, activity, place or expense).
Many photos are of a city rather than of one item: a walk around Lisbon, a street in Kyoto. Today they
go on the whole trip, where photos from every city end up mixed together.

## Behavior
**Belongs to.** When photos are added on the 📎 Files tab, the **Belongs to** list gets a **Cities**
group. It comes right after "The whole trip" and before the item groups. It lists the trip's own
cities: the `city` of its stays, activities and places. Each city is listed once, even if it is spelled
differently in different places ("Lisbon", "lisbon "), in the order they come up in the trip (earliest
stay or activity first). Cities only places have come last, by name. Each option reads `🏙️ Lisbon`.
Nothing is picked for you: the list starts on "The whole trip", as it does today.

Example: a trip with a stay in Lisbon (1 May), an activity in Sintra (3 May) and a saved place in
Porto shows **Cities**: 🏙️ Lisbon, 🏙️ Sintra, 🏙️ Porto. Pick Sintra, add 5 photos, and all 5 belong to
Sintra.

- **Photos only.** The Cities group shows only when the files picked are photos, never for documents.
- **Change it later.** A photo's edit page (`AttachmentFormPage`) has the same Belongs to list with
  Cities. A photo can move from an item or the whole trip to a city, and from a city to an item or the
  whole trip. A photo belongs to one thing only: moving it clears what it belonged to before.
- **A city that's no longer in the trip** (its stay was deleted or renamed): the photo keeps its city.
  It still shows under that city, and on its edit page the Belongs to list still offers that city, so
  saving doesn't move it by accident.
- **No cities in the trip:** the Cities group is left out.
- **Files tab, Photos view.** A **Cities** heading comes after Whole trip and before Stays, with one
  section per city that has photos, titled `🏙️ Lisbon`. Sections of cities with a stay or activity go by
  their first day; the rest (cities only places have, and cities no longer in the trip) come after
  them, by name. As for items, a section shows 3 photos, and **See all N ›**
  opens `/trips/<id>/photos/city/<city>` (the city's name, URL-encoded). That page has the title
  `🏙️ Lisbon`, the photo count and all the city's photos by day.
- The Cities group page `/trips/<id>/photos/cities` shows every city photo by day, under the title
  **Cities**.
- A city page for a city that's neither in the trip nor on any photo shows `ItemGone`, with Back to
  `photos?view=photos`. A city in the trip with no photos shows "No photos here any more.", as items do.
- Item pages, the Documents view, the trip report and the photo's own page don't change.
- **Older app versions** don't know the field: they show a city photo with the whole trip. If one moves
  it to an item, the record keeps the city as well as the item. The item wins: the photo shows on the
  item, not under the city.
- Offline and sync: nothing new. The city is a field on the photo's record, which syncs through the
  server like the rest of it. Links and trip files carry no photos, as today.

## Out of scope
- Documents belonging to a city.
- Searching the built-in city list, or typing a city that isn't on the trip.
- Guessing the city from the photo's date or GPS.
- Journeys' `from`/`to` as cities (a flight's are airports, "Tokyo (NRT)").
- City photos on item pages, in the trip report, or in the photo viewer's prev/next order (unchanged).
- Choosing several photos and setting their city at once.

## Constraints
- Attachment records: add an optional field only (`city`); never strip unknown fields. No new table,
  no Dexie version, no `LINK_VERSION` or `BACKUP_VERSION` change: attachments aren't in links, and
  backups already keep all their fields.
- The server runs `src/domain/records.ts`: the new field is `optional`, so older records pass. Older
  servers check only the fields they know, so they take records with `city` and keep them.
- All writes through `src/db/attachments.ts` (`addAttachments`, `updateAttachment`).
- Text on screen through `m`, in `src/i18n/en/` and `src/i18n/pt/` (the typecheck fails if they differ).
- `src/domain` never imports `src/i18n`.

## Context for implementers
- `src/ui/components/Attachments.tsx`: `BelongsToField` (the list), `AddAttachments` (adding; `choose`
  is the Files tab). `src/ui/items/attachments.tsx`: `AttachmentForm` (editing; `target` state, saves
  with `updateAttachment(a.id, { …, ...parseTarget(target), wholeBooking })`).
- `src/ui/attachments.ts`: `targetOf` / `parseTarget` turn what a file belongs to into the `<select>`
  value (`'table:id'`, or `''` for the whole trip) and back; `ownerFinder` finds the item.
- `src/db/attachments.ts`: `AttachedTo` and `placed()` (writes all of `itemTable`, `itemId`,
  `wholeBooking`, so a move clears the rest). `src/db/attachments.test.ts` "move between items and the
  whole trip" is the pattern for new tests.
- `src/ui/fileGroups.ts`: `FILE_GROUPS`, `sectionFiles` (sections per item, `seeAll` paths);
  `src/ui/fileGroups.test.ts` has its tests.
- `src/ui/pages/PhotosPage.tsx` (Files tab), `src/ui/pages/PhotoGroupPage.tsx` (`PhotoGroupPage` for
  `photos/:group`, `PhotoItemPage` for `photos/:group/:itemId`; routes in `src/App.tsx`, unchanged).
- `src/domain/places.ts`: `fold()` for comparing names (case, accents, spaces). The trip report has a
  similar private `citiesOf` in `src/domain/report.ts`: leave it alone (report format).
- `useTrip()` lists (`t.stays`, `t.activities`, `t.places`) hold live records only.
- Decided: the stored value is the city's name as shown (trimmed), compared with `fold()`. The
  `<select>` value for a city is `'city:' + name`. The emoji is 🏙️.

## Tasks

1. **`tripCities` helper**
   - Change: in `src/domain/places.ts`, export `interface TripCity { name: string; day?: string }` and
     `tripCities(sources: { city?: string; day?: string }[]): TripCity[]`. Trim each `city`; skip empty
     ones. One entry per `fold(name)`. Its `name` is the spelling of its earliest-dated source (undated
     after dated, input order on ties); its `day` is the earliest day among its sources (none if all are
     undated). Order: by `day`, those with no day last, ties by `name` (plain `<` compare). Tests in
     `src/domain/places.test.ts`: empty list; blanks skipped; "Lisbon" and " lisbon" merge into one,
     keeping the earlier one's spelling; "São Paulo" and "Sao Paulo" merge; the order is by day, then
     undated by name.
   - Depends on: none
   - Done when: `npx vitest run src/domain/places.test.ts` passes, with the cases above.
   - Executor: haiku

2. **`city` on attachment records**
   - Change: `src/db/types.ts` `Attachment`: `city?: string` with a doc comment ("For a photo: the city
     it belongs to, when it belongs to no item. Versions before 0.19.0 show it with the whole trip.").
     `src/domain/records.ts` `SPECS.attachments`: `city: optional(SHORT)`. `src/db/attachments.ts`:
     `AttachedTo` gets `city?: string`; `placed()` returns `city: undefined` with an item, otherwise
     `city: to?.city?.trim() || undefined` (and no item fields). Tests in `src/db/attachments.test.ts`:
     add to a city; move item → city clears `itemTable`/`itemId`/`wholeBooking`; city → item clears
     `city`; city → whole trip clears `city`; saving a photo with the same city again changes nothing
     (`updatedAt` stays). One test in `src/domain/records.test.ts`: an attachment with a 201-character
     `city` is refused, one with `city: 'Lisbon'` passes.
   - Depends on: none
   - Done when: `npx vitest run src/db/attachments.test.ts src/domain/records.test.ts` passes.
   - Executor: sonnet

3. **Targets and sections for cities**
   - Change: `src/ui/attachments.ts`: `targetOf` returns `'city:' + a.city` when there's no item and
     `a.city` is set; `parseTarget` turns `'city:<name>'` into `{ city: name }` (split at the first `:`
     only). Add `cityOf(a): string | undefined` (the trimmed city, only when `itemTable`/`itemId` are
     unset) and `tripCityList(t): TripCity[]` (`tripCities` over stays by `checkInDate`, activities by
     `date`, places with no day). `src/ui/fileGroups.ts`: `FileGroup` becomes `'trip' | 'cities' |
     AttachableTable`; `FILE_GROUPS` gets `{ key: 'cities', label: m.files.groups.cities }` right after
     `trip`. `sectionFiles` takes an optional third argument `cityOf?: (x: T) => TripCity | undefined`,
     used only for files with no owner: group `cities`, key `city:<fold(name)>`, title the name, emoji
     🏙️, `day` from the TripCity, `seeAll` `['photos', 'city', encodeURIComponent(name)]`.
     `src/i18n/en/files.tsx` `groups.cities: 'Cities'`, `src/i18n/pt/files.tsx` `groups.cities:
     'Cidades'`. Tests in `src/ui/fileGroups.test.ts`: city files land in a `cities` group placed after
     `trip`; two cities ordered by day; a city with no day comes last; a file with both an owner and a
     city goes to its owner; without `cityOf`, files with no owner stay under `trip`; the `seeAll` of
     "São Paulo" is `['photos', 'city', 'S%C3%A3o%20Paulo']`.
   - Depends on: 1, 2
   - Done when: `npx vitest run src/ui/fileGroups.test.ts` passes and `npm run typecheck` passes.
   - Executor: sonnet

4. **Cities in Belongs to**
   - Change: `BelongsToField` in `src/ui/components/Attachments.tsx` takes `cities?: boolean`. When true
     and the trip has cities, it renders `<optgroup label={m.files.groups.cities}>` right after the
     whole-trip option, one `<option value={'city:' + c.name}>🏙️ {c.name}</option>` per
     `tripCityList(t)`. If `value` is a city target whose name isn't `fold`-equal to any of them, it
     adds that one too, last in the group. `AddAttachments` passes `cities={picked.kind === 'photo'}`;
     in `pick()`, picking documents while `target` starts with `city:` resets `target` to `''`.
     `AttachmentForm` in `src/ui/items/attachments.tsx` passes `cities={isPhoto(a)}`; its first
     `target` for a city photo is the matching trip city's option value (`fold`-equal), else
     `'city:' + a.city`.
   - Depends on: 3
   - Done when: `npm run typecheck` and `npm run lint` pass, and in `npm run dev` with the demo trip
     (opened as a file on `#/open`, as `importDemoTrip` in `e2e/fixtures.ts` does): adding
     a photo on the Files tab shows a Cities group listing the demo's stay/activity/place cities; adding
     a document doesn't; a photo added to a city, opened and edited, shows that city picked.
   - Executor: sonnet

5. **Photos view and city pages**
   - Change: `src/ui/pages/PhotosPage.tsx`: the photo sections call `sectionFiles(tripPhotos(t), ownerOf,
     cityOf)` with a `cityOf` that maps a photo's city to its `tripCityList(t)` entry (`fold`-equal),
     else `{ name: city }` with no day. Documents unchanged. `src/ui/pages/PhotoGroupPage.tsx`:
     `PhotoGroupPage` puts a photo in group `ownerOf(a)?.table ?? (cityOf(a) ? 'cities' : 'trip')`.
     `PhotoItemPage` handles `group === 'city'`: `itemId` (already decoded by React Router) is matched
     with `fold` against `tripCityList(t)` and the photos' cities; heading emoji 🏙️ and the trip city's
     spelling, else the first matching photo's; photos are those with no owner whose city is
     `fold`-equal; no match anywhere → `ItemGone`. `e2e/screens.e2e.ts`: add
     `` [`/trips/${trip}/photos/cities`, 'Cities'] `` and
     `` [`/trips/${trip}/photos/city/${encodeURIComponent(stay.city!)}`, undefined] ``, and update the
     `toHaveLength` count by 2.
   - Depends on: 3
   - Done when: `npm run typecheck`, `npm run lint`, `npm run build` and `npm run smoke` pass.
   - Executor: sonnet

6. **Guide**
   - Change: `GUIDE.md` "### Files tab": after the whole trip, the headings include cities ("with the
     whole trip first, then cities, stays, journeys…"), and one sentence: a photo can belong to one of
     the trip's cities, picked under **Belongs to** when adding it or on its edit page. The same in
     `GUIDE.pt.md` "### Separador Ficheiros" (Cidades, **Pertence a** — use the exact Portuguese label
     from `src/i18n/pt/files.tsx` `belongsTo`). No screenshot changes: the demo trip has no city photos,
     so no pictured screen changes.
   - Depends on: 5
   - Done when: `npx vitest run scripts/guide/guide.test.ts` passes, and every **bold** label added is
     found by `grep -r` in `src/i18n/`.
   - Executor: sonnet

7. **Release bookkeeping**
   - Change: `package.json` and `package-lock.json` version `0.19.0`. `CHANGELOG.md` entry
     `## 0.19.0 — <date of the build>`: "Photos can belong to a city: pick one of the trip's cities under
     **Belongs to** when you add them, or later on the photo's edit page. The Files tab shows them under
     **Cities**." `CHANGELOG.pt.md`: the same in Portuguese, with the labels from `src/i18n/pt/`.
   - Depends on: 6
   - Done when: `npx vitest run src/domain/changelog.test.ts` passes.
   - Executor: haiku

## Acceptance criteria
- [ ] Unit tests of tasks 1–3 pass (`npm test`).
- [ ] Adding photos on the Files tab: Belongs to has Cities after "The whole trip", listing the trip's
      stay/activity/place cities once each, in trip order; "The whole trip" is still picked at first.
- [ ] Adding documents: no Cities group.
- [ ] Photos added to a city show under **Cities** › `🏙️ <city>` in the Photos view, and its See all page
      (`/photos/city/<city>`) lists them by day.
- [ ] Editing a city photo shows its city picked; moving it to an activity shows it on the activity and
      no longer under the city; moving it back to a city clears the activity.
- [ ] Deleting the only stay in a city keeps its photos under that city, and their edit page still
      offers it.
- [ ] `/photos/city/Nowhere` shows "This isn't in the trip any more. Someone may have deleted it."
      (`ItemGone`).
- [ ] `npm run smoke` passes, including the two new routes.

## Verification
`npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run smoke`: all pass with no new
warnings.

## Escalate when
- Any change seems needed in `src/db/db.ts`, `src/domain/sync.ts`, `src/domain/serverProtocol.ts`,
  `server/`, `src/domain/report.ts` or `src/lib/tripLink.ts`.
- React Router does not decode `itemId` (a city with spaces or accents fails to open its page).
- An existing test has to change for reasons other than the `FileGroup`/`FILE_GROUPS` addition or the
  smoke route count.
- A check fails twice after a fix attempt.

## Open questions
None.

## Notes
- City joins **Belongs to** instead of being a separate tag (the user's choice): a photo belongs to
  one thing, and the Files tab already groups by what photos belong to.
- Only the trip's own cities, no search and no guess (the user's choice): short list, offline, predictable.
- Journeys left out: a flight's `from`/`to` are airports or codes, not city names.
- Stored as the name, not a reference: cities aren't records, so there's no id to point to. `fold()`
  matching means "Lisbon" and "lisbon" are the same city.
- Overlap scan: no draft spec touches `Attachments.tsx`, `fileGroups.ts` or attachment records.
