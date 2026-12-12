import { mkdtempSync, readFileSync, utimesSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { exifTakenAt } from '../src/domain/exif.ts'
import { expect, importDemoTrip, pickMe, test } from './fixtures.ts'

test('saves the trip photos to the phone, with the date they were taken', async ({ page }) => {
  // Two JPEG photos, dated by their files (Lisbon is UTC+1 in April).
  const tmp = mkdtempSync(join(tmpdir(), 'waypoints-save-photos-'))
  const scenes = [
    ['#ffd1dc', '🌸', '2026-04-10T09:00:00Z', '2026-04-10T10:00'],
    ['#c7e8f3', '🗼', '2026-04-10T10:00:00Z', '2026-04-10T11:00'],
  ]
  const maker = await page.context().newPage()
  const files: string[] = []
  for (const [i, [colour, emoji, when]] of scenes.entries()) {
    await maker.setViewportSize({ width: 600, height: 450 })
    await maker.setContent(`<body style="margin:0;display:grid;place-items:center;height:100vh;background:${colour};font-size:180px">${emoji}</body>`)
    const file = join(tmp, `photo-${i + 1}.jpg`)
    await maker.screenshot({ path: file, type: 'jpeg', quality: 80 })
    utimesSync(file, new Date(when), new Date(when))
    files.push(file)
  }
  await maker.close()
  const taken = scenes.map((s) => s[3])

  const trip = await importDemoTrip(page)
  const id = trip.trips[0].id
  await pickMe(page, id, 'Ana')

  await page.goto(`#/trips/${id}/photos`)
  await page.locator('input[type=file][accept="image/*"]').setInputFiles(files)
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(page.getByText('Added 2 photos.')).toBeVisible()

  await page.goto(`#/trips/${id}/photos?view=photos`)
  await page.getByRole('button', { name: '📥 Save to phone' }).click()
  const leaveOut = page.getByLabel('Leave out the 2 I added')
  await expect(leaveOut).toBeChecked()
  await expect(page.getByText('All of them are yours: untick to save them.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Continue' })).toBeDisabled()
  await leaveOut.uncheck()
  await expect(page.getByText('Save 2 photos to this phone')).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()

  const downloads: Promise<import('@playwright/test').Download>[] = []
  page.on('download', (d) => downloads.push(Promise.resolve(d)))
  await page.getByRole('button', { name: '📥 Save 2 photos' }).click()
  await expect(page.getByText('Saved 2 photos.')).toBeVisible()
  const got = await Promise.all(downloads)
  expect(got).toHaveLength(2)
  const dates: string[] = []
  for (const d of got) {
    const path = await d.path()
    dates.push(exifTakenAt(new Uint8Array(readFileSync(path))) ?? '')
  }
  expect(dates.sort()).toEqual([...taken].sort())
  await page.getByRole('button', { name: 'Done', exact: true }).click()
  await expect(page.getByText('Saved 2 photos.')).toHaveCount(0)

  // Selected photos only.
  await page.getByRole('button', { name: 'Select', exact: true }).click()
  await page.locator('button.tile').first().click()
  await page.getByRole('button', { name: '📥 Save', exact: true }).click()
  await expect(page.getByRole('button', { name: '📥 Save', exact: true })).toHaveCount(0)
  await expect(page.getByLabel('Leave out the one I added')).toBeChecked()
  await expect(page.getByText('All of them are yours: untick to save them.')).toBeVisible()
  await page.getByLabel('Leave out the one I added').uncheck()
  await expect(page.getByText('Save 1 photo to this phone')).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: '📥 Save 1 photo' }).click()
  await expect(page.getByText('Saved 1 photo.')).toBeVisible()
  expect(await Promise.all(downloads)).toHaveLength(3)

  // Where the button is, and where it isn't.
  await page.goto(`#/trips/${id}/photos/trip`)
  await expect(page.getByRole('button', { name: '📥 Save to phone' })).toBeVisible()
  await page.goto(`#/trips/${id}/photos`)
  await expect(page.getByRole('tab', { name: 'Documents' })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('button', { name: '📥 Save to phone' })).toHaveCount(0)
})
