import { test, expect } from '@playwright/test'

async function dismissLoader(page: import('@playwright/test').Page) {
  await page.waitForSelector('h1', { timeout: 15000 })
  await page.waitForTimeout(600)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: /Enter Workspace|Skip Intro/i })).toHaveCount(0, {
    timeout: 8000,
  })
}

test.describe('Phase 1: Continuous 3D World, Corridor & Hero Composition', () => {
  for (const vp of [
    { width: 1280, height: 720 },
    { width: 1440, height: 900 },
  ]) {
    test(`headline never intersects projected 3D nodes at ${vp.width}x${vp.height}`, async ({ page }) => {
      await page.setViewportSize(vp)
      await page.goto('/', { waitUntil: 'domcontentloaded' })
      await dismissLoader(page)
      await page.waitForFunction(() => (window.__SCHEMATIC_PROJECTED_NODES__?.length ?? 0) > 0, {
        timeout: 15000,
      })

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
    await dismissLoader(page)

    // Switch to Break It / Chaos Deck chapter
    await page.getByRole('button', { name: /Break something/i }).click()
    await expect(page.getByTestId('hud-chapter-card')).toBeVisible({ timeout: 5000 })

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
    await dismissLoader(page)

    const canvas = page.locator('[data-testid="schematic-engine-canvas"] canvas')
    await expect(canvas).toBeAttached({ timeout: 15000 })
    expect(await canvas.count()).toBe(1)
  })

  test('continuous 3D world preserves 6 sections and morphs continuously without hard cuts', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await dismissLoader(page)
    await page.waitForFunction(() => (window.__SCHEMATIC_WORLD_STATE__?.nodePositions.length ?? 0) === 10, {
      timeout: 15000,
    })

    const sectionIds = await page.evaluate(() =>
      Array.from(document.querySelectorAll('main > section')).map((s) => s.id),
    )
    expect(sectionIds).toEqual(['hero', 'problem', 'how-it-works', 'break-it', 'templates', 'auth-cta'])

    const totalScroll = await page.evaluate(
      () => document.documentElement.scrollHeight - window.innerHeight,
    )
    const samples: Array<Array<[number, number, number]>> = []
    for (let i = 0; i <= 5; i++) {
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round((totalScroll * i) / 5))
      await page.waitForTimeout(900)
      const pos = await page.evaluate(() => window.__SCHEMATIC_WORLD_STATE__?.nodePositions ?? [])
      samples.push(pos.map((v) => [...v]))
    }

    expect(samples[0].length).toBe(10)
    // Consecutive coarse scroll samples should show continuous movement across the scene
    let changedCount = 0
    for (let i = 1; i < samples.length; i++) {
      const moved = samples[i].some(
        (p, idx) =>
          Math.abs(p[0] - samples[i - 1][idx][0]) > 0.01 ||
          Math.abs(p[1] - samples[i - 1][idx][1]) > 0.01 ||
          Math.abs(p[2] - samples[i - 1][idx][2]) > 0.01,
      )
      if (moved) changedCount++
    }
    expect(changedCount).toBe(samples.length - 1)
  })
})
