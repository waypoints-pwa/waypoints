import { dismissNotices, expect, importDemoTrip, pickMe, test } from './fixtures.ts'

test('counting the cash saves the gap as a group expense whose category is picked later', async ({ page }) => {
  const backup = await importDemoTrip(page)
  const trip = backup.trips[0].id
  await pickMe(page, trip, 'Ana')
  await page.goto(`#/trips/${trip}/money`)
  await dismissNotices(page)

  // Read the yen left off the page, then count 1,000 less than that.
  const line = page.getByText(/^Cash left:.*¥/)
  await expect(line).toBeVisible()
  const text = (await line.textContent()) ?? ''
  const left = Number(text.replace(/^Cash left:/, '').replace(/[^0-9]/g, ''))
  expect(left).toBeGreaterThan(1000)

  await line.locator('xpath=..').getByRole('button', { name: 'Count' }).click()
  await page.getByLabel('How much do you have now?').fill(String(left - 1000))
  await page.getByRole('button', { name: 'Check' }).click()
  await expect(page.getByText('is missing.')).toBeVisible()
  await page.getByRole('button', { name: 'Add it as a group expense' }).click()

  // The new expense waits for a category, and cash left is what was counted.
  await expect(page.getByText('1 expense needs a category.')).toBeVisible()
  await expect(page.getByText('pick a category')).toBeVisible()
  await expect(page.getByText(/^Cash left:.*¥/)).toContainText((left - 1000).toLocaleString('en-US'))

  await page.getByRole('link', { name: /Missing cash/ }).click()
  await expect(page.getByText('Needs a category').first()).toBeVisible()
  await page.getByRole('link', { name: 'Edit', exact: true }).click()
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Choose a category.')).toBeVisible()
  await page.getByRole('radio', { name: /Food/ }).click()
  await page.getByRole('button', { name: 'Save' }).click()

  await page.goto(`#/trips/${trip}/money`)
  await expect(page.getByText('Missing cash').first()).toBeVisible()
  await expect(page.getByText('pick a category')).toHaveCount(0)
  await expect(page.getByText('needs a category.')).toHaveCount(0)
})
