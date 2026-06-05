import { type Page } from '@playwright/test'

export const json = (payload: unknown) => JSON.stringify(payload)

export const ok = (data: unknown, message = 'OK', code = 200) => ({
  code,
  message,
  data
})

export const emptyPagination = {
  page: 1,
  itemsPerPage: 20,
  totalItems: 0,
  totalPages: 0,
  hasNextPage: false,
  hasPrevPage: false
}

export const authUser = {
  id: 101,
  name: 'Automation User',
  email: 'automation.user@example.com',
  emailVerified: true,
  typeAccount: 'LOCAL',
  status: 'active',
  roleId: 2,
  createdAt: '2026-04-13T10:00:00.000Z',
  updatedAt: '2026-04-13T10:00:00.000Z'
}

export async function mockAuthenticatedBootstrap(page: Page) {
  // Categories API
  await page.route(/\/categories(?:\?.*)?$/i, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: json(ok({ categories: [], pagination: emptyPagination }))
    })
  })

  // Me API
  await page.route(/\/users\/me(?:\?.*)?$/i, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: json(ok(authUser, 'Lay thong tin nguoi dung hien tai thanh cong'))
    })
  })

  // Notifications API
  await page.route(/\/notifications(?:\?.*)?$/i, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: json(ok({ notifications: [], pagination: emptyPagination, unreadCount: 0 }))
    })
  })

  // Shipping Addresses API
  await page.route(/\/shipping-addresses(?:\?.*)?$/i, async route => {
    if (route.request().method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok([
          {
            id: 1,
            userId: 101,
            fullName: 'Test User',
            phone: '0987654321',
            addressLine: '123 Nguyễn Huệ',
            fullAddress: '123 Nguyễn Huệ, Phường Bến Nghé, Quận 1, Hồ Chí Minh',
            provinceId: 202,
            districtId: 1442,
            district: 'Quận 1',
            province: 'Hồ Chí Minh',
            wardCode: '20101',
            ward: 'Phường Bến Nghé',
            postalCode: null,
            isDefault: true,
            createdAt: '2026-04-13T10:00:00.000Z'
          }
        ]))
      })
    } else {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok(null))
      })
    }
  })

  // Cart API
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
                name: 'Automation Test Dress',
                price: 150000,
                discountedPrice: 135000,
                image: '/images/product/product-01.png',
                stock: 10,
                slug: 'automation-test-dress'
              }
            }
          ],
          totalPrice: 270000,
          totalItems: 2
        }))
      })
    } else {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: json(ok(null))
      })
    }
  })

  // Wishlist API
  await page.route(/\/wishlist(?:\?.*)?$/i, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: json(ok([]))
    })
  })
}

export async function mockGHNLocationsAndQuote(page: Page) {
  // Provinces
  await page.route(/\/shipping\/locations\/provinces/i, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: json(ok([{ ProvinceID: 202, ProvinceName: 'Hồ Chí Minh' }]))
    })
  })

  // Districts
  await page.route(/\/shipping\/locations\/districts/i, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: json(ok([{ DistrictID: 1442, DistrictName: 'Quận 1' }]))
    })
  })

  // Wards
  await page.route(/\/shipping\/locations\/wards/i, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: json(ok([{ WardCode: '20101', WardName: 'Phường Bến Nghé' }]))
    })
  })

  // Quote / Services
  await page.route(/\/shipping\/services/i, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: json(ok([{ service_id: 53320, service_type_id: 2, name: 'Chuẩn' }]))
    })
  })

  await page.route(/\/shipping\/quote/i, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: json(ok({ total: 30000 }))
    })
  })
}

export async function mockProductsAPI(page: Page) {
  // Products API for home page components
  await page.route(/\/products\/getAll(?:\?.*)?$/i, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: json(ok({ products: [], pagination: emptyPagination }))
    })
  })

  // Mock image requests to prevent 404 errors
  await page.route(/\/images\/.*\.(png|jpg|jpeg|svg|webp)$/i, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'image/png',
      body: Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64')
    })
  })
}

export async function mockGuestBootstrap(page: Page) {
  // Categories API
  await page.route(/\/categories(?:\?.*)?$/i, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: json(ok({ categories: [], pagination: emptyPagination }))
    })
  })

  // Me API (Guest)
  await page.route(/\/users\/me(?:\?.*)?$/i, async route => {
    await route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: json({ code: 401, message: 'Unauthorized' })
    })
  })

  // Notifications API
  await page.route(/\/notifications(?:\?.*)?$/i, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: json(ok({ notifications: [], pagination: emptyPagination, unreadCount: 0 }))
    })
  })

  // Wishlist API
  await page.route(/\/wishlist(?:\?.*)?$/i, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: json(ok([]))
    })
  })
}
