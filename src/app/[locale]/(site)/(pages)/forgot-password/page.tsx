import React from 'react'

import type { Metadata } from 'next'

import ForgotPassword from '@/components/Auth/ForgotPassword'

export const metadata: Metadata = {
  title: "Quên mật khẩu | NextCommerce Nextjs E-commerce template",
  description: "Trang quên mật khẩu cho NextCommerce Template"
}

const ForgotPasswordPage = () => {
  return (
    <main>
      <ForgotPassword />
    </main>
  )
}

export default ForgotPasswordPage
