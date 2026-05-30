import { expect, test, type Page } from '@playwright/test'

const json = (payload: unknown) => JSON.stringify(payload)

const ok = (data: unknown, message = 'OK', code = 200) => ({
  code,
  message,
  data
})

const emptyPagination = {
  page: 1,
  itemsPerPage: 20,
  totalItems: 0,
  totalPages: 0,
  hasNextPage: false,
  hasPrevPage: false
}

const authUser = {
  id: 201,
  name: 'Session User',
  email: 'session.user@example.com',
  emailVerified: true,
  typeAccount: 'LOCAL',
  status: 'active',
  roleId: 2,
  createdAt: '2026-04-13T10:00:00.000Z',
  updatedAt: '2026-04-13T10:00:00.000Z'
}

const baseSessions = [
  {
    sessionId: 'sess-current-001',
    deviceInfo: 'Chrome on Windows 11',
    ipAddress: '203.0.113.10',
    createdAt: '2026-04-13T10:00:00.000Z',
    expiresAt: '2026-04-20T10:00:00.000Z',
    isActive: true,
    isCurrent: true
  },
  {
    sessionId: 'sess-other-002',
    deviceInfo: 'Safari on iPhone iOS 17',
    ipAddress: '198.51.100.77',
    createdAt: '2026-04-12T08:15:00.000Z',
    expiresAt: '2026-04-19T08:15:00.000Z',
    isActive: true,
    isCurrent: false
  }
]

async function mockAuthenticatedBootstrap(page: Page) {
  await page.route(/\/categories(?:\?.*)?$/i, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: json(ok({ categories: [], pagination: emptyPagination }))
    })
  })

  await page.route(/\/users\/me(?:\?.*)?$/i, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: json(ok(authUser, 'Lay thong tin nguoi dung hien tai thanh cong'))
    })
  })

  await page.route(/\/users\/logout(?:\?.*)?$/i, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: json(ok(null, 'Dang xuat thanh cong'))
    })
  })

  await page.route(/\/orders\/my-orders(?:\?.*)?$/i, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: json(ok({ orders: [], pagination: { ...emptyPagination, itemsPerPage: 10 } }))
    })
  })

  await page.route(/\/shipping-addresses(?:\?.*)?$/i, async route => {
    if (route.request().method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok([]))
      })

      return
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: json(ok(null))
    })
  })

  await page.route(/\/notifications(?:\?.*)?$/i, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: json(ok({
        notifications: [],
        pagination: emptyPagination,
        unreadCount: 0
      }))
    })
  })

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
}

test.describe('FR-03 Session Management E2E', () => {
  test('AC-01 - Tai danh sach phien thanh cong', async ({ page }) => {
    let mySessionsCalls = 0

    await mockAuthenticatedBootstrap(page)

    await page.route(/\/users\/my-sessions(?:\?.*)?$/i, async route => {
      mySessionsCalls += 1
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok({ sessions: baseSessions, total: baseSessions.length }))
      })
    })

    await page.goto('/my-account?tab=sessions')

    await expect(page.getByRole('heading', { name: 'Active Sessions' })).toBeVisible()
    await expect.poll(() => mySessionsCalls, { timeout: 10000 }).toBeGreaterThan(0)

    await expect(page.getByText('IP: 203.0.113.10')).toBeVisible()
    await expect(page.getByText('IP: 198.51.100.77')).toBeVisible()
    await expect(page.getByText('Signed in:')).toHaveCount(2)
    await expect(page.getByText('Expires:')).toHaveCount(2)
  })

  test('AC-02 - Phan biet thiet bi hien tai', async ({ page }) => {
    await mockAuthenticatedBootstrap(page)

    await page.route(/\/users\/my-sessions(?:\?.*)?$/i, async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok({ sessions: baseSessions, total: baseSessions.length }))
      })
    })

    await page.goto('/my-account?tab=sessions')

    const currentCard = page
      .locator('div.border.border-gray-3.rounded-lg')
      .filter({ hasText: 'IP: 203.0.113.10' })
      .first()

    const otherCard = page
      .locator('div.border.border-gray-3.rounded-lg')
      .filter({ hasText: 'IP: 198.51.100.77' })
      .first()

    await expect(currentCard.getByText('Current Device')).toBeVisible()
    await expect(currentCard.getByRole('button', { name: 'Logout' })).toHaveCount(0)
    await expect(otherCard.getByRole('button', { name: 'Logout' })).toBeVisible()
  })

  test('AC-03 - Thu hoi session thiet bi khac thanh cong va refresh danh sach', async ({ page }) => {
    let mySessionsCalls = 0
    let revokeCalls = 0
    let revokedSessionId: string | undefined

    await mockAuthenticatedBootstrap(page)

    await page.route(/\/users\/my-sessions(?:\?.*)?$/i, async route => {
      mySessionsCalls += 1

      const sessionsAfterRevoke = baseSessions.filter(item => item.sessionId !== 'sess-other-002')
      const data = mySessionsCalls === 1
        ? { sessions: baseSessions, total: baseSessions.length }
        : { sessions: sessionsAfterRevoke, total: sessionsAfterRevoke.length }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok(data))
      })
    })

    await page.route(/\/users\/revoke-my-session(?:\?.*)?$/i, async route => {
      revokeCalls += 1
      const payload = route.request().postDataJSON() as { sessionId?: string }
      revokedSessionId = payload.sessionId

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok(null, 'Thu hoi phien thanh cong'))
      })
    })

    await page.goto('/my-account?tab=sessions')

    const otherCard = page
      .locator('div.border.border-gray-3.rounded-lg')
      .filter({ hasText: 'IP: 198.51.100.77' })
      .first()

    await otherCard.getByRole('button', { name: 'Logout' }).click()
    await expect(page.getByRole('heading', { name: 'Revoke Session' })).toBeVisible()
    await page.getByRole('button', { name: 'Logout' }).last().click()

    await expect.poll(() => revokeCalls, { timeout: 10000 }).toBeGreaterThan(0)
    await expect.poll(() => mySessionsCalls, { timeout: 10000 }).toBeGreaterThan(1)
    expect(revokedSessionId).toBe('sess-other-002')

    await expect(page.getByRole('heading', { name: 'Revoke Session' })).toHaveCount(0)
    await expect(page.getByText('IP: 198.51.100.77')).toHaveCount(0)
    await expect(page.getByText('IP: 203.0.113.10')).toBeVisible()
  })

  test('AC-04 - Lam moi danh sach thu cong', async ({ page }) => {
    let mySessionsCalls = 0

    await mockAuthenticatedBootstrap(page)

    await page.route(/\/users\/my-sessions(?:\?.*)?$/i, async route => {
      mySessionsCalls += 1

      const firstSet = {
        sessions: baseSessions,
        total: baseSessions.length
      }

      const refreshedSet = {
        sessions: [
          baseSessions[0],
          {
            sessionId: 'sess-other-003',
            deviceInfo: 'Edge on Windows 10',
            ipAddress: '192.0.2.45',
            createdAt: '2026-04-13T11:00:00.000Z',
            expiresAt: '2026-04-20T11:00:00.000Z',
            isActive: true,
            isCurrent: false
          }
        ],
        total: 2
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok(mySessionsCalls === 1 ? firstSet : refreshedSet))
      })
    })

    await page.goto('/my-account?tab=sessions')

    await expect(page.getByText('IP: 198.51.100.77')).toBeVisible()
    const sessionsPanel = page
      .locator('div.bg-white.shadow-1.rounded-xl')
      .filter({ has: page.getByRole('heading', { name: 'Active Sessions' }) })
      .first()

    await sessionsPanel.getByRole('button', { name: 'Refresh', exact: true }).click()

    await expect.poll(() => mySessionsCalls, { timeout: 10000 }).toBeGreaterThan(1)
    await expect(page.getByText('IP: 192.0.2.45')).toBeVisible()
    await expect(page.getByText('IP: 198.51.100.77')).toHaveCount(0)
  })

  test('AC-05 - Xu ly loi revoke session va giu nguyen danh sach', async ({ page }) => {
    let mySessionsCalls = 0

    await mockAuthenticatedBootstrap(page)

    await page.route(/\/users\/my-sessions(?:\?.*)?$/i, async route => {
      mySessionsCalls += 1
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok({ sessions: baseSessions, total: baseSessions.length }))
      })
    })

    await page.route(/\/users\/revoke-my-session(?:\?.*)?$/i, async route => {
      await route.fulfill({
        status: 404,
        contentType: 'application/json',
        body: json({
          code: 404,
          message: 'Khong tim thay session',
          data: null
        })
      })
    })

    await page.goto('/my-account?tab=sessions')

    const otherCard = page
      .locator('div.border.border-gray-3.rounded-lg')
      .filter({ hasText: 'IP: 198.51.100.77' })
      .first()

    await otherCard.getByRole('button', { name: 'Logout' }).click()
    await expect(page.getByRole('heading', { name: 'Revoke Session' })).toBeVisible()
    await page.getByRole('button', { name: 'Logout' }).last().click()

    await expect(page.getByText('Khong tim thay session')).toBeVisible()
    await expect(page.getByText('IP: 198.51.100.77')).toBeVisible()
    expect(mySessionsCalls).toBe(1)
  })

  test('AC-06 - Truy cap trai phep thi chuyen ve Signin', async ({ page }) => {
    let mySessionsCalls = 0

    await mockAuthenticatedBootstrap(page)

    await page.route(/\/users\/my-sessions(?:\?.*)?$/i, async route => {
      mySessionsCalls += 1
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: json({
          code: 401,
          message: 'Unauthorized',
          data: null
        })
      })
    })

    await page.goto('/my-account?tab=sessions')

    await expect.poll(() => mySessionsCalls, { timeout: 10000 }).toBeGreaterThan(0)
    await expect(page).toHaveURL(/\/signin$/, { timeout: 10000 })
  })
})