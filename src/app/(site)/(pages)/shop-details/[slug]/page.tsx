import React, { Suspense } from 'react'

import type { Metadata } from 'next'

import ShopDetails from '@/components/ShopDetails'

export const metadata: Metadata = {
  title: 'Shop Details Page | NextCommerce Nextjs E-commerce template',
  description: 'This is Shop Details Page for NextCommerce Template'

  // other metadata
}

interface ShopDetailsPageProps {
  params: {
    slug: string
  }
}

const ShopDetailsPage = ({ params }: ShopDetailsPageProps) => {
  return (
    <main>
      <Suspense fallback={<div className='py-20 text-center'>Loading...</div>}>
        <ShopDetails slug={params.slug} />
      </Suspense>
    </main>
  )
}

export default ShopDetailsPage
