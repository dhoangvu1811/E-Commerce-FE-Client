import { expect, test } from '@playwright/test'
import { mockAuthenticatedBootstrap, mockGHNLocationsAndQuote, mockProductsAPI, json, ok } from '../utils/mock-helpers'

test.describe('FR-04 Checkout COD Flow (P0)', () => {
  test('AC-01 - User thanh toan COD thanh cong', async ({ page }) => {
    let orderCreationCalls = 0
    let createdOrderPayload: Record<string, unknown> | undefined

    // Mock authenticated state
    await mockAuthenticatedBootstrap(page)
    await mockGHNLocationsAndQuote(page)
    await mockProductsAPI(page)
    await mockProductsAPI(page)

    // Mock order creation
    await page.route(/\/orders\/create(?:\?.*)?$/i, async route => {
      orderCreationCalls += 1
      createdOrderPayload = route.request().postDataJSON() as Record<string, unknown>

      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: json(ok({
          orderId: 'ORD-001',
          orderCode: 'ORD-20260602-001',
          totalAmount: 300000,
          paymentStatus: 'unpaid',
          status: 'Pending'
        }, 'Tao don hang thanh cong', 201))
      })
    })

    // Navigate to checkout
    await page.goto('/checkout')

    // Wait for checkout page to load
    await expect(page.getByRole('heading', { name: /Shipping Information/i })).toBeVisible()

    // Verify address is auto-selected (mock already provides default address)
    await expect(page.locator('p', { hasText: 'Test User' })).toBeVisible()

    // Select COD payment method (should be default)
    await page.getByRole('radio', { name: /Cash on Delivery|Thanh toán khi nhận hàng/i }).check()

    // Click Place Order button
    await page.getByRole('button', { name: /Place Order/i }).click()

    // Wait for order creation API call
    await expect.poll(() => orderCreationCalls, { timeout: 10000 }).toBeGreaterThan(0)

    // Verify redirect to my-account (success page)
    await expect(page).toHaveURL(/\/my-account/, { timeout: 15000 })

    // Verify order payload
    expect(createdOrderPayload?.paymentMethod).toBe('COD')
    expect(createdOrderPayload?.shippingAddressId).toBe(1)
  })

  test('AC-02 - User ap dung voucher va thanh toan COD', async ({ page }) => {
    let voucherVerifyCalls = 0
    let orderCreationCalls = 0

    await mockAuthenticatedBootstrap(page)
    await mockGHNLocationsAndQuote(page)
    await mockProductsAPI(page)

    // Mock voucher verification
    await page.route(/\/vouchers\/verify(?:\?.*)?$/i, async route => {
      voucherVerifyCalls += 1
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok({
          voucher: {
            id: 5,
            code: 'DISCOUNT50',
            type: 'fixed',
            amount: 50000,
            isActive: true
          },
          discount: 50000,
          payable: 220000
        }, 'Voucher hop le'))
      })
    })

    // Mock order creation
    await page.route(/\/orders\/create(?:\?.*)?$/i, async route => {
      orderCreationCalls += 1
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: json(ok({
          orderId: 'ORD-002',
          orderCode: 'ORD-20260602-002',
          totalAmount: 250000,
          paymentStatus: 'unpaid',
          status: 'Pending'
        }, 'Tao don hang thanh cong', 201))
      })
    })

    await page.goto('/checkout')

    // Wait for page load
    await expect(page.getByRole('heading', { name: /Shipping Information/i })).toBeVisible()

    // Apply voucher
    await page.locator('input[type="text"]').last().fill('DISCOUNT50')
    await page.getByRole('button', { name: /Apply|Áp dụng/i }).click()

    // Wait for voucher verification
    await expect.poll(() => voucherVerifyCalls, { timeout: 10000 }).toBeGreaterThan(0)

    // Select COD and place order
    await page.getByRole('radio', { name: /Cash on Delivery|Thanh toán khi nhận hàng/i }).check()
    await page.getByRole('button', { name: /Place Order|Đặt hàng/i }).click()

    await expect.poll(() => orderCreationCalls, { timeout: 10000 }).toBeGreaterThan(0)
    await expect(page).toHaveURL(/\/my-account/, { timeout: 15000 })
  })

  test('AC-03 - Khong the checkout khi gio hang rong', async ({ page }) => {
    await mockAuthenticatedBootstrap(page)
    await mockProductsAPI(page)

    // Override cart to be empty
    await page.route(/\/cart(?:\?.*)?$/i, async route => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: json(ok({ items: [], totalPrice: 0, totalItems: 0 }))
        })
      }
    })

    await page.goto('/checkout')

    // Should show empty cart message
    await expect(page.locator('.text-center p').first()).toBeVisible()
    await expect(page.getByRole('button', { name: /Continue Shopping|Tiếp tục mua sắm/i })).toBeVisible()
  })

  test('AC-04 - Khong the checkout khi chua chon dia chi', async ({ page }) => {
    await mockAuthenticatedBootstrap(page)
    await mockGHNLocationsAndQuote(page)
    await mockProductsAPI(page)

    // Override shipping addresses to be empty
    await page.route(/\/shipping-addresses(?:\?.*)?$/i, async route => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: json(ok([]))
        })
      }
    })

    await page.goto('/checkout')

    // Wait for page load
    await expect(page.getByRole('heading', { name: /Shipping Information/i })).toBeVisible()

    // Verify Place Order button is disabled without address
    await expect(page.getByRole('button', { name: /Place Order|Đặt hàng/i })).toBeDisabled()
  })
})
