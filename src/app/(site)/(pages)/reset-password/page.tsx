import React, { Suspense } from 'react'

import type { Metadata } from 'next'

import ResetPassword from '@/components/Auth/ResetPassword'

export const metadata: Metadata = {
  title: 'Reset Password | NextCommerce Nextjs E-commerce template',
  description: 'This is Reset Password Page for NextCommerce Template'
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
