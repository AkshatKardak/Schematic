import { test, expect } from '@playwright/test'

test('published scene canvas renders distinct stage labels', async ({ page }) => {
  test.skip(!process.env.E2E_SHARE_SLUG, 'needs a published scene slug')

  const slug = process.env.E2E_SHARE_SLUG!
  await page.goto(`/p/${slug}`)

  // Wait for canvas element
  await expect(page.locator('canvas, [data-testid="studio-canvas-viewport"]').first()).toBeVisible({ timeout: 10000 })

  // Viewer renders pure WebGL with no DOM labels, so assert against the sr-only summary
  const srSummary = page.locator('.sr-only').filter({ hasText: /Stages:/i }).first()
  await expect(srSummary).toBeAttached({ timeout: 10000 })

  const text = (await srSummary.textContent()) || ''
  const stagesPart = text.includes('Stages:') ? text.split('Stages:')[1] : text
  const titles = stagesPart
    .split(',')
    .map((s) => s.replace(/^\s*\d+:\s*/, '').trim())
    .filter((s) => s.length > 0)

  expect(titles.length).toBeGreaterThan(1)
  expect(new Set(titles).size).toBe(titles.length)
})
