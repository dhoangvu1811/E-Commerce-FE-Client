import { expect, test } from '@playwright/test'
import { mockAuthenticatedBootstrap, mockGHNLocationsAndQuote, mockProductsAPI, json, ok } from '../utils/mock-helpers'

test.describe('FR-06 Voucher Edge Cases (P1)', () => {
  test.beforeEach(async ({ page }) => {
    // Setup common environment for checkout page
    await mockAuthenticatedBootstrap(page)
    await mockGHNLocationsAndQuote(page)
    await mockProductsAPI(page)
  })

  test('AC-01 - Hien thi loi khi voucher het han hoac khong hoat dong', async ({ page }) => {
    let verifyCalls = 0

    // Mock voucher verify to return 400 Expired
    await page.route(/\/vouchers\/verify(?:\?.*)?$/i, async route => {
      verifyCalls += 1
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: json({
          code: 400,
          message: 'Voucher đã hết hạn sử dụng',
          data: null
        })
      })
    })

    await page.goto('/checkout')

    // Apply expired voucher
    await page.locator('input[type="text"]').last().fill('EXPIRED50')
    await page.getByRole('button', { name: /Apply|Áp dụng/i }).click()

    await expect.poll(() => verifyCalls, { timeout: 10000 }).toBeGreaterThan(0)

    // Verify error toast/message is displayed
    await expect(page.getByText('Voucher đã hết hạn sử dụng').first()).toBeVisible({ timeout: 10000 })
  })

  test('AC-02 - Hien thi loi khi don hang khong dat gia tri toi thieu', async ({ page }) => {
    let verifyCalls = 0

    // Mock voucher verify to return 400 Min Order Value not met
    await page.route(/\/vouchers\/verify(?:\?.*)?$/i, async route => {
      verifyCalls += 1
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: json({
          code: 400,
          message: 'Đơn hàng chưa đạt giá trị tối thiểu để áp dụng voucher này',
          data: null
        })
      })
    })

    await page.goto('/checkout')

    // Apply voucher
    await page.locator('input[type="text"]').last().fill('MIN500K')
    await page.getByRole('button', { name: /Apply|Áp dụng/i }).click()

    await expect.poll(() => verifyCalls, { timeout: 10000 }).toBeGreaterThan(0)

    // Verify error toast/message is displayed
    await expect(page.getByText('Đơn hàng chưa đạt giá trị tối thiểu để áp dụng voucher này').first()).toBeVisible({ timeout: 10000 })
  })

  test('AC-03 - Hien thi loi khi nhap voucher khong ton tai', async ({ page }) => {
    let verifyCalls = 0

    // Mock voucher verify to return 404 Not Found
    await page.route(/\/vouchers\/verify(?:\?.*)?$/i, async route => {
      verifyCalls += 1
      await route.fulfill({
        status: 404,
        contentType: 'application/json',
        body: json({
          code: 404,
          message: 'Voucher không tồn tại',
          data: null
        })
      })
    })

    await page.goto('/checkout')

    // Apply fake voucher
    await page.locator('input[type="text"]').last().fill('FAKE999')
    await page.getByRole('button', { name: /Apply|Áp dụng/i }).click()

    await expect.poll(() => verifyCalls, { timeout: 10000 }).toBeGreaterThan(0)

    // Verify error toast/message is displayed
    await expect(page.getByText('Voucher không tồn tại').first()).toBeVisible({ timeout: 10000 })
  })
})
