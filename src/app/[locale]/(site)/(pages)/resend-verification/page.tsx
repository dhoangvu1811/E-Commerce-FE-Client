import React from 'react'

import type { Metadata } from 'next'

import ResendVerification from '@/components/Auth/ResendVerification'

export const metadata: Metadata = {
  title: 'Gửi lại xác thực | NextCommerce Nextjs E-commerce template',
  description: 'Trang gửi lại xác thực cho NextCommerce Template'
}

const ResendVerificationPage = () => {
  return (
    <main>
      <ResendVerification />
    </main>
  )
}

export default ResendVerificationPage
