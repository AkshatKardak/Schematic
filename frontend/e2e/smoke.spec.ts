import { test, expect } from '@playwright/test'

test.describe('Schematic Critical Path Smoke Test', () => {
  test('landing page loads and allows navigation to login and register', async ({ page }) => {
    await page.goto('/')

    // Check main title or brand link
    await expect(page).toHaveTitle(/Schematic/i)

    // Check login navigation
    await page.goto('/login')
    await expect(page.locator('#email')).toBeVisible()
    await expect(page.locator('#password')).toBeVisible()

    // Check register navigation
    await page.goto('/register')
    await expect(page.locator('#email')).toBeVisible()
    await expect(page.locator('#password')).toBeVisible()
  })

  test('login form has accessible inputs with labels', async ({ page }) => {
    await page.goto('/login')
    await expect(page.locator('#email')).toBeVisible()
    await expect(page.locator('label[for="email"]')).toBeVisible()
    await expect(page.locator('#password')).toBeVisible()
    await expect(page.locator('label[for="password"]')).toBeVisible()
  })

  test('register form has accessible inputs with labels', async ({ page }) => {
    await page.goto('/register')
    await expect(page.locator('#email')).toBeVisible()
    await expect(page.locator('label[for="email"]')).toBeVisible()
    await expect(page.locator('#password')).toBeVisible()
    await expect(page.locator('label[for="password"]')).toBeVisible()
  })
})
