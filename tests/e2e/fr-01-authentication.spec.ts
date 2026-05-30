import { expect, test, type Page } from '@playwright/test'

const authUser = {
  id: 101,
  name: 'Test User',
  email: 'test.user@example.com',
  emailVerified: true,
  typeAccount: 'LOCAL',
  status: 'active',
  roleId: 2,
  createdAt: '2026-04-13T10:00:00.000Z',
  updatedAt: '2026-04-13T10:00:00.000Z'
}

const json = (payload: unknown) => JSON.stringify(payload)

const ok = (data: unknown, message = 'OK', code = 200) => ({
  code,
  message,
  data
})

async function mockCartAndWishlist(page: Page) {
  await page.route(/\/cart\/sync(?:\?.*)?$/i, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: json(ok({ items: [], totalPrice: 0, totalItems: 0, adjustedItems: [] }))
    })
  })

  await page.route(/\/cart(?:\?.*)?$/i, async route => {
    if (route.request().method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok({ items: [], totalPrice: 0, totalItems: 0 }))
      })

      return
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: json(ok(null))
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
      body: json(ok({
        notifications: [],
        pagination: {
          page: 1,
          itemsPerPage: 20,
          totalItems: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPrevPage: false
        },
        unreadCount: 0
      }))
    })
  })
}

test.describe('FR-01 Authentication E2E', () => {
  test('AC-01 - Dang ky thanh cong va chuyen den Signin', async ({ page }) => {
    let registerPayload: Record<string, unknown> | undefined

    await page.route(/\/users\/register(?:\?.*)?$/i, async route => {
      registerPayload = route.request().postDataJSON() as Record<string, unknown>

      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: json(ok({
          ...authUser,
          email: String(registerPayload?.email || authUser.email),
          emailVerified: false
        }, 'Dang ky tai khoan thanh cong', 201))
      })
    })

    await page.goto('/signup')

    await page.getByLabel('Full Name *').fill('Automation User')
    await page.getByLabel('Email Address *').fill('automation.user@example.com')
    await page.locator('#password').fill('Password123')
    await page.locator('#confirmPassword').fill('Password123')
    await page.getByRole('button', { name: 'Sign Up', exact: true }).click()

    await expect(page).toHaveURL(/\/signin$/)
    expect(registerPayload?.email).toBe('automation.user@example.com')
  })

  test('AC-02 - Dang nhap thanh cong va vao trang chu', async ({ page }) => {
    let loginCalls = 0

    let isLoggedIn = false
    await mockCartAndWishlist(page)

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

    await page.route(/\/users\/login(?:\?.*)?$/i, async route => {
      loginCalls += 1
      isLoggedIn = true
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok({ user: authUser, sessionId: 'session-login-01' }, 'Dang nhap thanh cong'))
      })
    })

    await page.goto('/signin')

    await page.getByLabel('Email').fill(authUser.email)
    await page.getByLabel('Password').fill('Password123')
    await page.getByRole('button', { name: 'Sign In', exact: true }).click()

    await expect.poll(() => loginCalls, { timeout: 10000 }).toBeGreaterThan(0)
    await expect(page).toHaveURL(/\/(en|vi)?\/?$/, { timeout: 15000 })
  })

  test('AC-03 - OAuth success callback fetch profile va vao My Account', async ({ page }) => {
    let meCalls = 0
    let syncCalls = 0

    await mockCartAndWishlist(page)

    await page.route(/\/users\/me(?:\?.*)?$/i, async route => {
      meCalls += 1
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok(authUser, 'Lay thong tin nguoi dung hien tai thanh cong'))
      })
    })

    await page.route(/\/cart\/sync(?:\?.*)?$/i, async route => {
      syncCalls += 1
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok({ items: [], totalPrice: 0, totalItems: 0, adjustedItems: [] }))
      })
    })

    await page.addInitScript(() => {
      localStorage.setItem(
        'guest_cart',
        JSON.stringify({
          items: [
            {
              id: 999,
              name: 'Guest Product',
              price: 100,
              discountedPrice: 90,
              quantity: 1,
              image: '/images/product/product-01.png',
              stock: 10
            }
          ],
          savedAt: Date.now()
        })
      )
    })

    await page.goto('/auth/success')

    await expect(page.getByText('Authentication Successful!')).toBeVisible()
    await expect(page).toHaveURL(/\/my-account$/, { timeout: 15000 })

    expect(meCalls).toBeGreaterThan(0)
    expect(syncCalls).toBeGreaterThan(0)
  })

  test('AC-04 - Logout thanh cong tu Header', async ({ page }) => {
    let loginCalls = 0
    let logoutCalls = 0

    let isLoggedIn = false
    await mockCartAndWishlist(page)

    await page.route(/\/users\/login(?:\?.*)?$/i, async route => {
      loginCalls += 1
      isLoggedIn = true
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok({ user: authUser, sessionId: 'session-logout-01' }, 'Dang nhap thanh cong'))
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
          body: json(ok(authUser, 'Lay thong tin nguoi dung hien tai thanh cong'))
        })
      }
    })

    await page.route(/\/users\/logout(?:\?.*)?$/i, async route => {
      logoutCalls += 1
      isLoggedIn = false
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok(null, 'Dang xuat thanh cong'))
      })
    })

    await page.goto('/signin')
    // Chờ trang signin và header guest được hydrate xong
    await page.waitForSelector('[data-guest-hydrated="true"]')

    await page.getByLabel('Email').fill(authUser.email)
    await page.getByLabel('Password').fill('Password123')
    await page.getByRole('button', { name: 'Sign In', exact: true }).click()

    await expect.poll(() => loginCalls, { timeout: 10000 }).toBeGreaterThan(0)
    await expect(page).toHaveURL(/\/(en|vi)?\/?$/, { timeout: 15000 })

    // Chờ trang chủ và header auth được hydrate xong
    await page.waitForSelector('[data-auth-hydrated="true"]')

    // Reset logoutCalls to 0 so we only track the logout triggered by clicking the button
    logoutCalls = 0

    await page.getByTestId('logout-btn').click()
    await expect.poll(() => logoutCalls, { timeout: 10000 }).toBeGreaterThan(0)

    // Chờ header quay về trạng thái guest sau khi logout thành công
    await page.waitForSelector('[data-guest-hydrated="true"]', { timeout: 10000 })
    await expect(page).toHaveURL(/\/(en|vi)?\/?$/, { timeout: 10000 })
  })

  test('AC-05 - Tu dong refresh token khi users/me tra ve 410', async ({ page }) => {
    let meCalls = 0
    let refreshCalls = 0

    await mockCartAndWishlist(page)

    await page.route(/\/users\/me(?:\?.*)?$/i, async route => {
      meCalls += 1

      if (meCalls === 1) {
        await route.fulfill({
          status: 410,
          contentType: 'application/json',
          body: json({ code: 410, message: 'Access token het han', data: null })
        })

        return
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok(authUser, 'Lay thong tin nguoi dung hien tai thanh cong'))
      })
    })

    await page.route(/\/users\/refresh-token(?:\?.*)?$/i, async route => {
      refreshCalls += 1
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok(null, 'Refresh token thanh cong'))
      })
    })

    await page.goto('/my-account')

    await expect(page).toHaveURL(/\/my-account/, { timeout: 10000 })
    await expect.poll(() => refreshCalls, { timeout: 10000 }).toBeGreaterThan(0)
    await expect.poll(() => meCalls, { timeout: 10000 }).toBeGreaterThan(1)
  })

  test('AC-06 - Refresh token that bai thi bat buoc ve Signin', async ({ page }) => {
    await mockCartAndWishlist(page)

    await page.route(/\/users\/me(?:\?.*)?$/i, async route => {
      await route.fulfill({
        status: 410,
        contentType: 'application/json',
        body: json({ code: 410, message: 'Access token het han', data: null })
      })
    })

    await page.route(/\/users\/refresh-token(?:\?.*)?$/i, async route => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: json({ code: 401, message: 'Refresh token khong hop le', data: null })
      })
    })

    await page.route(/\/users\/logout(?:\?.*)?$/i, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok(null, 'Dang xuat thanh cong'))
      })
    })

    await page.goto('/my-account')

    await expect(page).toHaveURL(/\/signin$/, { timeout: 10000 })
  })
})
