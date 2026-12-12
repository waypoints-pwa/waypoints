import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { dismissNotices, expect, importDemoTrip, test } from './fixtures.ts'

test('leaves out photos already in the trip, unless tapped', async ({ page }) => {
  // A, the same picture smaller and more compressed, and a different one B.
  const tmp = mkdtempSync(join(tmpdir(), 'waypoints-already-added-'))
  const scenes = [
    ['a.jpg', 600, 450, '#ffd1dc', '🌸', 180, 80],
    ['a-small.jpg', 300, 225, '#ffd1dc', '🌸', 90, 50],
    ['b.jpg', 600, 450, '#c7e8f3', '🗼', 180, 80],
  ] as const
  const maker = await page.context().newPage()
  const [a, aSmall, b] = await Promise.all(
    scenes.map(async ([name, width, height, colour, emoji, size, quality]) => {
      const file = join(tmp, name)
      const shooter = await page.context().newPage()
      await shooter.setViewportSize({ width, height })
      await shooter.setContent(`<body style="margin:0;display:grid;place-items:center;height:100vh;background:${colour};font-size:${size}px">${emoji}</body>`)
      await shooter.screenshot({ path: file, type: 'jpeg', quality })
      await shooter.close()
      return file
    }),
  )
  await maker.close()

  const backup = await importDemoTrip(page)
  const id = backup.trips[0].id
  const pick = (file: string | string[]) => page.locator('input[type=file][accept="image/*"]').setInputFiles(file)
  const add = page.getByRole('button', { name: 'Add', exact: true })
  const already = page.getByText("1 is already in the trip: it won't be added. Tap it to add it anyway.")

  await page.goto(`#/trips/${id}/photos`)
  await dismissNotices(page)
  await pick(a)
  await add.click()
  await expect(page.getByText('Added 1 photo.', { exact: true })).toBeVisible()

  // A smaller copy of A is found; B is new.
  await pick([aSmall, b])
  await expect(already).toBeVisible()
  await expect(page.locator('.add-panel strong').filter({ hasText: /^Add 1 photo/ })).toBeVisible()
  await add.click()
  await expect(page.getByText('Added 1 photo. 1 was already in the trip.')).toBeVisible()
  await page.goto(`#/trips/${id}/photos/trip`)
  await expect(page.getByText('2 photos')).toBeVisible()

  // Every picked photo is a match: nothing to add until one is tapped.
  await page.goto(`#/trips/${id}/photos`)
  await pick(a)
  await expect(already).toBeVisible()
  await expect(add).toBeDisabled()
  const tile = page.locator('.add-panel button.tile')
  await tile.click()
  await expect(tile).toHaveAttribute('aria-pressed', 'true')
  await expect(add).toBeEnabled()
  await add.click()
  await expect(page.getByText('Added 1 photo.', { exact: true })).toBeVisible()
  await page.goto(`#/trips/${id}/photos/trip`)
  await expect(page.getByText('3 photos')).toBeVisible()

  // On an item's page, against the whole trip's photos.
  await page.goto(`#/trips/${id}/activities/${backup.activities[0].id}`)
  await pick(b)
  await expect(page.getByText('1 is already in the trip', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
})
