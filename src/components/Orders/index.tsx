import React, { useEffect, useState } from 'react'

import SingleOrder from './SingleOrder'
import { useAppDispatch, useAppSelector } from '@/redux/store'
import { fetchMyOrders } from '@/redux/slices/orderSlice'
import { useTranslations } from 'next-intl'

const Orders = () => {
  const dispatch = useAppDispatch()
  const [refreshing, setRefreshing] = useState(false)
  const t = useTranslations('MyAccountPage')

  const { orders, loading, error, pagination } = useAppSelector(
    (state) => state.orderReducer
  )

  useEffect(() => {
    dispatch(fetchMyOrders({ page: 1, itemsPerPage: 10 }))
  }, [dispatch])

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= (pagination.totalPages || 1)) {
      dispatch(fetchMyOrders({ page: newPage, itemsPerPage: 10 }))
    }
  }

  const handleRetry = () => {
    dispatch(fetchMyOrders({ page: pagination.page || 1, itemsPerPage: 10 }))
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    await dispatch(fetchMyOrders({ page: pagination.page || 1, itemsPerPage: 10 }))
    setRefreshing(false)
  }

  if (loading && orders.length === 0) {
    return (
      <div className='py-9.5 px-4 sm:px-7.5 xl:px-10'>
        <div className='flex flex-col items-center justify-center gap-3'>
          <div className='animate-spin rounded-full h-10 w-10 border-b-2 border-blue'></div>
          <p className='text-dark-5'>{t('loadingOrders')}</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className='py-9.5 px-4 sm:px-7.5 xl:px-10'>
        <div className='flex flex-col items-center justify-center gap-4'>
          <div className='text-center'>
            <svg
              className='mx-auto h-12 w-12 text-red mb-3'
              fill='none'
              viewBox='0 0 24 24'
              stroke='currentColor'
            >
              <path
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth={2}
                d='M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z'
              />
            </svg>
            <p className='text-red font-medium mb-1'>{t('failedToLoadOrders')}</p>
            <p className='text-dark-5 text-sm mb-4'>{error}</p>
          </div>
          <button
            onClick={handleRetry}
            className='inline-flex items-center gap-2 font-medium text-white bg-blue py-2 px-4 rounded-md ease-out duration-200 hover:bg-blue-dark'
          >
            <svg
              className='h-4 w-4'
              fill='none'
              viewBox='0 0 24 24'
              stroke='currentColor'
            >
              <path
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth={2}
                d='M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15'
              />
            </svg>
            {t('retry')}
          </button>
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Header with refresh button */}
      <div className='flex items-center justify-between py-4 px-7.5 border-b border-gray-3'>
        <h3 className='font-medium text-lg text-dark'>{t('myOrders')}</h3>
        <button
          onClick={handleRefresh}
          disabled={refreshing || loading}
          title={t('refresh')}
          className='flex items-center gap-1.5 text-sm text-blue hover:text-blue-dark disabled:opacity-50 disabled:cursor-not-allowed ease-out duration-200'
        >
          <svg
            className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
            fill='none'
            viewBox='0 0 24 24'
            stroke='currentColor'
          >
            <path
              strokeLinecap='round'
              strokeLinejoin='round'
              strokeWidth={2}
              d='M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15'
            />
          </svg>
          {refreshing ? t('refreshing') : t('refresh')}
        </button>
      </div>

      <div className='w-full overflow-x-auto'>
        <div className='min-w-[770px]'>
          {/* <!-- order item --> */}
          {orders.length > 0 && (
            <div className='items-center justify-between py-4.5 px-7.5 hidden md:flex '>
              <div className='min-w-[111px]'>
                <p className='text-custom-sm text-dark'>{t('orderId')}</p>
              </div>
              <div className='min-w-[175px]'>
                <p className='text-custom-sm text-dark'>{t('date')}</p>
              </div>

              <div className='min-w-[128px]'>
                <p className='text-custom-sm text-dark'>{t('status')}</p>
              </div>

              <div className='min-w-[213px]'>
                <p className='text-custom-sm text-dark'>{t('product')}</p>
              </div>

              <div className='min-w-[113px]'>
                <p className='text-custom-sm text-dark'>{t('totalAmount')}</p>
              </div>

              <div className='min-w-[113px]'>
                <p className='text-custom-sm text-dark'>{t('action')}</p>
              </div>
            </div>
          )}
          {orders.length > 0 ? (
            orders.map((orderItem) => (
              <SingleOrder key={orderItem.id} orderItem={orderItem} smallView={false} />
            ))
          ) : (
            <p className='py-9.5 px-4 sm:px-7.5 xl:px-10'>
              {t('noOrders')}
            </p>
          )}
        </div>

        {orders.length > 0 &&
          orders.map((orderItem) => (
            <SingleOrder key={orderItem.id} orderItem={orderItem} smallView={true} />
          ))}
      </div>

      {/* Pagination */}
      {pagination && (pagination.totalPages || 0) > 1 && (
        <div className='flex justify-center items-center gap-2 py-4'>
          <button
            onClick={() => handlePageChange((pagination.page || 1) - 1)}
            disabled={(pagination.page || 1) <= 1}
            className='px-3 py-1 border rounded disabled:opacity-50 disabled:cursor-not-allowed'
          >
            {t('prevPage')}
          </button>
          <span className='text-sm text-dark'>
            {t('page', { page: pagination.page || 1, totalPages: pagination.totalPages || 1 })}
          </span>
          <button
            onClick={() => handlePageChange((pagination.page || 1) + 1)}
            disabled={(pagination.page || 1) >= (pagination.totalPages || 1)}
            className='px-3 py-1 border rounded disabled:opacity-50 disabled:cursor-not-allowed'
          >
            {t('nextPage')}
          </button>
        </div>
      )}
    </>
  )
}

export default Orders
