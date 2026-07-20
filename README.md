<p align="center">
  <img src="./public/images/logo/logo.svg" alt="NextCommerce Logo" width="220" />
</p>

# NextCommerce — Storefront

> Customer-facing e-commerce storefront built with Next.js 16 (React 19) and Redux Toolkit, featuring an AI-powered product consultation widget and dynamic recommendation engine telemetry.

[![Next.js](https://img.shields.io/badge/Next.js-16.0-black?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2-61DAFB?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.2-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.3-38bdf8?logo=tailwindcss)](https://tailwindcss.com/)
[![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-2.6-764ABC?logo=redux)](https://redux-toolkit.js.org/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-4.8-010101?logo=socket.io)](https://socket.io/)
[![Playwright](https://img.shields.io/badge/Playwright-1.59-2EAD33?logo=playwright)](https://playwright.dev/)

---

## 📋 Table of Contents
- [Demo Video](#-demo-video)
- [Overview](#-overview)
- [Ecosystem Placement](#-ecosystem-placement)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Prerequisites](#-prerequisites)
- [Installation](#-installation)
- [Environment Variables](#-environment-variables)
- [Running the App](#-running-the-app)
- [Key Features](#-key-features)
- [Pages & Routes](#-pages--routes)
- [Available Scripts](#-available-scripts)
- [E2E Testing](#-e2e-testing)
- [Architecture & Data Flow](#-architecture--data-flow)
- [Related Projects](#-related-projects)

---

## 🎬 Demo Video

Watch the complete NextCommerce system demo on YouTube: [NextCommerce System Demo](https://youtu.be/4SFpf7OAiuE).

---

## 🎯 Overview
**NextCommerce Storefront** is the customer-facing application within the NextCommerce e-commerce ecosystem. It connects seamlessly with the backend REST API (`Commerce-Api`) to offer a premium, modern, and highly interactive shopping experience. 

Designed with performance and user experience in mind, this project leverage Next.js App Router for server-side optimization, Redux Toolkit for state synchronization, and Socket.IO for real-time order lifecycle notification toasts. It features a advanced RAG-based AI chatbot capable of handling both text queries and image uploads for multimodal search.

---

## 🌐 Ecosystem Placement

Below is the architectural mapping of the storefront client within the NextCommerce multi-service ecosystem:

```mermaid
flowchart TD
  subgraph ClientApps [Client Applications]
    clientEC["Storefront (clientEC)<br/>Next.js 16 / Redux / Socket.IO"]
    Admin["Admin Dashboard (AdminDashboard)<br/>Next.js 14 / MUI / Socket.IO"]
  end

  subgraph CoreBackend [Core Backend & Database]
    API["Commerce Backend (Commerce-Api)<br/>Express / Node.js REST API"]
    DB[("PostgreSQL DB<br/>Prisma ORM")]
    API <--> DB
  end

  subgraph AISubsystem [AI & Recommendation Subsystems]
    n8n["n8n AI Agent<br/>RAG Chatbot Orchestrator"]
    Embeddings["Embeddings Engine (ecommerce-Embeddings)<br/>Python / SentenceTransformers"]
    Recommender["Recommendation Service (ecommerce-recomendation)<br/>Python / Hybrid Recommendations"]
  end

  %% ClientEC Interactions
  clientEC -- "HTTP /V1 REST Requests" --> API
  clientEC -- "WebSockets (real-time order toasts)" --> API
  
  %% AdminDashboard Interactions
  Admin -- "HTTP /V1 REST Requests" --> API
  Admin -- "WebSockets (real-time order alerts)" --> API
  
  %% Backend to AI Connections
  API -- "Proxy chatbot queries & context" --> n8n
  API -- "Vector search & image processing" --> Embeddings
  API -- "Track recommendation-events" --> Recommender
  
  %% Styling nodes
  style clientEC fill:#e0f2fe,stroke:#0284c7,stroke-width:2px
  style Admin fill:#faf5ff,stroke:#7e22ce,stroke-width:2px
  style API fill:#ecfdf5,stroke:#059669,stroke-width:2px
  style DB fill:#f3f4f6,stroke:#4b5563,stroke-width:2px
  style n8n fill:#fff7ed,stroke:#ea580c,stroke-width:2px
  style Embeddings fill:#fff1f2,stroke:#e11d48,stroke-width:2px
  style Recommender fill:#fff1f2,stroke:#e11d48,stroke-width:2px
```

### Architectural Role
- **Decoupled Frontend**: `clientEC` runs as an isolated customer-facing web client. It authenticates sessions state-lessly using HttpOnly cookies via backend `Commerce-Api` orchestration.
- **Unified Orchestration Gateway**: The storefront does not communicate directly with backend databases or AI microservices. Instead, all features (multimodal image queries, click telemetry, payment capture) are proxied and orchestrated through `Commerce-Api` to downstreams (n8n agents, vector search, recommendation engines).
- **Zero RBAC Overlap**: The client is completely segregated from the `AdminDashboard` back-office system, keeping storefront bundle sizes lightweight and free from admin routing logic.

---

## 🛠️ Tech Stack

| Category | Technology | Version | Description |
|----------|------------|---------|-------------|
| **Framework** | Next.js (App Router) | `^16.0.4` | Core web framework with React 19 support |
| **Language** | TypeScript | `5.2.2` | Strong static typing and autocomplete |
| **Styling** | Tailwind CSS | `3.3.3` | Utility-first responsive design framework |
| **State Management** | Redux Toolkit | `^2.6.1` | Centralized store with 12 slices and sync listeners |
| **Authentication** | HttpOnly Cookie-based | *Custom* | Managed via Axios instance intercepts, syncing to `authSlice` |
| **UI Components** | MUI (Material UI) | `^7.3.7` | Pre-styled, accessible interface components |
| **Slider/Carousel** | Swiper | `^10.2.0` | High-performance banners and product sliders |
| **AI Chat Widget** | @assistant-ui/react | `^0.12.25` | Interface framework for chatbot conversation |
| **Markdown Rendering**| react-markdown + remark-gfm | `^10.1.0` | Renders rich formatted chatbot answers (tables, links) |
| **Internationalization**| next-intl | `^4.11.0` | Locale-based routing and translations (VI/EN) |
| **Form Handling** | React Hook Form + Zod | `^7.71.1` | Lightweight, performant validation & state |
| **HTTP Client** | Axios | `^1.13.2` | REST client with automatic token refreshing and retry |
| **Realtime** | Socket.IO Client | `^4.8.3` | Bi-directional communication for updates |
| **Payment Gateway** | PayPal SDK | `^9.1.0` | Sandbox/Production smart button integration |
| **Analytics** | Vercel Analytics | `^2.0.1` | User insights and performance tracking |

---

## 📁 Project Structure

```
clientEC/
├── public/                 # Static assets (images, fonts, brand logo)
│   ├── images/
│   │   ├── logo/
│   │   │   └── logo.svg    # Brand logo SVG
│   │   └── ...
├── docs/                   # Development documentation, API references, FRS
│   ├── FRS/                # Functional Requirements Specifications
│   └── CLIENT_API_DOCUMENTATION.md
├── tests/e2e/              # Playwright E2E automation test suite
│   ├── fr-01-authentication.spec.ts
│   ├── fr-02-account-verification-and-password-recovery.spec.ts
│   └── fr-03-session-management.spec.ts
├── src/
│   ├── apis/               # API clients and routing configuration
│   │   ├── axiosInstance.ts  # Axios wrapper: handles 401 logout, 410 refresh token
│   │   └── endpoints.ts      # REST API endpoints declarations
│   ├── app/                # Next.js App Router root
│   │   ├── [locale]/       # i18n route segment
│   │   │   ├── (site)/     # Main application layout group
│   │   │   │   ├── (pages)/# Business views: shop, checkout, cart, auth, vouchers
│   │   │   │   ├── blogs/  # Static blog lists & content detail
│   │   │   │   ├── layout.tsx
│   │   │   │   └── page.tsx# Home storefront page entry
│   │   │   └── layout.tsx  # NextIntlClientProvider setup
│   │   ├── context/        # React UI state context (Sidebar cart, Quick view, Image slider)
│   │   └── css/            # Style sheets including style.css
│   ├── components/         # Reusable presentation and functional components
│   │   ├── Auth/           # Signup, Signin, Password recovery blocks
│   │   ├── Cart/           # Shopping cart manager & tables
│   │   ├── Checkout/       # Multi-step checkout, PayPal integration, Voucher input
│   │   ├── Common/         # ProductCard, ProductChatWidget (AI), Breadcrumb, Modals
│   │   ├── Footer/         # Page Footer
│   │   ├── Header/         # Page Header with active session, language switcher, cart indicator
│   │   ├── Home/           # Hero Banner, Category List, Promo section
│   │   ├── MyAccount/      # Profile editor, addresses list, orders history, active sessions manager
│   │   ├── Shop/           # Product catalogue grid with sidebar filtering
│   │   ├── ShopDetails/    # Product details page, reviews list, and recommendations list
│   │   └── providers/      # Global wrapper components: Redux, Socket, Toast
│   ├── hooks/              # Custom hooks (e.g. useSocket, useAuth)
│   ├── intl/               # Internationalization configurations
│   │   ├── messages/       # Translations dictionary files
│   │   │   ├── en.json
│   │   │   └── vi.json
│   │   ├── navigation.ts   # Locales-aware navigation wrappers (Link, redirect, useRouter)
│   │   ├── request.ts      # Load translation dictionary dynamic middleware
│   │   └── routing.ts      # Languages routing rule (locales: ['vi', 'en'], prefix: 'as-needed')
│   ├── redux/              # Centralized global state management
│   │   ├── store.ts        # Configure store with 12 reducers + middlewares
│   │   ├── slices/         # Redux state slices (auth, cart, wishlist, products, categories, orders)
│   │   └── middleware/     # cartListenerMiddleware & wishlistListenerMiddleware
│   ├── services/           # Business layer connecting API to components (aiChat, shipping, payment)
│   ├── types/              # Type mappings and domain entities definitions
│   └── utils/              # Help utils (price formatting, date-fns formats)
├── next.config.js          # Next.js configurations (Cloudinary & Google remote patterns, next-intl)
├── tailwind.config.ts      # Color palettes configuration (body, dark, gray, blue, red, green)
├── postcss.config.js
├── tsconfig.json
├── playwright.config.ts    # Automated browser testing settings
└── package.json
```

---

## ✅ Prerequisites

- **Node.js**: Version `>= 20.x` (Recommended)
- **Package Manager**: `pnpm >= 10.x` (Recommended)
- **Running Backend**: `Commerce-Api` (running on port `8017` or configured otherwise)

---

## 🚀 Installation

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd clientEC
   ```

2. **Install dependencies:**
   ```bash
   pnpm install
   ```

3. **Configure environment variables:**
   ```bash
   cp .env.example .env.local
   ```
   *Modify the backend URL endpoints and public keys inside `.env.local` to match your local setup.*

---

## 🔐 Environment Variables

Setup your `.env.local` with the following variables:

| Variable | Required | Description | Default / Example |
|----------|----------|-------------|-------------------|
| `NEXT_PUBLIC_API_URL` | ✅ | Backend Commerce-Api endpoints base URL | `http://localhost:8017/V1` |
| `NEXT_PUBLIC_GHN_FIXED_SERVICE_ID` | ✅ | Giao Hàng Nhanh shipping service type ID | `53320` |
| `NEXT_PUBLIC_GHN_FIXED_SERVICE_TYPE_ID`| ✅ | Giao Hàng Nhanh shipping method identifier | `2` |
| `NEXT_PUBLIC_PAYPAL_CLIENT_ID` | ❌ | PayPal Developer Sandbox/Production Client ID | `your_paypal_client_id` |
| `NEXT_PUBLIC_PAYPAL_CURRENCY` | ❌ | Currency code for PayPal operations | `USD` |

> [!NOTE]
> All environment variables prefixed with `NEXT_PUBLIC_` are bundled into the browser context. Keep your backend private keys safe in the API server. 

---

## ▶️ Running the App

```bash
# Start development server (with hot reload at http://localhost:3000)
pnpm dev

# Build the application for production
pnpm build

# Start production server
pnpm start

# Run ESLint validation
pnpm lint

# Auto-fix ESLint issues
pnpm lint:fix

# Format files using Prettier
pnpm format
```

---

## ✨ Key Features

### 🛒 Customer Storefront
- **Product Catalog & Filters**: Interactive product grids with category classification, dynamic price range sliders, sorting rules, and text searching with debounce logic.
- **RAG-Powered AI Chatbot**: Integrated `ProductChatWidget` using `@assistant-ui/react`. Features text chat & Multimodal input (image upload via select/drag-and-drop to find similar items). Built-in abort requests controller, copy to clipboard, and autoscrolling.
- **Personalized Recommendations**: Product details page fetches similar catalog products, tracking impressions and click interactions using telemetry metrics (`recommendationTelemetry.service.ts` triggers events to `/recommendation-events`).
- **State-Synchronized Shopping Cart**: Supports non-authenticated guest cart stored in `localStorage` (TTL 7 days). Automatically merges items with the server database database upon sign-in using Redux listener middlewares.
- **Checkout & Real-time Shipping**: Integrated with Giao Hàng Nhanh API (fetching provinces, districts, and wards metadata) to calculate real-time delivery quotes. Public discount voucher validations.
- **Dual Payment Integrations**: Supports Cash on Delivery (COD) and PayPal transactions (using `@paypal/react-paypal-js` to create and capture sessions).
- **Real-time Updates**: Established web-socket link (`socket.io-client`) to broadcast changes on Order statuses (e.g. `PENDING` -> `CONFIRMED` -> `SHIPPING` -> `DELIVERED`). Displays real-time toast notifications and updates Redux notifications center.
- **i18n Localization**: Fully translated in Tiếng Việt (default) and English using next-intl. Set to `localePrefix: 'as-needed'` (omits language sub-paths for the default locale).

---

## 📄 Pages & Routes

All routes are nested inside the next-intl localizer directory `src/app/[locale]/(site)`.

| Route Path | Description | Access Protection |
|------------|-------------|-------------------|
| `/` | E-commerce Homepage (Banners, Promos, Featured Products) | ❌ Public |
| `/shop-with-sidebar` | Standard product listings page with filters | ❌ Public |
| `/shop-without-sidebar` | Full-width product listings grid without filters | ❌ Public |
| `/shop-details?id=[id]` | Detailed product information, reviews, and similar items | ❌ Public |
| `/cart` | Visual shopping cart summary (quantity increment/decrement) | ❌ Public |
| `/checkout` | Shipping addresses selector, voucher inputs, and payment buttons | ✅ Authenticated |
| `/wishlist` | Bookmarked catalog items page | ❌ Public |
| `/signin` / `/signup` | Authentication gateways (Log in, sign up credentials) | ❌ Public |
| `/forgot-password` / `/reset-password` | Password recovery form flows | ❌ Public |
| `/verify-account` | Token email account activation route | ❌ Public |
| `/my-account` | Profiles details, addresses CRUD, orders tracking, active sessions | ✅ Authenticated |
| `/vouchers` | View and copy available storefront vouchers | ❌ Public |
| `/contact` | Store information contact and feedback form | ❌ Public |
| `/blogs` | Brand publications and article listings | ❌ Public |

---

## 📦 Available Scripts

These scripts are configured in the `package.json`:

| Command | Action |
|---------|--------|
| `pnpm dev` | Starts Next.js development server at `http://localhost:3000` |
| `pnpm build` | Compiles codebase into an optimized production-ready bundle |
| `pnpm start` | Launches server to serve production files |
| `pnpm lint` | Triggers ESLint analysis to identify static errors |
| `pnpm lint:fix` | Automatically repairs formatting/ESLint mistakes |
| `pnpm format` | Rewrites files utilizing Prettier configs |
| `pnpm e2e` | Starts headless Playwright end-to-end tests |
| `pnpm e2e:fr01` | Runs E2E scenario FR-01: Authentication (register, login, logout) |
| `pnpm e2e:fr02` | Runs E2E scenario FR-02: Account verification & password recovery |
| `pnpm e2e:fr03` | Runs E2E scenario FR-03: User sessions tracking & remote revocation |
| `pnpm e2e:headed` | Starts E2E Playwright tests inside an interactive browser GUI |

---

## 🧪 E2E Testing (Playwright)

End-to-End browser verification is automated using Playwright. 

1. **Verify your local configuration**:
   Ensure `Commerce-Api` is running and the database matches initial seeding states.
   
2. **Execute all E2E specifications**:
   ```bash
   pnpm e2e
   ```
   
3. **Debug tests with visual UI**:
   ```bash
   pnpm e2e:headed
   ```

---

## 📐 Architecture & Data Flow

### 🔐 Authentication & Session Interception
Storefront implements an automatic session refresher. All Json Web Tokens (JWT) are kept in **HttpOnly Cookies** managed by the browser. 

The `axiosInstance` automatically intercepts network communications:

```mermaid
sequenceDiagram
    autonumber
    actor User as Client UI
    participant Axios as Axios Instance
    participant API as Commerce-Api
    
    User->>Axios: Call API request (withCredentials)
    Axios->>API: HTTP Request (cookies sent automatically)
    
    alt Success (Token valid)
        API-->>Axios: HTTP 200 OK (Data)
        Axios-->>User: Update state / UI
        
    else Access Token Expired (HTTP 410 GONE)
        API-->>Axios: HTTP 410 GONE
        Note over Axios: Lock retry cue & request new token
        Axios->>API: POST /users/refresh-token
        
        alt Refresh Success
            API-->>Axios: HTTP 200 OK (New HttpOnly Cookies set)
            Note over Axios: Unlock cue & retry original request
            Axios->>API: Retry original request
            API-->>Axios: HTTP 200 OK (Data)
            Axios-->>User: Update state / UI
        else Refresh Failed (Refresh Token expired)
            API-->>Axios: HTTP 401 Unauthorized
            Note over Axios: Clean client credentials
            Axios->>Axios: dispatch clearAuth() & call POST /users/logout
            Axios-->>User: Redirect to /signin (Display Session Expired Toast)
        end
        
    else Unauthenticated / Malformed Token (HTTP 401 Unauthorized)
        API-->>Axios: HTTP 401 Unauthorized
        Note over Axios: Clean client credentials
        Axios->>Axios: dispatch clearAuth() & call POST /users/logout
        Axios-->>User: Redirect to /signin
    end
```

### ⚡ Realtime State Synchronization
Once logged in, the `SocketProvider` automatically establishes a bi-directional websocket stream:

- **Order status changes** triggered by admins immediately update customer catalogs and lists (`dispatch(fetchMyOrders)`).
- **New notifications** are added into `notificationReducer` and pop-up as user toasts.
- **Logout actions** automatically clean sockets, clean listener events, and reset Redux slices.

---

## 🔗 Related Projects

Here are the related repositories in the NextCommerce ecosystem:

- **[Storefront Client (clientEC)](https://github.com/dhoangvu1811/E-Commerce-FE-Client)**: Customer-facing storefront.
- **[Admin Dashboard](https://github.com/dhoangvu1811/AdminDashboard)**: Back-office management dashboard.
- **[Commerce API Backend](https://github.com/dhoangvu1811/Commerce-Api)**: Core REST API gateway.
- **[Embeddings & Vector Search](https://github.com/dhoangvu1811/ecommerce-Embeddings)**: FastAPI-based microservice for semantic search.
- **[Product Recommendation Service](https://github.com/dhoangvu1811/ECommerce-Recommendation)**: FastAPI microservice for personalized recommendations.
