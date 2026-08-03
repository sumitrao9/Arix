import { test, expect } from '@playwright/test'

test.describe('Arix E2E', () => {
  test('application loads', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle(/Arix/)
  })
})
