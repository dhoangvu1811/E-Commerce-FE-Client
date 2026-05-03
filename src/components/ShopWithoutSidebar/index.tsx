'use client'
import React, { useState, useEffect } from 'react'

import { useForm } from 'react-hook-form'

import Breadcrumb from '../Common/Breadcrumb'

import SingleGridItem from '../Shop/SingleGridItem'
import SingleListItem from '../Shop/SingleListItem'
import { useAppDispatch, useAppSelector } from '@/redux/store'
import { fetchProducts } from '@/redux/slices/productsSlice'
import PreLoader from '../Common/PreLoader'
import Pagination from '../Common/Pagination'
import { useTranslations } from 'next-intl'

const ShopWithoutSidebar = () => {
  const t = useTranslations('ShopPage')
  const [productStyle, setProductStyle] = useState('grid')
  const [page, setPage] = useState(1)
  const [hasRequestedProducts, setHasRequestedProducts] = useState(false)

  const dispatch = useAppDispatch()

  const { products, loading, pagination } = useAppSelector(
    (state) => state.productsReducer
  )

  const { register, watch } = useForm({
    defaultValues: {
      sort: 'newest'
    }
  })

  const sortValue = watch('sort')

  // Reset page when sort changes
  useEffect(() => {
    setPage(1)
  }, [sortValue])

  useEffect(() => {
    setHasRequestedProducts(true)
    dispatch(
      fetchProducts({
        page,
        itemsPerPage: 12,

        /* @ts-ignore */
        sort: sortValue
      })
    )
  }, [dispatch, sortValue, page])

  const options = [
    { label: t('sortNewest'), value: 'newest' },
    { label: t('sortPriceAsc'), value: 'price_asc' },
    { label: t('sortPriceDesc'), value: 'price_desc' },
    { label: t('sortNameAsc'), value: 'name_asc' },
    { label: t('sortNameDesc'), value: 'name_desc' },
    { label: t('sortRating'), value: 'rating' },
    { label: t('sortOldest'), value: 'oldest' }
  ]

  return (
    <>
      <Breadcrumb
        title={t('title')}
        pages={t('breadcrumbWithoutSidebar').split(' / ')}
      />
      <section className='overflow-hidden relative pb-20 pt-5 lg:pt-20 xl:pt-28 bg-[#f3f4f6]'>
        <div className='max-w-[1170px] w-full mx-auto px-4 sm:px-8 xl:px-0'>
          <div className='flex gap-7.5'>
            {/* // <!-- Content Start --> */}
            <div className='w-full'>
              <div className='rounded-lg bg-white shadow-1 pl-3 pr-2.5 py-2.5 mb-6'>
                <div className='flex items-center justify-between'>
                  {/* <!-- top bar left --> */}
                  <div className='flex flex-wrap items-center gap-4'>
                    <select
                      {...register('sort')}
                      className='p-2 border rounded bg-white text-dark'
                    >
                      {options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    <p>
                      {t('showingProducts', {
                        count: products.length,
                        total: pagination.totalItems || products.length
                      })}
                    </p>
                  </div>

                  {/* <!-- top bar right --> */}
                  <div className='flex items-center gap-2.5'>
                    <button
                      onClick={() => setProductStyle('grid')}
                      aria-label='button for product grid tab'
                      className={`${
                        productStyle === 'grid'
                          ? 'bg-blue border-blue text-white'
                          : 'text-dark bg-gray-1 border-gray-3'
                      } flex items-center justify-center w-10.5 h-9 rounded-[5px] border ease-out duration-200 hover:bg-blue hover:border-blue hover:text-white`}
                    >
                      {t('grid')}
                    </button>

                    <button
                      onClick={() => setProductStyle('list')}
                      aria-label='button for product list tab'
                      className={`${
                        productStyle === 'list'
                          ? 'bg-blue border-blue text-white'
                          : 'text-dark bg-gray-1 border-gray-3'
                      } flex items-center justify-center w-10.5 h-9 rounded-[5px] border ease-out duration-200 hover:bg-blue hover:border-blue hover:text-white`}
                    >
                      {t('list')}
                    </button>
                  </div>
                </div>
              </div>

              {/* <!-- Products Grid Tab Content Start --> */}
              {!hasRequestedProducts || (products.length === 0 && loading) ? (
                <PreLoader fullScreen={false} className='rounded-xl border border-gray-3 bg-white' />
              ) : products.length === 0 ? (
                <div className='rounded-xl border border-dashed border-gray-3 bg-white p-10 text-center text-dark-4'>
                  {t('noProductsFound')}
                </div>
              ) : (
                <div className='relative'>
                  <div
                    className={`${
                      productStyle === 'grid'
                        ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-7.5 gap-y-9'
                        : 'flex flex-col gap-7.5'
                    }`}
                  >
                    {products.map(item =>
                      productStyle === 'grid' ? (
                        <SingleGridItem item={item} key={item.id} />
                      ) : (
                        <SingleListItem item={item} key={item.id} />
                      )
                    )}
                  </div>

                  {loading && (
                    <div className='pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl bg-white/60 backdrop-blur-[1px]'>
                      <div className='h-10 w-10 animate-spin rounded-full border-4 border-solid border-blue border-t-transparent'></div>
                    </div>
                  )}
                </div>
              )}
              {/* <!-- Products Grid Tab Content End --> */}

              {/* <!-- Products Pagination Start --> */}
              <div className='flex justify-center mt-15'>
                <Pagination
                  currentPage={page}
                  totalPages={pagination.totalPages}
                  onPageChange={(page) => setPage(page)}
                />
              </div>
              {/* <!-- Products Pagination End --> */}
            </div>
            {/* // <!-- Content End --> */}
          </div>
        </div>
      </section>
    </>
  )
}

export default ShopWithoutSidebar
