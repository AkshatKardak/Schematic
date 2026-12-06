import { test, expect, type Page } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const SCRATCH_DIR = path.resolve(__dirname, '../test-results/phase2')

const SAMPLE_STORY_SCENE = {
  id: 'scene-story-food-delivery',
  project_id: 1,
  version_number: 1,
  title: 'How a Dinner Delivery Reaches Your Door',
  status: 'published',
  template_type: 'linear_pipeline',
  share_slug: 'story-delivery-demo',
  created_at: '2026-12-04T00:00:00Z',
  updated_at: '2026-12-04T00:00:00Z',
  nodes: [
    { id: 'diner', scene_id: 'scene-story-food-delivery', label: 'Hungry Diner', node_type: 'person', redundancy: 1, is_public: true, has_auth: true, meta: { kind: 'person', action: 'arrives' } },
    { id: 'phone_app', scene_id: 'scene-story-food-delivery', label: 'Delivery Phone App', node_type: 'phone', redundancy: 1, is_public: true, has_auth: true, meta: { kind: 'phone', action: 'arrives' } },
    { id: 'order_desk', scene_id: 'scene-story-food-delivery', label: 'Order Helper', node_type: 'brain', redundancy: 1, is_public: false, has_auth: true, meta: { kind: 'brain', action: 'checks' } },
    { id: 'card_pay', scene_id: 'scene-story-food-delivery', label: 'Card Payment Check', node_type: 'payment', redundancy: 1, is_public: false, has_auth: true, meta: { kind: 'payment', action: 'pays' } },
    { id: 'menu_shop', scene_id: 'scene-story-food-delivery', label: 'Restaurant Kitchen', node_type: 'shop', redundancy: 1, is_public: false, has_auth: true, meta: { kind: 'shop', action: 'checks' } },
    { id: 'kitchen_ledger', scene_id: 'scene-story-food-delivery', label: 'Order Record Book', node_type: 'vault', redundancy: 1, is_public: false, has_auth: true, meta: { kind: 'vault', action: 'stores' } },
    { id: 'courier', scene_id: 'scene-story-food-delivery', label: 'Nearby Driver', node_type: 'delivery', redundancy: 1, is_public: false, has_auth: true, meta: { kind: 'delivery', action: 'delivers' } },
    { id: 'route_clock', scene_id: 'scene-story-food-delivery', label: 'Arrival Timer', node_type: 'clock', redundancy: 1, is_public: false, has_auth: true, meta: { kind: 'clock', action: 'delivers' } },
    { id: 'door_bell', scene_id: 'scene-story-food-delivery', label: 'Text Updates', node_type: 'message', redundancy: 1, is_public: false, has_auth: true, meta: { kind: 'message', action: 'notifies' } },
    { id: 'support_team', scene_id: 'scene-story-food-delivery', label: 'Care Desk', node_type: 'team', redundancy: 1, is_public: false, has_auth: true, meta: { kind: 'team', action: 'recovers' } },
  ],
  edges: [
    { id: 'e1', scene_id: 'scene-story-food-delivery', from_node_id: 'diner', to_node_id: 'phone_app', protocol: 'HTTPS', latency_ms: 20, label: 'Picks dishes' },
    { id: 'e2', scene_id: 'scene-story-food-delivery', from_node_id: 'phone_app', to_node_id: 'order_desk', protocol: 'HTTPS', latency_ms: 20, label: 'Order details' },
    { id: 'e3', scene_id: 'scene-story-food-delivery', from_node_id: 'order_desk', to_node_id: 'card_pay', protocol: 'HTTPS', latency_ms: 25, label: 'Card hold' },
    { id: 'e4', scene_id: 'scene-story-food-delivery', from_node_id: 'card_pay', to_node_id: 'kitchen_ledger', protocol: 'SQL', latency_ms: 30, label: 'Confirmed receipt' },
    { id: 'e5', scene_id: 'scene-story-food-delivery', from_node_id: 'order_desk', to_node_id: 'menu_shop', protocol: 'HTTPS', latency_ms: 18, label: 'Prep ticket' },
    { id: 'e6', scene_id: 'scene-story-food-delivery', from_node_id: 'menu_shop', to_node_id: 'courier', protocol: 'AMQP', latency_ms: 15, label: 'Warm meal bag' },
    { id: 'e7', scene_id: 'scene-story-food-delivery', from_node_id: 'order_desk', to_node_id: 'route_clock', protocol: 'HTTPS', latency_ms: 18, label: 'Route miles' },
    { id: 'e8', scene_id: 'scene-story-food-delivery', from_node_id: 'courier', to_node_id: 'door_bell', protocol: 'AMQP', latency_ms: 15, label: 'Arrival ping' },
    { id: 'e9', scene_id: 'scene-story-food-delivery', from_node_id: 'door_bell', to_node_id: 'diner', protocol: 'HTTPS', latency_ms: 15, label: 'Live alert' },
    { id: 'e10', scene_id: 'scene-story-food-delivery', from_node_id: 'diner', to_node_id: 'support_team', protocol: 'HTTPS', latency_ms: 20, label: 'Help request' },
  ],
  stages: [
    { id: 'ch1', scene_id: 'scene-story-food-delivery', order_index: 0, title: 'Hungry Tap', description: 'A diner picks dinner on their phone and sends the order.', focus_node_ids: ['diner', 'phone_app', 'order_desk'], camera_keyframe: { action: 'arrives', narrative_shape: 'journey' } },
    { id: 'ch2', scene_id: 'scene-story-food-delivery', order_index: 1, title: 'Quick Card Check', description: 'The payment helper makes sure the card clears before cooking.', focus_node_ids: ['order_desk', 'card_pay', 'kitchen_ledger'], camera_keyframe: { action: 'pays', narrative_shape: 'journey' } },
    { id: 'ch3', scene_id: 'scene-story-food-delivery', order_index: 2, title: 'Kitchen Fires Up', description: 'The restaurant kitchen receives the ticket and starts cooking.', focus_node_ids: ['order_desk', 'menu_shop'], camera_keyframe: { action: 'checks', narrative_shape: 'journey' } },
    { id: 'ch4', scene_id: 'scene-story-food-delivery', order_index: 3, title: 'Driver Heads Out', description: 'A nearby driver grabs the packed meal and watches the timer.', focus_node_ids: ['menu_shop', 'courier', 'route_clock'], camera_keyframe: { action: 'delivers', narrative_shape: 'journey' } },
    { id: 'ch5', scene_id: 'scene-story-food-delivery', order_index: 4, title: 'Doorstep Bell', description: 'Live updates alert the diner the moment dinner lands at the door.', focus_node_ids: ['courier', 'door_bell', 'diner'], camera_keyframe: { action: 'notifies', narrative_shape: 'journey' } },
    { id: 'ch6', scene_id: 'scene-story-food-delivery', order_index: 5, title: 'Easy Fix Guarantee', description: 'If anything goes wrong, the care desk steps in right away.', focus_node_ids: ['diner', 'support_team', 'kitchen_ledger'], camera_keyframe: { action: 'recovers', narrative_shape: 'journey' } },
  ],
  config_json: { template: 'linear_pipeline', stages: [] },
}

async function dismissLoader(page: Page) {
  await page.waitForSelector('h1', { timeout: 15000 })
  await page.waitForTimeout(400)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: /Enter Workspace|Skip Intro/i })).toHaveCount(0, {
    timeout: 8000,
  })
}

async function assertZeroPairwiseOverlapAndBounds(
  page: Page,
  boxes: Array<{ name: string; rect: { x: number; y: number; width: number; height: number } }>,
  viewport: { width: number; height: number }
) {
  for (const item of boxes) {
    expect(item.rect.x, `${item.name} left edge`).toBeGreaterThanOrEqual(-1)
    expect(item.rect.y, `${item.name} top edge`).toBeGreaterThanOrEqual(-1)
    expect(item.rect.x + item.rect.width, `${item.name} right edge`).toBeLessThanOrEqual(viewport.width + 1)
    expect(item.rect.y + item.rect.height, `${item.name} bottom edge`).toBeLessThanOrEqual(viewport.height + 1)
  }

  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i].rect
      const b = boxes[j].rect
      const horiz = a.x < b.x + b.width - 2 && a.x + a.width > b.x + 2
      const vert = a.y < b.y + b.height - 2 && a.y + a.height > b.y + 2
      expect(
        horiz && vert,
        `Overlap detected between ${boxes[i].name} and ${boxes[j].name}`
      ).toBe(false)
    }
  }
}

test.describe('Phase 2 Storytelling 3D Verification', () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCRATCH_DIR, { recursive: true })
  })

  test('renders every story chapter cleanly, captures screenshots, and verifies zero overlap at 1280x720 and 390x844', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))

    await page.route('**/public/scenes/story-delivery-demo*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(SAMPLE_STORY_SCENE),
      })
    })
    await page.route('**/public/scenes/*/events', async (route) => {
      await route.fulfill({ status: 204, body: '' })
    })

    // 1. Desktop 1280x720 — walk all 6 chapters & capture screenshots
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.goto('/p/story-delivery-demo', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 15000 })
    await page.waitForTimeout(800)

    for (let i = 0; i < 6; i++) {
      const card = page.locator(`#stage-${i}`)
      await card.scrollIntoViewIfNeeded()
      await page.waitForTimeout(450)
      await expect(card).toBeVisible()
      await page.screenshot({ path: path.join(SCRATCH_DIR, `phase2-chapter-${i + 1}-desktop.png`) })

      const cardBox = await card.locator('> div').evaluate((el) => {
        const r = el.getBoundingClientRect()
        return { x: r.left, y: r.top, width: r.width, height: r.height }
      })
      const dockBox = await page.locator('a[href*="/present"]').locator('..').evaluate((el) => {
        const r = el.getBoundingClientRect()
        return { x: r.left, y: r.top, width: r.width, height: r.height }
      })
      const boxRects = [{ name: `chapter-${i + 1}-card`, rect: cardBox }, { name: 'bottom-dock', rect: dockBox }]
      await assertZeroPairwiseOverlapAndBounds(page, boxRects, { width: 1280, height: 720 })
    }

    // Check modal bounds at 1280x720 (Export / Feedback modal)
    await page.getByRole('button', { name: /Feedback/i }).click()
    const feedbackHeading = page.getByRole('heading', { level: 3 }).first()
    await expect(feedbackHeading).toBeVisible({ timeout: 4000 })
    const modalRectDesktop = await feedbackHeading.locator('..').evaluate((el) => {
      const r = el.getBoundingClientRect()
      return { x: r.left, y: r.top, width: r.width, height: r.height }
    })
    await assertZeroPairwiseOverlapAndBounds(
      page,
      [{ name: 'feedback-modal-desktop', rect: modalRectDesktop }],
      { width: 1280, height: 720 }
    )
    await page.keyboard.press('Escape')

    // 2. Mobile 390x844 — inspect chapter 1 + dock & modal overlap
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/p/story-delivery-demo', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 15000 })
    await page.locator('#stage-0').scrollIntoViewIfNeeded()
    await page.waitForTimeout(550)
    await page.screenshot({ path: path.join(SCRATCH_DIR, 'phase2-mobile-390.png') })

    const mobileCardBox = await page.locator('#stage-0 > div').evaluate((el) => {
      const r = el.getBoundingClientRect()
      return { x: r.left, y: r.top, width: r.width, height: r.height }
    })
    const mobileDockBox = await page.locator('a[href*="/present"]').locator('..').evaluate((el) => {
      const r = el.getBoundingClientRect()
      return { x: r.left, y: r.top, width: r.width, height: r.height }
    })
    await assertZeroPairwiseOverlapAndBounds(
      page,
      [
        { name: 'mobile-chapter-1-card', rect: mobileCardBox },
        { name: 'mobile-bottom-dock', rect: mobileDockBox },
      ],
      { width: 390, height: 844 }
    )

    expect(errors).toEqual([])
  })

  test('measures FPS across 10 scroll stops on mid tier using built-in FPS debug hook', async ({ page }) => {
    test.setTimeout(60000)
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.addInitScript(() => {
      window.__SCHEMATIC_ENABLE_FPS_DEBUG__ = true
    })

    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await dismissLoader(page)
    await page.waitForFunction(
      () => (window.__SCHEMATIC_WORLD_STATE__?.nodePositions.length ?? 0) === 10,
      { timeout: 15000 }
    )

    const gpuInfo = await page.evaluate(() => {
      const c = document.createElement('canvas')
      const gl = c.getContext('webgl2') || c.getContext('webgl')
      if (!gl) return { renderer: 'unavailable', tier: window.__SCHEMATIC_WORLD_STATE__?.tier ?? 'unknown' }
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      const renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || 'unknown') : 'masked'
      return {
        renderer,
        tier: window.__SCHEMATIC_WORLD_STATE__?.tier ?? 'unknown',
      }
    })

    const maxScroll = await page.evaluate(
      () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
    )

    const samples: Array<{ stop: number; scrollY: number; fps: number }> = []
    for (let i = 0; i < 10; i++) {
      const scrollY = Math.round((maxScroll * i) / 9)
      await page.evaluate((y) => window.scrollTo(0, y), scrollY)
      await page.waitForTimeout(550)
      const fps = await page.evaluate(() => window.__SCHEMATIC_WORLD_STATE__?.fps ?? 0)
      samples.push({ stop: i + 1, scrollY, fps })
    }

    const validFps = samples.map((s) => s.fps).filter((f) => f > 0)
    expect(validFps.length).toBeGreaterThanOrEqual(8)
    const sorted = [...validFps].sort((a, b) => a - b)
    const minFps = sorted[0]
    const medianFps = sorted[Math.floor(sorted.length / 2)]
    const maxFps = sorted[sorted.length - 1]
    const report = { gpuInfo, samples, minFps, medianFps, maxFps }
    fs.writeFileSync(path.join(SCRATCH_DIR, 'phase2-fps-report.json'), JSON.stringify(report, null, 2))
    console.log('PHASE2_FPS_REPORT=' + JSON.stringify(report))
  })
})
