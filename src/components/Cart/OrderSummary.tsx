import React from 'react'

import { useSelector } from 'react-redux'

import { useTranslations } from 'next-intl'

import { Link } from '@/intl/navigation'


import { selectTotalPrice } from '@/redux/slices/cartSlice'
import { useAppSelector } from '@/redux/store'
import { formatCurrency } from '@/utils/formatCurrency'


const OrderSummary = () => {
  const t = useTranslations('CartPage')
  const cartItems = useAppSelector((state) => state.cartReducer.cartItems)
  const appliedVoucher = useAppSelector((state) => state.voucherReducer.appliedVoucher)
  const totalPrice = useSelector(selectTotalPrice)
  const discount = Number(appliedVoucher?.discount ?? 0)
  const finalTotal = Math.max(0, totalPrice - discount)

  return (
    <div className='lg:max-w-[455px] w-full'>
      {/* <!-- order list box --> */}
      <div className='bg-white shadow-1 rounded-[10px]'>
        <div className='border-b border-gray-3 py-5 px-4 sm:px-8.5'>
          <h3 className='font-medium text-xl text-dark'>{t('orderSummary')}</h3>
        </div>

        <div className='pt-2.5 pb-8.5 px-4 sm:px-8.5'>
          {/* <!-- title --> */}
          <div className='flex items-center justify-between py-5 border-b border-gray-3'>
            <div>
              <h4 className='font-medium text-dark'>{t('product')}</h4>
            </div>
            <div>
              <h4 className='font-medium text-dark text-right'>{t('subtotal')}</h4>
            </div>
          </div>

          {/* <!-- product item --> */}
          {cartItems.map((item, key) => (
            <div
              key={key}
              className='flex items-center justify-between py-5 border-b border-gray-3'
            >
              <div>
                <p className='text-dark'>{item.name}</p>
              </div>
              <div>
                <p className='text-dark text-right'>
                  {formatCurrency(item.discountedPrice * item.quantity)}
                </p>
              </div>
            </div>
          ))}

          {/* <!-- total --> */}
          {discount > 0 && (
            <div className='flex items-center justify-between pt-5 border-t border-gray-3 mt-5'>
              <div>
                <p className='font-medium text-green'>{t('discount')}</p>
              </div>
              <div>
                <p className='font-medium text-green text-right'>- {formatCurrency(discount)}</p>
              </div>
            </div>
          )}

          <div className='flex items-center justify-between pt-5'>
            <div>
              <p className='font-medium text-lg text-dark'>{t('total')}</p>
            </div>
            <div>
              <p className='font-medium text-lg text-dark text-right'>
                {formatCurrency(finalTotal)}
              </p>
            </div>
          </div>

          {/* <!-- checkout button --> */}
          <Link
            href='/checkout'
            className='w-full flex justify-center font-medium text-white bg-blue py-3 px-6 rounded-md ease-out duration-200 hover:bg-blue-dark mt-7.5'
          >
            {t('processToCheckout')}
          </Link>
        </div>
      </div>
    </div>
  )
}

export default OrderSummary
