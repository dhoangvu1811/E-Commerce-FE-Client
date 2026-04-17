# Client E-Commerce (Storefront)

> Giao diện **khách hàng** (customer-facing) cho nền tảng TMĐT — **Next.js App Router**, **React**, **Redux Toolkit**, **Tailwind CSS**. Giao tiếp **REST** với **Commerce-Api** (`/V1`), cookie **HttpOnly**, **Socket.IO** cho đơn hàng & thông báo. Hỗ trợ **Playwright E2E** theo tài liệu FRS.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.2-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-2.6-764ABC?logo=redux)](https://redux-toolkit.js.org/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-4.8-010101?logo=socket.io)](https://socket.io/)

---

## Vị trí trong hệ sinh thái

```mermaid
flowchart LR
  subgraph store [clientEC]
    UI[Next.js storefront]
  end
  subgraph api [Commerce-Api]
    REST["REST /V1"]
    SIO[Socket.IO]
  end
  UI -->|"Axios + cookies"| REST
  UI -->|"socket.io-client"| SIO
```

- **Một backend:** toàn bộ nghiệp vụ qua `NEXT_PUBLIC_API_URL` (mặc định `http://localhost:8017/V1`).
- **Socket:** URL = `NEXT_PUBLIC_API_URL` **bỏ hậu tố `/V1`** — cùng host với API (xem `SocketProvider`).
- **Tách biệt Admin:** ứng dụng quản trị (repo AdminDashboard) dùng chung Commerce-Api nhưng codebase khác; storefront không chứa RBAC admin.

---

## Mục lục

- [Kiến trúc ứng dụng](#kiến-trúc-ứng-dụng)
- [Công nghệ](#công-nghệ)
- [Cấu trúc thư mục](#cấu-trúc-thư-mục)
- [Redux & luồng dữ liệu](#redux--luồng-dữ-liệu)
- [API & xác thực](#api--xác-thực)
- [Realtime Socket.IO](#realtime-socketio)
- [Tính năng nghiệp vụ (tóm tắt)](#tính-năng-nghiệp-vụ-tóm-tắt)
- [Routes chính](#routes-chính)
- [Biến môi trường](#biến-môi-trường)
- [Cài đặt & chạy](#cài-đặt--chạy)
- [E2E & tài liệu](#e2e--tài-liệu)

---

## Kiến trúc ứng dụng

### Entry & layout

- Toàn bộ UI nằm dưới **`src/app/(site)/`**: một **`layout.tsx`** bọc toàn site (Header, Footer, modal giỏ/quick view, provider).
- **`app/(site)/page.tsx`**: trang chủ.
- Các trang con: **`app/(site)/(pages)/...`** (shop, cart, auth, …) và **`app/(site)/blogs/...`** (blog tĩnh/demo).

### Thứ tự provider (`app/(site)/layout.tsx`)

| Lớp | Thành phần | Vai trò |
|-----|------------|---------|
| 1 | `ReduxProvider` | Store + `injectStore` cho Axios |
| 2 | `CartHydration` | Sau mount: hydrate giỏ từ localStorage / server |
| 3 | `SocketProvider` | Socket.IO khi đã đăng nhập |
| 4 | `CartModalProvider` / `ModalProvider` / `PreviewSliderProvider` | UI phụ (sidebar giỏ, quick view, preview ảnh) |
| — | `Header` → `{children}` → modals | Shell trang |
| — | `Footer`, `ToastProvider`, `Analytics` (Vercel) | Ngoài Redux tree một phần |

**Lưu ý:** không dùng Next.js `middleware.ts` cho auth toàn cục; điều hướng / kiểm tra phiên chủ yếu ở **page/hook** và **Axios interceptor** (401/410).

---

## Công nghệ

| Thành phần | Ghi chú |
|------------|---------|
| Next.js 16 | App Router |
| React 19 | UI |
| TypeScript | Typing |
| Tailwind CSS | Style |
| MUI Icons | Icon |
| Redux Toolkit | 12 slice + listener middleware (cart, wishlist) |
| Axios | `withCredentials`, refresh token |
| Socket.IO client | Đơn + notification |
| React Hook Form + Zod | Form (một số màn) |
| Swiper | Carousel |
| PayPal (`@paypal/react-paypal-js`) | Thanh toán (qua API Commerce-Api) |
| Playwright | E2E |
| Vercel Analytics | `@vercel/analytics` |

**Gói có trong `package.json` nhưng không thấy import trong `src/`:** `next-auth`, `nodemailer` — có thể là dependency dự phòng hoặc dọn dẹp sau; **OAuth thực tế** đi qua URL backend (`/users/auth/google`, Facebook) trong [`apis/endpoints.ts`](src/apis/endpoints.ts).

---

## Cấu trúc thư mục (rút gọn)

```
clientEC/
├── src/
│   ├── app/(site)/           # Layout + routes
│   │   ├── layout.tsx
│   │   ├── page.tsx          # Home
│   │   ├── (pages)/          # shop, cart, checkout, auth, …
│   │   ├── blogs/            # Blog pages
│   │   ├── context/          # QuickView, Cart sidebar, Preview slider
│   │   └── css/
│   ├── components/           # Header, Footer, shop, common, …
│   ├── apis/
│   │   ├── endpoints.ts      # Path REST → Commerce-Api
│   │   └── axiosInstance.ts  # Interceptor, injectStore
│   ├── services/             # product, cart, auth, order, … (+ recommendationTelemetry)
│   ├── redux/
│   │   ├── store.ts
│   │   ├── slices/           # 12 slice
│   │   └── middleware/       # cartListener, wishlistListener
│   ├── hooks/
│   ├── types/
│   └── utils/
├── docs/                     # FRS, API client, …
├── tests/e2e/                # Playwright
└── playwright.config.ts
```

---

## Redux & luồng dữ liệu

### 12 slice

| Slice | Vai trò |
|-------|---------|
| `authReducer` | Đăng nhập, profile, phiên |
| `cartReducer` | Giỏ hàng (guest + server) |
| `wishlistReducer` | Yêu thích + đồng bộ API khi login |
| `productsReducer` / `categoriesReducer` | Catalog |
| `productDetailsReducer` | Chi tiết SP (trang shop-details) |
| `orderReducer` | Đơn của tôi |
| `shippingAddressReducer` | Địa chỉ giao hàng |
| `voucherReducer` | Voucher công khai |
| `notificationReducer` | Thông báo + realtime |
| `reviewReducer` | Đánh giá sản phẩm |
| `quickViewReducer` | Modal xem nhanh |

### Middleware

- **`cartListenerMiddleware`:** persist guest cart (`localStorage`, TTL 7 ngày), sync lên server khi login, gọi API khi user đã xác thực (xem file để biết chi tiết).
- **`wishlistListenerMiddleware`:** tương tự cho wishlist.

---

## API & xác thực

- **Base URL:** `NEXT_PUBLIC_API_URL` — **kết thúc `/V1`**.
- **Định nghĩa path:** [`src/apis/endpoints.ts`](src/apis/endpoints.ts) (sản phẩm, giỏ, đơn, auth, PayPal, GHN shipping, **recommendation-events**, …).
- **Cookie:** JWT access/refresh do **Commerce-Api** set **HttpOnly**; Axios `withCredentials: true`.
- **Refresh:** Interceptor xử lý **410** + `refresh-token` (singleton promise, tránh race), tương tự pattern Admin.
- **Telemetry gợi ý:** [`recommendationTelemetry.service.ts`](src/services/recommendationTelemetry.service.ts) → `POST /recommendation-events` (impression/click trên trang chi tiết SP).

---

## Realtime Socket.IO

- **URL:** `NEXT_PUBLIC_API_URL.replace('/V1', '')`.
- **Kết nối:** khi user đã đăng nhập (sau refresh token nếu cần).
- **Sự kiện:** đơn hàng (trạng thái, thanh toán, hủy, …), thông báo mới — cập nhật Redux + toast (`SocketProvider`, `types/socket.type.ts`).

---

## Tính năng nghiệp vụ (tóm tắt)

| Nhóm | Nội dung |
|------|----------|
| Catalog | Shop có/không sidebar, lọc, chi tiết SP, sản phẩm tương tự + telemetry |
| Giỏ & checkout | Guest ↔ server cart, địa chỉ, voucher, GHN, PayPal |
| Tài khoản | Đăng ký/đăng nhập, OAuth redirect backend, verify email, forgot/reset password, profile, session |
| Đơn | Danh sách, chi tiết, hủy (theo luật API) |
| Khác | Wishlist, review, voucher công khai, contact, blog pages |

---

## Routes chính

| Đường dẫn | Ghi chú |
|-----------|---------|
| `/` | Trang chủ |
| `/shop-with-sidebar`, `/shop-without-sidebar` | Danh mục sản phẩm |
| `/shop-details` | Chi tiết (query `id`) |
| `/cart`, `/checkout` | Giỏ, thanh toán |
| `/wishlist` | Yêu thích |
| `/signin`, `/signup`, `/forgot-password`, `/reset-password`, `/verify-account`, … | Auth & xác minh |
| `/my-account` | Tài khoản |
| `/vouchers` | Voucher |
| `/contact` | Liên hệ |
| `/blogs/*` | Blog |
| `/auth/success`, `/auth/failure` | Callback OAuth (UI) |

*(Đủ route chi tiết: xem cây file trong `src/app/(site)`.)*

---

## Biến môi trường

Tạo `.env.local` từ [`.env.example`](.env.example):

| Biến | Ý nghĩa |
|------|---------|
| `NEXT_PUBLIC_API_URL` | Commerce-Api, ví dụ `http://localhost:8017/V1` |
| `NEXT_PUBLIC_GHN_*` | Cấu hình GHN (shipping UI) |
| `NEXT_PUBLIC_PAYPAL_CLIENT_ID` / `NEXT_PUBLIC_PAYPAL_CURRENCY` | PayPal button |

Chỉ đặt giá trị **public** trong `NEXT_PUBLIC_*`.

---

## Cài đặt & chạy

**Yêu cầu:** Node phù hợp với Next 16, **pnpm**, **Commerce-Api** chạy cùng lúc khi test tích hợp.

```bash
pnpm install
cp .env.example .env.local   # chỉnh NEXT_PUBLIC_API_URL
pnpm dev
```

```bash
pnpm build && pnpm start
pnpm lint
```

---

## E2E & tài liệu

| Mục | Vị trí |
|-----|--------|
| Playwright | `pnpm e2e` — cấu hình [`playwright.config.ts`](playwright.config.ts), spec trong `tests/e2e/` (FR-01 auth, FR-02 verify/recovery, FR-03 session) |
| FRS & API | [`docs/`](docs/) — `FR-*.md`, `CLIENT_API_DOCUMENTATION.md`, `CLIENT_AUTH_API_DOCUMENTATION.md` |

---

## Tác giả / License

Private project — điều chỉnh theo team.

---

<p align="center">Storefront khách hàng — một backend Commerce-Api, cookie-based auth, realtime Socket.IO.</p>
