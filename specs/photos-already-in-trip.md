# Photos already in the trip

Status: shipped (0.23.0)
Issue: https://github.com/waypoints-pwa/waypoints/issues/117
Builds after: save-photos-to-phone

## Problem
People add photos to a trip from their phone's gallery a few at a time, day after day. The gallery's picker
can't show which photos are already in the trip, and the app adds whatever is picked. Photos end up in the
trip twice, or never, because nobody remembers where they stopped.

## Behavior
When photos are picked with **📷 Add photos** (on the Files tab or an item's page), the app compares each
one with the trip's photos by what's in the picture, before anything is added. So the easy way is to pick
generously, a whole day or two in the gallery, and let the app add only what's new.

- **While checking**, the add panel opens as today, with "Checking which are already in the trip…" and
  **Add** disabled (**Cancel** works).
- **Some are already in the trip**: under the panel's title, "4 are already in the trip: they won't be
  added. Tap one to add it anyway." and a grid of small tiles, one per match, showing the trip's own copy
  (its preview). Tapping a tile ticks it (✓, outlined): it will be added after all. Tapping again unticks it.
  The title counts what will be added: "Add 8 photos". With none to add, **Add** stays disabled.
- **None are**: the panel is exactly as today.
- **Add** adds only the photos to be added, in the order picked, and says "Added 8 photos. 4 were already
  in the trip." The second sentence shows only when some were left out.
- Documents: no check, unchanged.

**What counts as already in the trip:** any photo of this trip that isn't deleted, whoever added it,
private ones included, whatever it belongs to (the whole trip, a city or an item). Adding a whole-trip
photo again on an activity's page finds it; to move it, edit that photo's **Belongs to**. Trip photos
with no preview or file on this phone yet (another phone's, not synced) can't be compared, and don't count.

**Same picture** means the same image, even as a different file: the same gallery photo picked again, or
a copy sent through WhatsApp (smaller, more compressed). Two shots of the same scene a moment apart
normally don't count, but nearly identical ones (a burst) can. That's what tapping a tile is for.

Example: on Monday evening Ben added 30 photos of Kyoto. On Tuesday evening he picks all 52 photos from
Monday and Tuesday in his gallery. The panel shows "Checking which are already in the trip…", then "Add 22
photos" and "30 are already in the trip: they won't be added. Tap one to add it anyway." with 30 small
tiles. He taps **Add**: "Added 22 photos. 30 were already in the trip."

Offline: works the same (all on the phone). A picked file the phone can't read as a picture is never a
match; adding it then fails as it does today. With many photos, checking takes a few seconds. The trip's
own photos are measured once and remembered while the app is open.

## Out of scope
- Marking photos in the phone's gallery or picker (browsers can't).
- Documents (an exact match by `sha256` would be easy later: documents are kept as they are).
- Duplicates among the photos picked together; finding or removing duplicates already in the trip.
- Storing fingerprints: no record, Dexie, sync, server, link or backup change.
- A "your latest photo here was taken…" line (asked; not wanted).

## Constraints
- Nothing is stored or sent: fingerprints live in memory only.
- `src/domain` stays pure (the maths takes pixel arrays); no new dependency (a canvas does the drawing).
- Text through `m`, in `src/i18n/en/files.tsx` and `src/i18n/pt/files.tsx`.
- User-facing: version bump, both changelogs, both guides, screenshots re-run.
- A new smoke test covers the flow.

## The fingerprint (decided; tried in Chromium while speccing)
- **Drawing** (browser): decode the file (`createImageBitmap`); draw it on a canvas whose longer side is
  400 px (as is if smaller), then that canvas on a 17×16 canvas, both with `imageSmoothingQuality = 'high'`;
  read the 17×16 canvas's RGBA (`getImageData`). Width and height are the decoded picture's.
- **Print** (pure): gray = 0.299 R + 0.587 G + 0.114 B per pixel. 256 bits: for each row y (0–15) and
  x (0–15), the bit is 1 when gray(x, y) > gray(x + 1, y) + 2, else 0. Colour: the average R, G and B
  over the 272 pixels, rounded.
- **Same picture** when all three hold: at most 16 of the 256 bits differ; each of R, G, B averages is at
  most 16 apart; the shapes agree, `|w1·h2 − w2·h1| ≤ 0.02 · max(w1·h2, w2·h1)`.
- **The trip's photos** are measured from their stored preview (`StoredFile.thumb`), else their full file
  (`blob`), with the same drawing. Picked files are measured from the file itself.
- Measured while speccing: the same picture redrawn smaller and more compressed: 0 to 9 bits apart,
  colours within 2. A second shot shifted by 2%: 24 to 29 bits. Different photos: 90 to 123 bits. The
  eight flat test pictures of the screenshot script: 11 to 35 bits apart, but colours at least 30 apart.

## Context for implementers
- `src/ui/components/Attachments.tsx:321` `AddAttachments`: `pick(kind, list)`, `add()`, the panel
  (`picked`, `progress`, `result`). `PhotoTile` (line 39) with a `select` prop renders a button tile with
  the ✓ check and `selected` outline: reuse it for the match tiles.
- `src/ui/attachments.ts`: `isPhoto`, `useTripFiles`, `stateFinder`. `src/db/db.ts` `db.files`
  (`StoredFile`: `blob`, `thumb`).
- `src/lib/files.ts`: `draw()` (the canvas pattern; not exported); `preparePhoto` must not change.
- `src/index.css:497` `.photo-grid`.
- `e2e/fixtures.ts`: `test`, `expect`, `importDemoTrip`, `dismissNotices`. `scripts/guide/screenshots.ts:70-87`
  makes JPEG photos from a page screenshot.
- `scripts/guide/screenshots.ts:121-152`: adds `photoFiles` (4 pictures) to the whole trip, then
  `photoFiles[0]` to the flight, `[1]`, `[2]` to Senso-ji and `[3]` to teamLab. With this check those
  four would be left out, so the script needs pictures of their own for the items (task 4).
- `GUIDE.md:233-250` "### Files tab", `GUIDE.md:111-125` "### Photos and documents on a booking"; the same
  lines in `GUIDE.pt.md`.

### Text (en / pt), in `files`

| key | en | pt |
|---|---|---|
| `checkingPhotos` | `Checking which are already in the trip…` | `A ver quais já estão na viagem…` |
| `alreadyIn(n)` | n = 1: `1 is already in the trip: it won't be added. Tap it to add it anyway.`; else `${n} are already in the trip: they won't be added. Tap one to add it anyway.` | n = 1: `1 já está na viagem: não vai ser adicionada. Toca nela para a adicionares na mesma.`; else `${n} já estão na viagem: não vão ser adicionadas. Toca numa para a adicionares na mesma.` |
| `wereAlreadyIn(n)` | n = 1: `1 was already in the trip.`; else `${n} were already in the trip.` | n = 1: `1 já estava na viagem.`; else `${n} já estavam na viagem.` |

## Tasks

1. **Photo prints**
   - Change: new `src/domain/photoMatch.ts`: `export const PRINT_W = 17, PRINT_H = 16`;
     `export interface PhotoPrint { bits: Uint8Array; colour: [number, number, number]; width: number; height: number }`
     (`bits`: 256 entries, 0 or 1); `photoPrint(rgba: ArrayLike<number>, width: number, height: number): PhotoPrint`
     from the 17×16 RGBA (length 1088) and the picture's own size; `samePicture(a: PhotoPrint, b: PhotoPrint): boolean`.
     Both as "The fingerprint" says. Tests in `src/domain/photoMatch.test.ts`: rows getting brighter to the
     right give all 0 bits, darker all 1; red `(255, 0, 0)` left of green `(0, 255, 0)` gives 0, the other
     way 1; a gray step of exactly 2 gives 0, of 3 gives 1; `colour` is the rounded average; `samePicture`
     is true for the same print, with 16 bits flipped, with a channel 16 apart, and for 4032×3024 against
     400×300; false with 17 bits flipped, a channel 17 apart, 4032×3024 against 3024×4032, and 4000×3000
     against 4000×2250.
   - Depends on: none
   - Done when: `npx vitest run src/domain/photoMatch.test.ts` passes, with the cases above.
   - Executor: haiku

2. **Which picked photos are in the trip**
   - Change: new `src/lib/photoPrints.ts`. `printOf(blob: Blob): Promise<PhotoPrint | undefined>` does the
     drawing ("The fingerprint") and calls `photoPrint`; `undefined` when the picture can't be decoded.
     `alreadyInTrip(picked: File[], photos: Attachment[]): Promise<(Attachment | undefined)[]>` gives, for
     each picked file in order, the first trip photo (of `photos`) with the same picture, or `undefined`. The
     trip photos' prints are kept in a module-level `Map` by attachment id, made from `db.files.get(id)`'s
     `thumb`, else `blob`. One with neither isn't kept (tried again next time) and isn't compared. Files and
     photos are measured one at a time (memory).
   - Depends on: 1
   - Done when: `npm run typecheck` and `npm run lint` pass. (The drawing needs a real browser: task 4's
     smoke test covers it.)
   - Executor: sonnet

3. **The check in the add panel**
   - Change: in `AddAttachments` (`src/ui/components/Attachments.tsx`), when photos are picked, run
     `alreadyInTrip(files, t.attachments.filter(isPhoto))`. Keep the result per picked file and a set of
     ticked indexes, both reset by each pick and by Cancel. Ignore a result that comes back after another
     pick or a Cancel. An error counts as no matches. Show what Behavior says: `m.files.checkingPhotos`
     (muted small) while it runs, with **Add** disabled. Then, with matches, `m.files.alreadyIn(n)` (n = all
     matches, ticked or not) and a `div.photo-grid.match-grid` of
     `<PhotoTile a={match} file={files?.get(match.id)} state={stateOf(match, files?.get(match.id))} select={{ on, toggle }} />`
     (`useTripFiles`, `stateFinder`). The title is `m.files.addSome.photo(toAdd)`, and **Add** is disabled
     when `toAdd` is 0. `add()` goes through the picked files that will be added, with the progress counting
     those only. The result notice ends with `' ' + m.files.wereAlreadyIn(n)` when n photos were left out.
     Documents: unchanged. Add the keys in "Text" to both `files.tsx`. In `src/index.css`, after
     `.photo-row`, add `.match-grid { grid-template-columns: repeat(auto-fill, minmax(56px, 1fr)); }`.
   - Depends on: 2
   - Done when: `npm run typecheck`, `npm run lint` and `npm test` pass.
   - Executor: sonnet

4. **Smoke test and the screenshot script**
   - Change: new `e2e/already-added.e2e.ts`. Make three JPEGs as `scripts/guide/screenshots.ts:70-87`
     does: A (600×450, `#ffd1dc`, 🌸 at 180px, quality 80), A-small (300×225, same colour and emoji at
     90px, quality 50) and B (600×450, `#c7e8f3`, 🗼 at 180px, quality 80). `importDemoTrip`, then on
     `#/trips/<id>/photos` (`dismissNotices`): add A ("Added 1 photo."). Pick A-small and B: expect "1 is
     already in the trip: it won't be added. Tap it to add it anyway." and the title "Add 1 photo".
     **Add**: "Added 1 photo. 1 was already in the trip." `#/trips/<id>/photos/trip` shows "2 photos". Back on
     `#/trips/<id>/photos`, pick A: the same line, **Add** disabled. Tap the tile in `.add-panel`: it's
     pressed, **Add** is enabled. **Add**: "Added 1 photo." (no second sentence). `/photos/trip` shows "3
     photos". On the first demo activity's page (`#/trips/<id>/activities/<backup.activities[0].id>`), pick
     B: "1 is already in the trip…". **Cancel**.
     In `scripts/guide/screenshots.ts`, add four scenes `['#d9c8f5', '✈️']`, `['#f5e17a', '🏮']`,
     `['#9fd8c4', '🎋']`, `['#f4a99b', '🎨']` (checked while speccing: no two of the eight count as the same
     picture). Add only `photoFiles.slice(0, 4)` to the whole trip, `photoFiles[4]` to the flight,
     `[5]` and `[6]` to Senso-ji, and `[7]` to teamLab.
   - Depends on: 3
   - Done when: `npm run smoke` passes, the new test included; `npm run guide:screenshots` (with
     `npm run dev` running) finishes in both languages.
   - Executor: sonnet

5. **Guide**
   - Change: in `GUIDE.md` "### Photos and documents on a booking", add a bullet: pick a whole day (or
     more) in your gallery; photos already in the trip are found, even copies sent through a chat, and
     left out, and you can tap one to add it anyway. Same in `GUIDE.pt.md`. Bold only labels found in
     `src/i18n`. Check the screenshots task 4 made: `docs/guide/flight.png`, `photos.png` and `select.png`
     (and their `pt/` copies) now show the new pictures on the flight and the activities.
   - Depends on: 4
   - Done when: `npx vitest run scripts/guide/guide.test.ts` passes; each **bold** label in the new bullet
     is found by `grep -rn "<label>" src/i18n`; `git status` shows the changed screenshots; in `docs/guide/photos.png` the
     Senso-ji tiles are yellow (🏮) and green (🎋) and teamLab's is salmon (🎨).
   - Executor: sonnet

6. **Release**
   - Change: bump the minor version in `package.json` and `package-lock.json` (the next minor above `main`
     at build time). Add the entry to the top of `CHANGELOG.md` and `CHANGELOG.pt.md`, for people who use
     the app: when you add photos, those already in the trip are found and left out, even copies sent
     through a chat, so you can pick a whole day in your gallery; tap one to add it anyway.
   - Depends on: 1-5
   - Done when: `npx vitest run src/domain/changelog.test.ts` passes.
   - Executor: haiku

## Acceptance criteria
- [ ] `photoPrint` and `samePicture` behave as listed (`src/domain/photoMatch.test.ts`).
- [ ] Picking a photo that's in the trip, as a smaller and more compressed copy, says so and leaves it
      out; a different photo is added (`npm run smoke`).
- [ ] Tapping a match's tile adds it anyway. With every picked photo a match and none tapped, **Add** is
      disabled (`npm run smoke`).
- [ ] The check runs on an item's page against the whole trip's photos (`npm run smoke`).
- [ ] The result says "Added N photos. M were already in the trip." when M > 0 (`npm run smoke`).
- [ ] Documents are added as before (the existing smoke tests and `npm test` pass unchanged).
- [ ] On an iPhone (manual, once): pick 10 photos of which 5 are already in the trip; 5 are found, the
      other 5 are added.
- [ ] `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run smoke` pass. Guide,
      screenshots and both changelogs updated.

## Verification
`npm run lint && npm run typecheck && npm test && npm run build && npm run smoke`: all green, with
`photoMatch.test.ts` and `already-added.e2e.ts` among them. Then `npm run dev` and
`npm run guide:screenshots`, and the iPhone check.

## Escalate when
- The smoke test's A-small isn't found, or B is, with the numbers in "The fingerprint": don't tune them
  alone.
- A change seems needed in `src/db/`, `src/sync/`, `server/`, the records, or `preparePhoto`.
- In the iPhone check, checking 50 photos takes more than about 10 seconds.
- A check fails twice after a fix attempt.

## Open questions
- none

## Notes
- The user's problem is knowing which gallery photos aren't in the app yet; upload status to the server
  isn't an issue (decided with the user). Browsers can't mark the gallery, so the app checks after the
  pick.
- Matches are left out, shown, and can be added with a tap (decided with the user): a burst can rarely
  count as one picture, and the tap fixes that.
- By picture, not by file: the app redraws photos when adding them, and a photo sent through a chat is a
  different file. A hash of the bytes would miss both. A date plus size would join different photos
  taken in the same minute.
- The preview-sized step (400 px) is there so a picked original and a stored 400 px preview go through
  nearly the same drawing. The 2-level margin keeps JPEG noise on flat areas from flipping bits. The
  colour check separates flat pictures that dHash alone finds close (the guide's test scenes).
- Nothing is stored, so photos already in trips work at once, from any app version, with no sync change.
  At a few hundred photos per trip, measuring the previews takes about a second, once per session.
- Builds after `save-photos-to-phone`: both change `src/ui/components/Attachments.tsx`, `files.tsx` in
  both languages, the guide's Files section and the screenshots. Building them in turn avoids conflicts.
  Overlap scan: no other unshipped spec touches these.
- As built:
  - With no photos in the trip yet, nothing is measured. Within one check, a trip photo whose file isn't
    on this phone, or doesn't decode, is tried once and then skipped; the next check tries it again.
  - Cancel or a new pick drops a check still running, so its result never shows. A check that fails
    counts as no matches.
  - When one photo is added, the caption goes with it; the caption field still shows only when one file
    is picked. With every picked photo already in the trip, the title reads "Add 0 photos" above the
    tiles, with **Add** disabled, as specced. When some photos can't be added, "N were already in the
    trip." comes after the problems.
  - Only `flight.png`, `photos.png` and `select.png` (both languages) were taken again: they show the new
    pictures. They have the build machine's fonts and emoji, like `select.png` from 0.22.0: take them
    again where the others were made, for one look.
  - Measured after the build, with the app's own code in Chromium: 16 real sample photos at phone size,
    and their copies at 1600, 1280 and 800 px, are all found, 1 to 15 bits from their stored preview;
    different photos are 57 bits apart or more. A picture made only of smooth gradients (fog, sky,
    blur) can be 35 to 40 bits from its own preview, so it isn't found and is added again, as before
    this feature. Tried, not built: count a bit as different only when the two gray differences are on
    opposite sides of the margin and more than 2 apart. Same pictures are then 0 to 1 apart, smooth
    ones included, but a burst shot is 8 to 9, so the limit would go from 16 to about 4. Parked in
    `specs/BACKLOG.md`: take it up if the iPhone check misses such photos.
  - Checked in the running app (Playwright, 36 checks): a smaller copy found and different photos, a
    burst shot and a portrait version not; **Add** disabled while checking and when every photo is a
    match; tapping a tile and tapping it again; the singular and plural lines and results; an activity's
    page against the whole trip; Cancel during a slow check; a trip photo whose file isn't on the phone;
    documents unchanged. Portuguese and dark mode fit 360 px.
