import React, { Suspense } from 'react'

import type { Metadata } from 'next'

import ResetPassword from '@/components/Auth/ResetPassword'

export const metadata: Metadata = {
  title: "Đặt lại mật khẩu | NextCommerce Nextjs E-commerce template",
  description: "Trang đặt lại mật khẩu cho NextCommerce Template"
}

const ResetPasswordPage = () => {
  return (
    <main>
      <Suspense fallback={<div className='py-20 text-center'>Loading...</div>}>
        <ResetPassword />
      </Suspense>
    </main>
  )
}

export default ResetPasswordPage
