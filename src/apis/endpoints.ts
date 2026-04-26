// API Endpoints Configuration
const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8017/V1'

export const API_ENDPOINTS = {
  // Product Management
  PRODUCTS: {
    ALL: '/products/getAll',
    DETAILS: (id: number | string) => `/products/details/${id}`,
    SIMILAR: (id: number | string) => `/products/similar/${id}`
  },

  RECOMMENDATION_EVENTS: '/recommendation-events',

  // Category Management
  CATEGORIES: {
    ALL: '/categories',
    DETAILS: (id: number | string) => `/categories/${id}`
  },

  // Auth & User Management
  AUTH: {
    REGISTER: '/users/register',
    LOGIN: '/users/login',
    LOGOUT: '/users/logout',
    REFRESH_TOKEN: '/users/refresh-token',
    SEND_VERIFICATION_EMAIL: '/users/send-verification-email',
    VERIFY_ACCOUNT: '/users/verify-account',
    FORGOT_PASSWORD: '/users/forgot-password',
    RESET_PASSWORD: '/users/reset-password',
    GOOGLE: '/users/auth/google',
    GOOGLE_CALLBACK: '/users/auth/google/callback',
    FACEBOOK: '/users/auth/facebook',
    FACEBOOK_CALLBACK: '/users/auth/facebook/callback'
  },
  USER: {
    PROFILE: '/users/me',
    CHANGE_PASSWORD: '/users/me/password',
    UPLOAD_AVATAR: '/users/upload-avatar',
    MY_SESSIONS: '/users/my-sessions',
    REVOKE_SESSION: '/users/revoke-my-session'
  },

  // Order Management
  ORDERS: {
    CREATE: '/orders/create',
    MY_ORDERS: '/orders/my-orders',
    DETAILS: (id: number | string) => `/orders/details/${id}`,
    CANCEL: (id: number | string) => `/orders/cancel/${id}`
  },

  // Payment Management
  PAYMENTS: {
    PAYPAL_CREATE_ORDER: '/payments/paypal/create-order',
    PAYPAL_CAPTURE_ORDER: '/payments/paypal/capture-order'
  },

  // Voucher Management (Public endpoints)
  VOUCHERS: {
    VERIFY: '/vouchers/verify',
    ACTIVE: '/vouchers/active'
  },

  // Cart Management
  CART: {
    GET: '/cart',
    ADD: '/cart/add',
    UPDATE: '/cart/update',
    REMOVE: (productId: number | string) => `/cart/remove/${productId}`,
    SYNC: '/cart/sync',
    CLEAR: '/cart/clear'
  },

  // Notification Management
  NOTIFICATIONS: {
    LIST: '/notifications',
    MARK_READ: (id: number | string) => `/notifications/${id}/read`,
    MARK_ALL_READ: '/notifications/read-all',
    DELETE: (id: number | string) => `/notifications/${id}`,
    DELETE_READ: '/notifications/delete-read'
  },

  // Shipping Address Management
  SHIPPING_ADDRESSES: {
    LIST: '/shipping-addresses',
    CREATE: '/shipping-addresses',
    DETAIL: (id: number) => `/shipping-addresses/${id}`,
    UPDATE: (id: number) => `/shipping-addresses/${id}`,
    DELETE: (id: number) => `/shipping-addresses/${id}`,
    SET_DEFAULT: (id: number) => `/shipping-addresses/${id}/default`
  },

  // Shipping fee and location metadata
  SHIPPING: {
    PROVINCES: '/shipping/locations/provinces',
    DISTRICTS: '/shipping/locations/districts',
    WARDS: '/shipping/locations/wards',
    SERVICES: '/shipping/services',
    QUOTE: '/shipping/quote'
  },

  // Wishlist Management
  WISHLIST: {
    GET: '/wishlist',
    TOGGLE: '/wishlist/toggle'
  },

  // Review Management
  REVIEWS: {
    BY_PRODUCT: (productId: number | string) => `/reviews/products/${productId}`,
    SUMMARY: (productId: number | string) =>
      `/reviews/products/${productId}/summary`,
    MY_ELIGIBILITY: (productId: number | string) =>
      `/reviews/products/${productId}/me`,
    CREATE: '/reviews'
  },

  // Contact Management
  CONTACTS: {
    CREATE: '/contacts'
  },

  /** AI chat RAG — Commerce-Api proxy → n8n */
  AI_CHAT: {
    ROOT: '/ai-chat'
  }
} as const

export { BASE_URL }
