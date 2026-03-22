import React from 'react'

import type { Metadata } from 'next'

import ForgotPassword from '@/components/Auth/ForgotPassword'

export const metadata: Metadata = {
  title: 'Forgot Password | NextCommerce Nextjs E-commerce template',
  description: 'This is Forgot Password Page for NextCommerce Template'
}

const ForgotPasswordPage = () => {
  return (
    <main>
      <ForgotPassword />
    </main>
  )
}

export default ForgotPasswordPage
