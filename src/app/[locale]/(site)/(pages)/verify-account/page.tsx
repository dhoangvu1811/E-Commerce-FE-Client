import React, { Suspense } from 'react'

import type { Metadata } from 'next'

import VerifyAccount from '@/components/Auth/VerifyAccount'

export const metadata: Metadata = {
  title: "Xác thực tài khoản | NextCommerce Nextjs E-commerce template",
  description: "Trang xác thực tài khoản cho NextCommerce Template"
}

const VerifyAccountPage = () => {
  return (
    <main>
      <Suspense fallback={<div className='py-20 text-center'>Loading...</div>}>
        <VerifyAccount />
      </Suspense>
    </main>
  )
}

export default VerifyAccountPage
