import { test, expect } from '@playwright/test'

test.describe('Schematic Static & Navigation Smoke Tests', () => {
  test('/ loads, title matches /Schematic/i, and no console errors', async ({ page }) => {
    const consoleErrors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text())
      }
    })
    page.on('pageerror', (err) => {
      consoleErrors.push(err.message)
    })

    await page.goto('/')
    await expect(page).toHaveTitle(/Schematic/i)
    expect(consoleErrors).toEqual([])
  })

  test('/templates renders the topology cards', async ({ page }) => {
    await page.goto('/templates')
    // Verify template topology names or cards are rendered
    await expect(page.getByText('Sequential Data Pipeline')).toBeVisible({ timeout: 10000 })
    await expect(page.getByText('Hub & Spoke Network')).toBeVisible({ timeout: 10000 })
  })

  test('/examples renders', async ({ page }) => {
    await page.goto('/examples')
    await expect(page.locator('main')).toBeVisible({ timeout: 10000 })
    await expect(page.getByText('Real-World Product Flow Explainer Scenes.')).toBeVisible({ timeout: 10000 })
  })

  test('prefers-reduced-motion: reduce context loads / and still renders hero heading', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    const heroHeading = page.getByRole('heading', { name: /YOUR PRODUCT IS A SYSTEM/i })
    await expect(heroHeading).toBeVisible({ timeout: 10000 })
  })
})
