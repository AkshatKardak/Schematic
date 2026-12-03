import { test, expect } from '@playwright/test'

test.describe('Phase 1: Continuous 3D World, Corridor & Hero Composition', () => {
  for (const vp of [
    { width: 1280, height: 720 },
    { width: 1440, height: 900 },
  ]) {
    test(`headline never intersects projected 3D nodes at ${vp.width}x${vp.height}`, async ({ page }) => {
      await page.setViewportSize(vp)
      await page.goto('/', { waitUntil: 'domcontentloaded' })
      // Dismiss intro loader via Escape
      await page.waitForSelector('h1', { timeout: 15000 })
      await page.keyboard.press('Escape')
      await page.waitForTimeout(800)

      const headline = page.getByTestId('hero-headline')
      await expect(headline).toBeVisible()
      const headlineBox = await headline.boundingBox()
      expect(headlineBox).not.toBeNull()

      // Read projected 3D node screen positions exposed by CameraController
      const projected = await page.evaluate(() => window.__SCHEMATIC_PROJECTED_NODES__ ?? [])
      expect(projected.length).toBeGreaterThan(0)

      for (const node of projected) {
        const nodeMinX = node.screenX - node.radiusPx
        const nodeMaxX = node.screenX + node.radiusPx
        const nodeMinY = node.screenY - node.radiusPx
        const nodeMaxY = node.screenY + node.radiusPx

        const overlapsX = nodeMaxX >= headlineBox!.x && nodeMinX <= headlineBox!.x + headlineBox!.width
        const overlapsY = nodeMaxY >= headlineBox!.y && nodeMinY <= headlineBox!.y + headlineBox!.height
        expect(overlapsX && overlapsY).toBe(false)
      }
    })
  }

  test('HUD chapter bar and chaos panel do not overlap at 1280x720', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('h1', { timeout: 15000 })
    await page.keyboard.press('Escape')
    await page.waitForTimeout(500)

    // Switch to Chaos Deck chapter
    await page.getByRole('button', { name: /Inspect Chaos Deck/i }).click()
    await page.waitForTimeout(300)

    const barBox = await page.getByTestId('hud-chapter-bar').boundingBox()
    const cardBox = await page.getByTestId('hud-chapter-card').boundingBox()
    const chaosBox = await page.getByTestId('hud-interactive-panel').boundingBox()

    expect(barBox).not.toBeNull()
    expect(cardBox).not.toBeNull()
    expect(chaosBox).not.toBeNull()

    // Chapter bar sits strictly above both columns
    expect(barBox!.y + barBox!.height).toBeLessThanOrEqual(cardBox!.y + 1)
    expect(barBox!.y + barBox!.height).toBeLessThanOrEqual(chaosBox!.y + 1)

    // Two-column layout below 1440px: chapter card and chaos panel sit side by side without intersection
    const horizOverlap =
      cardBox!.x < chaosBox!.x + chaosBox!.width && cardBox!.x + cardBox!.width > chaosBox!.x
    const vertOverlap =
      cardBox!.y < chaosBox!.y + chaosBox!.height && cardBox!.y + cardBox!.height > chaosBox!.y
    expect(horizOverlap && vertOverlap).toBe(false)
  })

  test('renders real 3D Canvas on mobile (390x844)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('h1', { timeout: 15000 })
    await page.keyboard.press('Escape')
    await page.waitForTimeout(800)

    const canvasCount = await page.locator('[data-testid="schematic-engine-canvas"] canvas').count()
    expect(canvasCount).toBe(1)
  })
})
