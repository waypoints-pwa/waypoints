# Save photos to the phone

Status: shipped (0.22.0)
Issue: https://github.com/waypoints-pwa/waypoints/issues/116
Builds after: none

## Problem
The group's photos reach everyone's phone through the sync server, but only inside the app. To put them in
the phone's gallery, people open each photo and tap 📤 Share or save, one at a time. Photos others added are
only previews on the phone until opened, so after a trip there's no quick way to keep everyone's photos.

## Behavior
**Where.** A **📥 Save to phone** button, next to **Select**:
- on the Files tab's Photos view: all the trip's photos (`tripPhotos(t)`, not only the 3 shown per section);
- on a See all page (`PhotoGroupPage`, `PhotoItemPage`: a group, an item, a booking or a city): that page's photos.

In select mode on those three pages, the select bar gets a **📥 Save** button for the ticked photos (disabled
with none ticked). Tapping it ends select mode and opens the save sheet with them. Nothing changes in the
Documents view, on item pages or on a photo's own page.

**The save sheet** is a panel fixed above the tab bar, where the select bar sits. While it's open, the
page's **📥 Save to phone** and **Select** buttons are hidden. It shows:
1. "Save 33 photos to this phone": the number that will be saved.
2. When this phone knows who you are (`t.me`) and some of the photos are yours (`addedBy === t.me.id`): a
   checkbox **Leave out the 12 I added**, ticked, with "They're already in your gallery." under it. Ticked,
   your photos are left out of the count and the saving. Ticked with every photo yours: "All of them are
   yours: untick to save them." and **Continue** is disabled. Without `t.me`, no checkbox, nothing left out.
3. When some of the photos to save have no full file on this phone (`useTripFiles` entry without `blob`):
   "8 of them are only on the server: they're downloaded first (6.1 MB) and stay on this phone." The size
   is the sum of their `size`, through `fmtBytes`.
4. **Cancel** and **Continue**.

**Continue** gets the first batch of 20 ready ("Getting photos 1–20 ready…"), then shows **📥 Save 20
photos**, "In the share sheet, pick Save Images (iPhone) or your gallery app." and, with more than one
batch, "Part 1 of 2". Tapping it opens the share sheet with those photos and nothing else (no text or
link, which would make iPhone drop "Save Images"):
- shared: the next batch is got ready the same way; after the last, "Saved 33 photos." and **Done**,
  which closes the sheet;
- share sheet closed without sharing: the same button stays, nothing else changes;
- share sheet failed to open: "Couldn't open the share sheet. Try again." and the same button stays.

**Cancel** closes the sheet at any step; batches already shared stay saved. Two taps and batches because
a phone opens the share sheet only right after a tap, and getting photos ready takes longer; one batch at
a time keeps memory low.

**Each saved photo** is the photo the app keeps (a JPEG, up to 2048 px) with its `takenAt` written into the
copy as the camera's date and time, so the gallery files it on the right day. No location (the app never
keeps it). A photo without `takenAt` is saved without a date. The file in the app is not changed.

**Photos without a full file here** are fetched from the trip's server first (`fetchFull`, which keeps them,
as opening one does). One that can't be fetched (offline, the server can't be reached, its owner's phone
hasn't sent it yet) is left out. At the end, "3 photos couldn't be saved: they aren't on this phone, and
the server couldn't send them." shows under "Saved …" (alone if none was saved). A batch whose photos
all failed is skipped without a share sheet.

**No file sharing in the browser** (most computers: `navigator.canShare` missing or false): the same
button downloads the batch's photos as files instead.

Example: Ana's trip has 45 photos: 12 she added, and 33 from Ben and Cris, 8 of them only previews on her
phone. In the Photos view she taps **📥 Save to phone**: "Save 33 photos to this phone", **Leave out the 12
I added** ticked, "8 of them are only on the server: they're downloaded first (6.1 MB) and stay on this
phone." **Continue**, "Getting photos 1–20 ready…", then **📥 Save 20 photos**, Part 1 of 2. In the share
sheet she picks Save 20 Images. Then **📥 Save 13 photos**, Part 2 of 2, and "Saved 33 photos." Her
gallery has them on the days they were taken.

Offline: photos with a full file here save; the rest are counted as couldn't be saved. A phone-only trip
has every photo here, so the server line never shows. Private photos (🔒) save like any other.

## Out of scope
- Documents. Saving camera originals (the app keeps 2048 px copies). A zip file.
- Location, captions or a time zone in the saved files (`takenAt` is a wall-clock time).
- Remembering what was saved, or saving only new photos.
- Any change to records, Dexie, sync, the server, links, backups or how photos are stored
  (`preparePhoto` in `src/lib/files.ts`).

## Constraints
- No new kind of request: fetching is `fetchFull`, to the trip's own sync server. CSP unchanged.
- The file kept on the phone never changes: the server and phones check stored bytes against `sha256`.
  The date goes into the saved copy only.
- Text through `m`, in `src/i18n/en/files.tsx` and `src/i18n/pt/files.tsx` (typecheck fails if they
  differ). `src/domain` doesn't import `src/i18n`.
- User-facing: version bump, `CHANGELOG.md` and `CHANGELOG.pt.md`, `GUIDE.md` and `GUIDE.pt.md`,
  screenshots re-run in both languages.
- A new smoke test covers the flow (CLAUDE.md, "Releases & changelog").

## Context for implementers
- `src/domain/exif.ts`: `exifTakenAt` reads the date (tags `0x0132`, `0x8769`, `0x9003`, `0x9004`, both
  byte orders, APP0 before APP1 allowed). `src/domain/exif.test.ts` builds JPEG bytes by hand (`jpeg()`).
- Photos are canvas JPEGs (`draw` in `src/lib/files.ts`): `FF D8`, then a JFIF APP0 (`FF E0`), no EXIF,
  already upright (no Orientation tag needed).
- `src/lib/shareSheet.ts:20` `shareFile`: one file, share sheet or download. The pattern for `shareFiles`.
  `src/lib/download.ts` `downloadBlob`.
- `src/sync/files.ts:130` `fetchFull(id)`: fetches, checks and keeps the full file; returns the Blob or
  throws.
- `src/ui/components/Attachments.tsx:135` `SelectBar` (`shown`, `noun`, `selection`, `onDeleted`).
- `src/ui/pages/PhotosPage.tsx:73-86`: the `.actions` row with **Select**, shown when
  `shown.length > 0 && !selection.active`. `view` is `'documents'` or `'photos'`.
- `src/ui/pages/PhotoGroupPage.tsx`: `PhotoGroupPage` and `PhotoItemPage`, each with a `row spread` of
  the count and **Select**, and a `SelectBar` with `noun="photo"`.
- `useTrip()` (`src/ui/tripData.ts`): `t.me` may be undefined. `Attachment.addedBy` is a traveller id.
- `src/ui/attachments.ts`: `useTripFiles`, `isPhoto`, `tripPhotos`. `src/ui/format.ts` `fmtBytes`.
  `src/ui/components/bits.tsx` `Notice`. `m.common.cancel`, `m.common.done` exist.
- `src/index.css:165` `.select-bar` (fixed above the tab bar) and `:511` `.add-panel`.
- `src/sync/sync.integration.test.ts`: the app's sync client against the real server, one shared
  scenario; the "fetches the others' documents…" case (around line 241) shows Ana sending a photo.
  `src/db/attachments.test.ts` starts with `import 'fake-indexeddb/auto'`.
- Smoke tests: `e2e/fixtures.ts` (`test`, `expect`, `importDemoTrip`, `pickMe`, `dismissNotices`);
  timezone `Europe/Lisbon`. Their Chromium has no `navigator.share`, so saving downloads files there
  (checked while speccing: three downloads from one tap all arrive as `download` events).
  `scripts/guide/screenshots.ts:70-87` makes dated JPEG photos from a page screenshot and `utimesSync`.
- `GUIDE.md:233-250` "### Files tab"; `GUIDE.pt.md:233-250` "### Separador Ficheiros".
- Decided: batches of 20; `{ files }` only in the share; the next batch is prepared after the previous
  one is shared; with no `t.me`, no checkbox.

### Text (en / pt), in `files`

| key | en | pt |
|---|---|---|
| `saveToPhone` | `📥 Save to phone` | `📥 Guardar no telemóvel` |
| `saveSelected` | `📥 Save` | `📥 Guardar` |
| `saveTitle(n)` | `Save ${plural(n, 'photo')} to this phone` | `Guardar ${plural(n, 'foto', 'fotos')} neste telemóvel` |
| `leaveOutMine(n)` | n = 1: `Leave out the one I added`; else `Leave out the ${n} I added` | n = 1: `Deixar de fora a que eu adicionei`; else `Deixar de fora as ${n} que eu adicionei` |
| `inYourGallery` | `They're already in your gallery.` | `Já estão na tua galeria.` |
| `allYours` | `All of them are yours: untick to save them.` | `São todas tuas: desmarca para as guardares.` |
| `fromServerFirst(n, size)` | n = 1: `1 of them is only on the server: it's downloaded first (${size}) and stays on this phone.`; else `${n} of them are only on the server: they're downloaded first (${size}) and stay on this phone.` | n = 1: `1 só está no servidor: é descarregada primeiro (${size}) e fica neste telemóvel.`; else `${n} só estão no servidor: são descarregadas primeiro (${size}) e ficam neste telemóvel.` |
| `saveContinue` | `Continue` | `Continuar` |
| `gettingReady(from, to)` | from = to: `Getting photo ${from} ready…`; else `Getting photos ${from}–${to} ready…` | from = to: `A preparar a foto ${from}…`; else `A preparar as fotos ${from}–${to}…` |
| `saveBatch(n)` | `📥 Save ${plural(n, 'photo')}` | `📥 Guardar ${plural(n, 'foto', 'fotos')}` |
| `part(i, n)` | `Part ${i} of ${n}` | `Parte ${i} de ${n}` |
| `shareHint` | `In the share sheet, pick Save Images (iPhone) or your gallery app.` | `Na folha de partilha, escolhe Guardar imagens (iPhone) ou a app da galeria.` |
| `savedPhotos(n)` | `Saved ${plural(n, 'photo')}.` | `${n === 1 ? 'Guardada' : 'Guardadas'} ${plural(n, 'foto', 'fotos')}.` |
| `couldntSave(n)` | n = 1: `1 photo couldn't be saved: it isn't on this phone, and the server couldn't send it.`; else `${n} photos couldn't be saved: they aren't on this phone, and the server couldn't send them.` | n = 1: `Não foi possível guardar 1 foto: não está neste telemóvel e o servidor não a conseguiu enviar.`; else `Não foi possível guardar ${n} fotos: não estão neste telemóvel e o servidor não as conseguiu enviar.` |
| `shareFailed` | `Couldn't open the share sheet. Try again.` | `Não foi possível abrir a folha de partilha. Tenta de novo.` |

## Tasks

1. **Write the taken date into a JPEG**
   - Change: in `src/domain/exif.ts`, export `withTakenAt(jpeg: Uint8Array, takenAt: string): Uint8Array`.
     It returns the input unchanged when the bytes don't start `FF D8`, when `takenAt` doesn't match
     `/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/`, or when an APP1 `Exif\0\0` segment comes before the image data
     (walk the segments as `exifTakenAt` does). Otherwise it returns a copy with one APP1 segment inserted
     right after the APP0 segment when `FF E0` follows `FF D8`, else right after `FF D8`. The segment is
     138 bytes: `FF E1`, length `00 88` (136), `45 78 69 66 00 00`, then a 128-byte big-endian TIFF block:
     offset 0 `4D 4D 00 2A 00 00 00 08`; offset 8 IFD0 with 2 entries (`0x0132` type 2 count 20 value 68;
     `0x8769` type 4 count 1 value 38) and next-IFD 0; offset 38 the Exif IFD with 2 entries (`0x9003` and
     `0x9004`, type 2 count 20, values 88 and 108) and next-IFD 0; at 68, 88 and 108 the text
     `YYYY:MM:DD HH:MM:00` and a NUL (20 bytes each). Tests in `src/domain/exif.test.ts`: from
     `FF D8 FF D9` and from a JFIF start (`FF D8` + an APP0 + `FF DA 00 02`), `exifTakenAt` of the result
     is the `takenAt` given, and the result is the input with the 138 bytes inserted at offset 2 (plain
     start) or right after the APP0 (JFIF start), every other byte unchanged; unchanged contents for `[1, 2, 3]`, for `jpeg({ original: '2027:03:11 21:04:00' })`
     (already has EXIF) and for `takenAt` `'nope'`.
   - Depends on: none
   - Done when: `npx vitest run src/domain/exif.test.ts` passes, with the cases above.
   - Executor: haiku

2. **Get photos ready, share several files**
   - Change: in `src/lib/shareSheet.ts`, add
     `shareFiles(files: File[]): Promise<'shared' | 'downloaded' | 'cancelled' | 'failed'>`: when
     `navigator.canShare?.({ files })`, `await navigator.share({ files })` gives `'shared'`, an
     `AbortError` `'cancelled'`, any other error `'failed'`; otherwise `downloadBlob(f, f.name)` for each and
     `'downloaded'`. New `src/lib/savePhotos.ts`: `export const SAVE_BATCH = 20`;
     `inBatches<T>(list: T[], size = SAVE_BATCH): T[][]`; `photoToSave(a: Attachment): Promise<File | undefined>`:
     the `blob` from `db.files.get(a.id)`, else `await fetchFull(a.id)` (any error: `undefined`); its bytes
     through `withTakenAt` when `a.takenAt` is set; `new File([bytes], a.name, { type: a.type })`. New
     `src/lib/savePhotos.test.ts` (first line `import 'fake-indexeddb/auto'`): `inBatches` of 0, 20, 21
     and 45 items gives lengths `[]`, `[20]`, `[20, 1]`, `[20, 20, 5]`, order kept; `photoToSave` of a photo
     added with `addAttachments` (blob `FF D8 FF D9`, `takenAt` `'2027-03-11T21:04'`) gives a File with the
     photo's name and type whose `exifTakenAt` is `'2027-03-11T21:04'`, and `db.files` still holds the 4
     original bytes; of an attachment put in `db.attachments` with no file (no server configured):
     `undefined`. In `src/sync/sync.integration.test.ts`, after the "fetches the others' documents…" case,
     add "gets a photo that's only on the server ready to save, with its date": Ana sends a photo record
     (`attachment({ id: 'ana-photo-02', tripId: onServer, … })` with `size` and `sha256` of `FF D8 FF D9`)
     and its file; after `runSync()`, `photoToSave` gives a File whose `exifTakenAt` is the record's
     `takenAt`, and `db.files.get('ana-photo-02')` now holds the 4 original bytes.
   - Depends on: 1
   - Done when: `npx vitest run src/lib/savePhotos.test.ts src/sync/sync.integration.test.ts` passes, and
     `npm run typecheck` passes.
   - Executor: sonnet

3. **The save sheet**
   - Change: new `src/ui/components/SavePhotos.tsx` exporting
     `SavePhotosSheet({ photos, onClose }: { photos: Attachment[]; onClose: () => void })`, doing exactly
     what "The save sheet" and the paragraphs after it in Behavior say. Steps: options, preparing,
     ready, done. Its batches are `inBatches` of the photos left after the checkbox. Preparing calls
     `photoToSave` for each photo of the batch, one after another, and counts failures. Ready calls
     `shareFiles(ready)`. `'shared'` and `'downloaded'` count the batch as saved. It renders
     `<div className="save-sheet add-panel stack">`. Its messages use the keys in "Text"; the
     confirmations at the end are `Notice kind="ok"` (saved) and `Notice kind="error"` (couldn't save,
     share failed). Add those keys to `src/i18n/en/files.tsx` and `src/i18n/pt/files.tsx`, as in the
     table. In `src/index.css`, after `.select-bar`'s rules, add `.save-sheet` with the same `position`,
     `inset`, `z-index`, `max-width` and `margin` as `.select-bar`, plus `box-shadow: 0 6px 20px rgb(0 0 0 / 0.18)`.
   - Depends on: 2
   - Done when: `npm run typecheck` and `npm run lint` pass.
   - Executor: sonnet

4. **The buttons**
   - Change: `SelectBar` (`src/ui/components/Attachments.tsx`) takes `onSave?: (picked: Attachment[]) => void`.
     When given, a `btn btn-small` **📥 Save** (`m.files.saveSelected`) sits before Delete, disabled when
     none is ticked. It calls `onSave(picked)`, then `selection.stop()`. In `PhotosPage`, `PhotoGroupPage`
     and `PhotoItemPage`, hold `const [saving, setSaving] = useState<Attachment[]>()`. Render
     `{saving && <SavePhotosSheet photos={saving} onClose={() => setSaving(undefined)} />}` and pass
     `onSave={setSaving}` to their photo `SelectBar`s (not to the Documents view's). Add a `btn btn-small`
     **📥 Save to phone** (`m.files.saveToPhone`) next to **Select**: on `PhotosPage` only when
     `view === 'photos'` and the trip has photos, saving `tripPhotos(t)`; on the two group pages saving
     `photos`. Hide both buttons while `saving` is set.
   - Depends on: 3
   - Done when: `npm run typecheck`, `npm run lint` and `npm test` pass.
   - Executor: sonnet

5. **Smoke test**
   - Change: new `e2e/save-photos.e2e.ts`. Make two JPEGs as `scripts/guide/screenshots.ts:70-87` does
     (600×450, `#ffd1dc` 🌸 and `#c7e8f3` 🗼, in a temp dir from `mkdtempSync`), dated with `utimesSync` to
     `2026-04-10T09:00:00Z` and `2026-04-10T10:00:00Z` (Lisbon is UTC+1 then, so `takenAt` is
     `2026-04-10T10:00` and `2026-04-10T11:00`). `importDemoTrip`, `pickMe(page, id, 'Ana')`, then on
     `#/trips/<id>/photos` add both with **📷 Add photos** and **Add** ("Added 2 photos."). Go to
     `#/trips/<id>/photos?view=photos` and tap **📥 Save to phone**. Expect **Leave out the 2 I added**
     ticked, "All of them are yours: untick to save them." and **Continue** disabled. Untick it: "Save 2
     photos to this phone". **Continue**, then **📥 Save 2 photos**. Collect the `download` events: there
     are 2. Each file's `exifTakenAt` (import from `../src/domain/exif.ts`) is one of the two `takenAt`
     values, one each. Then "Saved 2 photos." shows; **Done** closes the sheet. Then **Select**, tick one
     tile and tap **📥 Save** in the bar: select mode ends and a new sheet opens with the checkbox ticked
     again and "All of them are yours…". Untick it: "Save 1 photo to this phone". **Continue**, **📥 Save 1
     photo**: 1 download. Last, `#/trips/<id>/photos/trip` shows **📥 Save to phone**, and the Documents
     view (`#/trips/<id>/photos`) doesn't.
   - Depends on: 4
   - Done when: `npm run smoke` passes, the new test included.
   - Executor: sonnet

6. **Guide and screenshots**
   - Change: in `GUIDE.md` "### Files tab", after the paragraph about **Select**, add a paragraph: **📥 Save
     to phone** puts the trip's photos (or a See all page's, or the selected ones with **📥 Save**) in the
     phone's gallery through the share sheet, 20 at a time; **Leave out the … I added** (ticked) skips
     yours; photos only on the server are downloaded first; each keeps the date it was taken. Same in
     `GUIDE.pt.md` "### Separador Ficheiros", using the Portuguese labels from "Text". Every **bold** label
     you write must be found in `src/i18n/en` (English guide) or `src/i18n/pt` (Portuguese guide). With
     `npm run dev` running, run `npm run guide:screenshots` in both languages, as the script's header says.
   - Depends on: 4
   - Done when: `npx vitest run scripts/guide/guide.test.ts` passes; each **bold** label in the new
     paragraphs is found by `grep -rn "<label>" src/i18n`; `docs/guide/select.png` and
     `docs/guide/pt/select.png` show **📥 Save** / **📥 Guardar** in the select bar.
   - Executor: sonnet

7. **Release**
   - Change: bump the minor version in `package.json` and `package-lock.json` (the next minor above
     `main` at build time). Add the entry to the top of `CHANGELOG.md` and `CHANGELOG.pt.md`, for people
     who use the app: **📥 Save to phone** on the Files tab's Photos view, on See all pages and for
     selected photos saves photos to the phone's gallery through the share sheet, 20 at a time, leaving out
     your own unless you untick it, with the date each was taken.
   - Depends on: 1-6
   - Done when: `npx vitest run src/domain/changelog.test.ts` passes.
   - Executor: haiku

## Acceptance criteria
- [ ] `withTakenAt` round-trips with `exifTakenAt` and leaves non-JPEGs, JPEGs with EXIF and bad dates
      unchanged (`src/domain/exif.test.ts`).
- [ ] A photo only on the server is fetched, kept unchanged on the phone, and saved with its date
      (`src/sync/sync.integration.test.ts`).
- [ ] **📥 Save to phone** shows on the Photos view (not Documents) and on See all pages. **📥 Save** shows
      in their select bars. Covered by `npm run smoke`.
- [ ] **Leave out the N I added** is ticked by default and leaves your photos out. With all yours,
      **Continue** is disabled. Covered by `npm run smoke`.
- [ ] Saving downloads one file per photo (no share sheet in the smoke test's browser), each with its
      `takenAt` in its EXIF, and ends with "Saved N photos." Covered by `npm run smoke`.
- [ ] On an iPhone (manual, once, with the built app): a trip with more than 20 photos saves in two parts
      through "Save N Images". The photos appear in Photos on their taken days.
- [ ] `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run smoke` pass. Guide,
      screenshots and both changelogs updated.

## Verification
`npm run lint && npm run typecheck && npm test && npm run build && npm run smoke`: all green, with the new
unit, integration and smoke tests among them. Then the iPhone check above.

## Escalate when
- A change seems needed in `src/db/`, `src/sync/client.ts`, `server/`, the records or the way photos are
  stored.
- `fetchFull` would have to change, or saving would need the server to send something new.
- The smoke test's downloads don't arrive, or arrive without the date, after two fix attempts.
- Any text in the table doesn't fit a screen at 360 px, or reads wrong in context.

## Open questions
- none

## Notes
- Share sheet, not a zip: only the share sheet puts photos into the iPhone Photos app (decided with the user).
- Saving from all photos, a See all page and a selection; leaving out your own, ticked by default
  (decided with the user: your own photos are already in your gallery).
- The taken date is written back (decided with the user): the app drops all EXIF when it shrinks a photo,
  so without it the gallery would date every photo by the day it was saved. Only the date: the location
  was never kept, and the copy stays the app's 2048 px one.
- The share has no text or link: on iPhone, a share with text loses "Save Images".
- `takenAt` has minutes only, so photos taken in the same minute get the same time (seconds `00`) and may
  sort among themselves in any order in the gallery.
- Fetched photos stay on the phone (`fetchFull` keeps them), as when one is opened: the sheet says so,
  with the size.
- Overlap scan: no unshipped spec touches `src/lib/shareSheet.ts`, `SelectBar`, the photo pages or
  `exif.ts` (`expenses-csv-export` only mentions `shareSheet.ts` as a pattern). `photos-already-in-trip`
  builds after this one (same component file, guide section and screenshots).
- As built:
  - Closing the sheet (Cancel, Done, or leaving the page) stops getting photos ready: no further photo is
    fetched and no further batch starts. A download already under way finishes (`fetchFull` is unchanged).
  - The "only on the server" line waits for the phone's list of files, so it never shows a wrong count
    while the sheet opens. Switching the Files tab to Documents closes an open sheet.
  - Only `select.png` (both languages) was taken again: `photos.png` is scrolled past the new button, and
    the other pictures changed only in rendering on the build machine, so they were kept. The two new
    ones have that machine's fonts and emoji: take them again where the others were made, for one look.
  - The guide and the changelogs write the label as **Leave out the … I added** (the number left out).
  - With every photo yours and the box ticked, the title reads "Save 0 photos to this phone" above
    "All of them are yours: untick to save them.", as specced.
  - Checked in the running app (Playwright, 40 checks): the buttons and where they show; mine left out;
    the "only on the server" line and a photo that can't be fetched; downloads with their dates; the
    select bar's **📥 Save**; Cancel; switching views; and, with a simulated share sheet, cancelled and
    failed shares and 22 photos in parts of 20 and 2, shared as files only. Portuguese and dark mode fit
    360 px.
