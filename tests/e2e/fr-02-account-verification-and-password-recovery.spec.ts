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

async function mockGuestBootstrap(page: Page) {
  await page.route(/\/categories(?:\?.*)?$/i, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: json({
        code: 200,
        message: 'Lay danh sach danh muc thanh cong',
        data: {
          categories: [],
          pagination: emptyPagination
        }
      })
    })
  })

  // Header luon thu fetch profile, tra 404 de giu trang thai guest
  await page.route(/\/users\/me(?:\?.*)?$/i, async route => {
    await route.fulfill({
      status: 404,
      contentType: 'application/json',
      body: json({ code: 404, message: 'Khong tim thay nguoi dung', data: null })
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
}

test.describe('FR-02 Account Verification and Password Recovery E2E', () => {
  test('AC-01 - Resend verification email thanh cong', async ({ page }) => {
    let sendCalls = 0

    await mockGuestBootstrap(page)

    await page.route(/\/users\/send-verification-email(?:\?.*)?$/i, async route => {
      sendCalls += 1
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok({ email: 'verify.user@example.com', expiresIn: '24h' }, 'Email xac thuc da duoc gui'))
      })
    })

    await page.goto('/resend-verification')

    await page.getByLabel('Email Address *').fill('verify.user@example.com')
    await page.getByRole('button', { name: 'Resend Email', exact: true }).click()

    await expect.poll(() => sendCalls, { timeout: 10000 }).toBeGreaterThan(0)
    await expect(page.getByRole('heading', { name: 'Email Sent', exact: true })).toBeVisible()
  })

  test('AC-02 - Verify account thanh cong va redirect ve Signin', async ({ page }) => {
    let verifyCalls = 0

    await mockGuestBootstrap(page)

    await page.route(/\/users\/verify-account(?:\?.*)?$/i, async route => {
      verifyCalls += 1
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok({
          id: 101,
          name: 'Verify User',
          email: 'verify.user@example.com',
          emailVerified: true,
          status: 'active',
          roleId: 2,
          createdAt: '2026-04-13T10:00:00.000Z',
          updatedAt: '2026-04-13T10:00:00.000Z'
        }, 'Xac minh tai khoan thanh cong'))
      })
    })

    await page.goto('/verify-account?email=verify.user%40example.com&token=valid-token')

    await expect(page.getByRole('heading', { name: 'Verification Successful', exact: true })).toBeVisible()
    await expect.poll(() => verifyCalls, { timeout: 10000 }).toBeGreaterThan(0)
    await expect(page).toHaveURL(/\/signin$/, { timeout: 12000 })
  })

  test('AC-03 - Verify account that bai voi token khong hop le', async ({ page }) => {
    await mockGuestBootstrap(page)

    await page.route(/\/users\/verify-account(?:\?.*)?$/i, async route => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: json({
          code: 401,
          message: 'Token xac thuc khong hop le hoac da het han',
          data: null
        })
      })
    })

    await page.goto('/verify-account?email=verify.user%40example.com&token=invalid-token')

    await expect(page.getByRole('heading', { name: 'Verification Failed' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Resend Verification Email' })).toBeVisible()
  })

  test('AC-04 - Forgot password thanh cong', async ({ page }) => {
    let forgotCalls = 0

    await mockGuestBootstrap(page)

    await page.route(/\/users\/forgot-password(?:\?.*)?$/i, async route => {
      forgotCalls += 1
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok({ expiresIn: '15m' }, 'Gui yeu cau quen mat khau thanh cong'))
      })
    })

    await page.goto('/forgot-password')

    await page.getByLabel('Email Address *').fill('recover.user@example.com')
    await page.getByRole('button', { name: 'Send Link', exact: true }).click()

    await expect.poll(() => forgotCalls, { timeout: 10000 }).toBeGreaterThan(0)
    await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()
  })

  test('AC-05 - Reset password thanh cong va quay ve Signin', async ({ page }) => {
    let resetCalls = 0

    await mockGuestBootstrap(page)

    await page.route(/\/users\/reset-password(?:\?.*)?$/i, async route => {
      resetCalls += 1
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok(null, 'Dat lai mat khau thanh cong'))
      })
    })

    await page.goto('/reset-password?email=recover.user%40example.com&token=valid-reset-token')

    await page.locator('#newPassword').fill('Password123')
    await page.locator('#confirmPassword').fill('Password123')
    await page.getByRole('button', { name: 'Update Password' }).click()

    await expect.poll(() => resetCalls, { timeout: 10000 }).toBeGreaterThan(0)
    await expect(page).toHaveURL(/\/signin$/, { timeout: 10000 })
  })

  test('AC-06 - Reset password link khong hop le', async ({ page }) => {
    await mockGuestBootstrap(page)

    await page.goto('/reset-password')

    await expect(
      page.getByText('Invalid or expired password reset link.', { exact: true })
    ).toBeVisible()

    await page.getByRole('link', { name: 'Request a new link', exact: true }).click()
    await expect(page).toHaveURL(/\/forgot-password$/)
  })
})
