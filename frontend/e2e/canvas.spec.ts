import { test, expect } from '@playwright/test'

test('published scene canvas renders distinct stage labels', async ({ page }) => {
  test.skip(!process.env.E2E_SHARE_SLUG, 'needs a published scene slug')

  const slug = process.env.E2E_SHARE_SLUG!
  await page.goto(`/p/${slug}`)

  // Wait for canvas viewport or viewer canvas
  const canvasElement = page.locator('canvas, [data-testid="studio-canvas-viewport"]').first()
  await expect(canvasElement).toBeVisible({ timeout: 10000 })

  // Find stage titles from viewer sections or canvas labels
  const headings = page.locator('h2, [data-testid="stage-label"]')
  await expect(headings.first()).toBeVisible({ timeout: 10000 })

  const rawLabels = await headings.allTextContents()
  const cleanLabels = rawLabels.map((s) => s.trim()).filter((s) => s.length > 0)

  expect(cleanLabels.length).toBeGreaterThan(1)
  const uniqueLabels = new Set(cleanLabels)
  expect(uniqueLabels.size).toBe(cleanLabels.length)
})
