import { expect, test } from '@playwright/test'
import { mockAuthenticatedBootstrap, mockProductsAPI, json, ok, authUser } from '../utils/mock-helpers'

test.describe('FR-05 Cart Sync After Login (P0)', () => {
  test('AC-01 - Guest cart duoc dong bo sau khi dang nhap', async ({ page }) => {
    let loginCalls = 0
    let syncCalls = 0
    let syncPayload: Record<string, unknown> | undefined
    let isLoggedIn = false

    // Mock login endpoint
    await page.route(/\/users\/login(?:\?.*)?$/i, async route => {
      loginCalls += 1
      isLoggedIn = true
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok({ user: authUser, sessionId: 'session-sync-01' }, 'Dang nhap thanh cong'))
      })
    })

    // Mock /users/me to track auth state
    await page.route(/\/users\/me(?:\?.*)?$/i, async route => {
      if (!isLoggedIn) {
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: json({ code: 401, message: 'Unauthorized' })
        })
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: json(ok(authUser, 'Lay thong tin nguoi dung hien tai thanh cong'))
        })
      }
    })

    // Mock cart sync endpoint
    await page.route(/\/cart\/sync(?:\?.*)?$/i, async route => {
      syncCalls += 1
      syncPayload = route.request().postDataJSON() as Record<string, unknown>

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok({
          items: [
            {
              id: 501,
              productId: 99,
              quantity: 2,
              price: 150000,
              product: {
                id: 99,
                name: 'Guest Product Synced',
                price: 150000,
                discountedPrice: 135000,
                image: '/images/product/product-01.png',
                stock: 10,
                slug: 'guest-product-synced'
              }
            }
          ],
          totalPrice: 270000,
          totalItems: 2,
          adjustedItems: []
        }, 'Dong bo gio hang thanh cong'))
      })
    })

    // Mock cart GET after sync
    await page.route(/\/cart(?:\?.*)?$/i, async route => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: json(ok({
            items: [
              {
                id: 501,
                productId: 99,
                quantity: 2,
                price: 150000,
                product: {
                  id: 99,
                  name: 'Guest Product Synced',
                  price: 150000,
                  discountedPrice: 135000,
                  image: '/images/product/product-01.png',
                  stock: 10,
                  slug: 'guest-product-synced'
                }
              }
            ],
            totalPrice: 270000,
            totalItems: 2
          }))
        })
      }
    })

    // Mock other bootstrap APIs
    await page.route(/\/categories(?:\?.*)?$/i, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok({ categories: [], pagination: { page: 1, itemsPerPage: 20, totalItems: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false } }))
      })
    })

    await page.route(/\/wishlist(?:\?.*)?$/i, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok([]))
      })
    })

    await page.route(/\/notifications(?:\?.*)?$/i, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok({ notifications: [], pagination: { page: 1, itemsPerPage: 20, totalItems: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false }, unreadCount: 0 }))
      })
    })

    // Mock products API
    await mockProductsAPI(page)

    // Set guest cart in localStorage before navigation
    await page.addInitScript(() => {
      localStorage.setItem(
        'guest_cart',
        JSON.stringify({
          items: [
            {
              id: 99,
              name: 'Guest Product',
              price: 150000,
              discountedPrice: 135000,
              quantity: 2,
              image: '/images/product/product-01.png',
              stock: 10,
              slug: 'guest-product'
            }
          ],
          savedAt: Date.now()
        })
      )
    })

    // Navigate to signin page
    await page.goto('/signin')

    // Wait for guest header to hydrate
    await page.waitForSelector('[data-guest-hydrated="true"]', { timeout: 10000 })

    // Fill login form
    await page.getByLabel('Email').fill(authUser.email)
    await page.getByLabel('Password').fill('Password123')
    await page.getByRole('button', { name: 'Sign In', exact: true }).click()

    // Wait for login to complete
    await expect.poll(() => loginCalls, { timeout: 10000 }).toBeGreaterThan(0)

    // Wait for cart sync to be triggered
    await expect.poll(() => syncCalls, { timeout: 10000 }).toBeGreaterThan(0)

    // Verify sync payload contains guest cart items
    expect(syncPayload?.items).toBeDefined()
    const items = syncPayload?.items as Array<{ productId: number; quantity: number }>
    expect(items.length).toBeGreaterThan(0)
    expect(items[0].productId).toBe(99)
    expect(items[0].quantity).toBe(2)

    // Wait for redirect to home
    await expect(page).toHaveURL(/\/(en|vi)?\/?$/, { timeout: 15000 })

    // Wait for auth header to hydrate
    await page.waitForSelector('[data-auth-hydrated="true"]', { timeout: 10000 })
  })

  test('AC-02 - Cart rong khi guest chua them san pham nao truoc khi login', async ({ page }) => {
    let loginCalls = 0
    let syncCalls = 0
    let cartGetCalls = 0
    let isLoggedIn = false

    await page.route(/\/users\/login(?:\?.*)?$/i, async route => {
      loginCalls += 1
      isLoggedIn = true
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok({ user: authUser, sessionId: 'session-empty-01' }, 'Dang nhap thanh cong'))
      })
    })

    await page.route(/\/users\/me(?:\?.*)?$/i, async route => {
      if (!isLoggedIn) {
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: json({ code: 401, message: 'Unauthorized' })
        })
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: json(ok(authUser))
        })
      }
    })

    // Mock cart sync with empty result
    await page.route(/\/cart\/sync(?:\?.*)?$/i, async route => {
      syncCalls += 1
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok({ items: [], totalPrice: 0, totalItems: 0, adjustedItems: [] }))
      })
    })

    await page.route(/\/cart(?:\?.*)?$/i, async route => {
      if (route.request().method() === 'GET') {
        cartGetCalls += 1
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: json(ok({ items: [], totalPrice: 0, totalItems: 0 }))
        })
      }
    })

    await page.route(/\/categories(?:\?.*)?$/i, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok({ categories: [], pagination: { page: 1, itemsPerPage: 20, totalItems: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false } }))
      })
    })

    await page.route(/\/wishlist(?:\?.*)?$/i, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok([]))
      })
    })

    await page.route(/\/notifications(?:\?.*)?$/i, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok({ notifications: [], pagination: { page: 1, itemsPerPage: 20, totalItems: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false }, unreadCount: 0 }))
      })
    })

    // Mock products API
    await mockProductsAPI(page)

    // No guest cart in localStorage
    await page.goto('/signin')

    await page.waitForSelector('[data-guest-hydrated="true"]', { timeout: 10000 })

    await page.getByLabel('Email').fill(authUser.email)
    await page.getByLabel('Password').fill('Password123')
    await page.getByRole('button', { name: 'Sign In', exact: true }).click()

    await expect.poll(() => loginCalls, { timeout: 10000 }).toBeGreaterThan(0)

    // Sync API should NOT be called when guest cart is empty, but cart GET should be called
    expect(syncCalls).toBe(0)
    await expect.poll(() => cartGetCalls, { timeout: 10000 }).toBeGreaterThan(0)

    await expect(page).toHaveURL(/\/(en|vi)?\/?$/, { timeout: 15000 })
  })
})
