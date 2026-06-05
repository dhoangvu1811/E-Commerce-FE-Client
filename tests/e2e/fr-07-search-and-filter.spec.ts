import { expect, test } from '@playwright/test'
import { mockGuestBootstrap, json, ok, emptyPagination } from '../utils/mock-helpers'

test.describe('FR-07 Search & Filter (P1)', () => {
  test('AC-01 - Tu dong trigger tim kiem khi go tu khoa va chon danh muc', async ({ page }) => {
    let getAllCalls = 0
    let lastQueryString = ''

    // 1. Mock other bootstraps FIRST
    await mockGuestBootstrap(page)

    // 2. Override categories API (for sidebar)
    await page.route(/\/categories(?:\?.*)?$/i, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok({
          categories: [
            { id: 1, name: 'Điện thoại', slug: 'dien-thoai', _count: { products: 10 } },
            { id: 2, name: 'Laptop', slug: 'laptop', _count: { products: 5 } }
          ],
          pagination: emptyPagination
        }))
      })
    })

    // 3. Mock products/getAll API to track query params
    await page.route(/\/products\/getAll(?:\?.*)?$/i, async route => {
      getAllCalls += 1
      lastQueryString = route.request().url().split('?')[1] || ''
      
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok({
          products: [
            {
              id: 101,
              name: 'iPhone 15 Pro Max',
              price: 30000000,
              discount: 0,
              stock: 10,
              slug: 'iphone-15-pro-max',
              status: 'active',
              category: { id: 1, name: 'Điện thoại' }
            }
          ],
          pagination: { ...emptyPagination, totalItems: 1, totalPages: 1 }
        }))
      })
    })

    // 4. Navigate to shop
    await page.goto('/en/shop-with-sidebar')

    // Wait for categories to render
    await expect(page.locator('aside').getByText('Điện thoại')).toBeVisible({ timeout: 10000 })
    await expect(page.getByText('iPhone 15 Pro Max')).toBeVisible({ timeout: 10000 })

    // 5. Input search text
    // Scope to aside to avoid strict mode violation with header search
    const searchInput = page.locator('input[name="search"]').last()
    await searchInput.fill('iphone')

    // Debounce is 350ms, wait for API call
    await expect.poll(() => getAllCalls, { timeout: 10000 }).toBeGreaterThan(1)
    expect(lastQueryString).toContain('search=iphone')

    // 6. Select category
    await page.locator('aside').getByText('Điện thoại').click()

    // Wait for next API call
    await expect.poll(() => getAllCalls, { timeout: 10000 }).toBeGreaterThan(2)
    expect(lastQueryString).toContain('categoryId=1')
  })
})
