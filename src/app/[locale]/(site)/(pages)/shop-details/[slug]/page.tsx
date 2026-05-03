import React, { Suspense } from 'react'

import type { Metadata } from 'next'

import ShopDetails from '@/components/ShopDetails'

export const metadata: Metadata = {
  title: 'Chi tiết sản phẩm | NextCommerce Nextjs E-commerce template',
  description: 'Trang chi tiết sản phẩm cho mẫu NextCommerce Template'

  // other metadata
}

interface ShopDetailsPageProps {
  params: Promise<{
    slug: string
  }>
}

const ShopDetailsPage = async ({ params }: ShopDetailsPageProps) => {
  const resolvedParams = await params
  
  return (
    <main>
      <Suspense fallback={<div className='py-20 text-center'>Loading...</div>}>
        <ShopDetails slug={resolvedParams.slug} />
      </Suspense>
    </main>
  )
}

export default ShopDetailsPage
