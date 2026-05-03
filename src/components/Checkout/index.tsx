'use client'
import React, { useState, useMemo, useEffect, useRef } from 'react'

import { PayPalButtons, PayPalScriptProvider } from '@paypal/react-paypal-js'

import toast from 'react-hot-toast'

import { useTranslations } from 'next-intl'

import { useRouter } from '@/intl/navigation'



import Breadcrumb from '../Common/Breadcrumb'
import PaymentMethod from './PaymentMethod'
import Coupon from './Coupon'
import { formatCurrency } from '@/utils/formatCurrency'
import { useAppDispatch, useAppSelector } from '@/redux/store'
import { selectCartItems, selectTotalPrice, removeAllItemsFromCart } from '@/redux/slices/cartSlice'
import { createOrder, clearOrderError } from '@/redux/slices/orderSlice'
import { resetVoucher } from '@/redux/slices/voucherSlice'
import { fetchMyAddresses, selectAddresses } from '@/redux/slices/shippingAddressSlice'
import type { PaymentMethod as PaymentMethodType, CreateOrderPayload } from '@/types/order.type'
import { shippingService } from '@/services/shipping.service'
import { paymentService } from '@/services/payment.service'


const parseEnvInt = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value)

  if (!Number.isFinite(parsed) || parsed <= 0) return fallback

  return parsed
}

const getErrorMessage = (error: unknown, fallback: string): string => {
  if (typeof error === 'string') return error

  if (error && typeof error === 'object') {
    const errObj = error as {
      response?: { data?: { message?: string } }
      message?: string
    }

    if (errObj.response?.data?.message) return errObj.response.data.message
    if (errObj.message) return errObj.message
  }

  return fallback
}

const FIXED_SHIPPING_SERVICE_ID = parseEnvInt(process.env.NEXT_PUBLIC_GHN_FIXED_SERVICE_ID, 53320)
const FIXED_SHIPPING_SERVICE_TYPE_ID = parseEnvInt(process.env.NEXT_PUBLIC_GHN_FIXED_SERVICE_TYPE_ID, 2)
const PAYPAL_CLIENT_ID = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || ''
const PAYPAL_CURRENCY = process.env.NEXT_PUBLIC_PAYPAL_CURRENCY || 'USD'

const Checkout = () => {
  const dispatch = useAppDispatch()
  const router = useRouter()
  const t = useTranslations('CheckoutPage')
  const cartItems = useAppSelector(selectCartItems)
  const subtotal = useAppSelector(selectTotalPrice)
  const { creating, error } = useAppSelector((state) => state.orderReducer)
  const addresses = useAppSelector(selectAddresses)
  
  // Lấy state voucher từ Redux
  const { appliedVoucher, voucherCode } = useAppSelector((state) => state.voucherReducer)

  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null)
  const [shippingFee, setShippingFee] = useState(0)
  const [quoteLoading, setQuoteLoading] = useState(false)

  // Fetch saved addresses on mount
  useEffect(() => {
    dispatch(fetchMyAddresses())
  }, [dispatch])

  // Auto select default address
  useEffect(() => {
    if (addresses.length > 0 && !selectedAddressId) {
      const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0]

      setSelectedAddressId(defaultAddr.id)
    }
  }, [addresses, selectedAddressId])

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('COD')
  const [pendingPaypalOrderCode, setPendingPaypalOrderCode] = useState<string | null>(null)
  const [paypalError, setPaypalError] = useState<string | null>(null)
  const paypalSessionLockRef = useRef(false)
  const paypalCaptureLockRef = useRef(false)
  const pendingPaypalPayloadKeyRef = useRef<string | null>(null)

  const isPaypalMethod = paymentMethod === 'PAYPAL'
  const paypalEnabled = PAYPAL_CLIENT_ID.trim().length > 0

  const paypalScriptOptions = useMemo(
    () => ({
      clientId: PAYPAL_CLIENT_ID,
      currency: PAYPAL_CURRENCY,
      intent: 'capture',
      components: 'buttons'
    }),
    []
  )
  
  const selectedAddress = useMemo(
    () => addresses.find((item) => item.id === selectedAddressId) || null,
    [addresses, selectedAddressId]
  )

  useEffect(() => {
    if (!selectedAddress || cartItems.length === 0) {
      setShippingFee(0)

      return
    }
  }, [selectedAddress, cartItems.length])

  useEffect(() => {
    if (!selectedAddress || cartItems.length === 0) {
      setShippingFee(0)

      return
    }

    let mounted = true

    const quote = async () => {
      setQuoteLoading(true)

      try {
        const estimatedWeight = Math.max(500, cartItems.reduce((sum, item) => sum + item.quantity * 200, 0))

        const response = await shippingService.quote({
          toDistrictId: selectedAddress.districtId,
          toWardCode: selectedAddress.wardCode,
          serviceId: FIXED_SHIPPING_SERVICE_ID,
          serviceTypeId: FIXED_SHIPPING_SERVICE_TYPE_ID,
          insuranceValue: Math.max(0, Math.round(subtotal - (appliedVoucher?.discount ?? 0))),
          weight: estimatedWeight
        })

        if (!mounted) return

        setShippingFee(response.data.data.totalFee || 0)
      } catch {
        if (!mounted) return
        setShippingFee(0)
        toast.error(t('errorQuote'))
      } finally {
        if (mounted) setQuoteLoading(false)
      }
    }

    quote()

    return () => {
      mounted = false
    }
  }, [selectedAddress, cartItems, subtotal, appliedVoucher?.discount])

  // Discount từ voucher đã verify
  const discount = appliedVoucher?.discount ?? 0

  // Validation errors
  const [formErrors, setFormErrors] = useState<string[]>([])

  // Totals
  const total = useMemo(() => {
    return Math.max(0, subtotal + shippingFee - discount)
  }, [subtotal, shippingFee, discount])

  const validateForm = (): boolean => {
    const errors: string[] = []

    if (cartItems.length === 0) {
      errors.push(t('errorEmptyCart'))
    }

    if (!selectedAddressId) {
      errors.push(t('errorNoAddress'))
    }

    if (quoteLoading) {
      errors.push(t('errorQuoteLoading'))
    }

    if (paymentMethod === 'PAYPAL' && !paypalEnabled) {
      errors.push(t('errorPaypalNotEnabled'))
    }

    if (paymentMethod === 'PAYPAL' && total <= 0) {
      errors.push(t('errorPaypalAmountZero'))
    }

    setFormErrors(errors)

    return errors.length === 0
  }

  // Clear errors on unmount
  useEffect(() => {
    return () => {
      dispatch(clearOrderError())
    }
  }, [dispatch])

  useEffect(() => {
    if (paymentMethod !== 'PAYPAL') {
      setPendingPaypalOrderCode(null)
      setPaypalError(null)
      paypalSessionLockRef.current = false
      paypalCaptureLockRef.current = false
      pendingPaypalPayloadKeyRef.current = null
    }
  }, [paymentMethod])

  useEffect(() => {
    if (formErrors.length > 0) setFormErrors([])
  }, [selectedAddressId, quoteLoading, formErrors.length])

  const buildCreateOrderPayload = (): CreateOrderPayload => {
    return {
      items: cartItems.map((item) => ({
        productId: String(item.id),
        quantity: item.quantity
      })),
      shippingAddressId: Number(selectedAddressId),
      shippingServiceId: FIXED_SHIPPING_SERVICE_ID,
      paymentMethod,
      ...(voucherCode.trim() && { voucherCode: voucherCode.trim() })
    }
  }

  const createPaypalSessionOrder = async (): Promise<string> => {
    dispatch(clearOrderError())
    setPaypalError(null)

    if (!validateForm()) {
      throw new Error(t('errorCheckInfo'))
    }

    if (paypalSessionLockRef.current) {
      throw new Error(t('errorPaypalInit'))
    }

    paypalSessionLockRef.current = true

    try {
      const payload = buildCreateOrderPayload()
      const currentPayloadKey = JSON.stringify(payload)
      let orderCode = pendingPaypalOrderCode

      if (orderCode && pendingPaypalPayloadKeyRef.current !== currentPayloadKey) {
        orderCode = null
        setPendingPaypalOrderCode(null)
      }

      // Tự tạo order nội bộ ở lần bấm PayPal đầu tiên.
      if (!orderCode) {
        const createdOrder = await dispatch(createOrder(payload)).unwrap()
        
        orderCode = createdOrder?.orderCode

        if (!orderCode) {
          throw new Error(t('errorPaypalCreateFailed'))
        }

        setPendingPaypalOrderCode(orderCode)
        pendingPaypalPayloadKeyRef.current = currentPayloadKey
      }

      const response = await paymentService.createPaypalOrder({ orderCode })
      const paypalOrderId = response.data.data.paypalOrderId

      if (!paypalOrderId) {
        throw new Error(t('errorPaypalOrderId'))
      }

      return paypalOrderId
    } catch (err: unknown) {
      const errorMsg = getErrorMessage(err, t('errorPaypalInitFailed'))

      setPaypalError(errorMsg)
      toast.error(errorMsg)

      throw new Error(errorMsg)
    } finally {
      paypalSessionLockRef.current = false
    }
  }

  const capturePaypalSessionOrder = async (paypalOrderId: string): Promise<void> => {
    if (!pendingPaypalOrderCode) {
      throw new Error(t('errorPaypalNotFound'))
    }

    if (paypalCaptureLockRef.current) {
      throw new Error(t('errorPaypalConfirming'))
    }

    paypalCaptureLockRef.current = true
    setPaypalError(null)

    try {
      const response = await paymentService.capturePaypalOrder({
        orderCode: pendingPaypalOrderCode,
        paypalOrderId
      })

      const captureId = response.data.data.paypalCaptureId || 'N/A'

      dispatch(removeAllItemsFromCart())
      dispatch(resetVoucher())
      setPendingPaypalOrderCode(null)
      pendingPaypalPayloadKeyRef.current = null
      toast.success(t('paypalSuccess', { captureId }))
      router.push('/my-account')
    } catch (err: unknown) {
      const errorMsg = getErrorMessage(err, t('errorPaypalConfirmFailed'))

      setPaypalError(errorMsg)
      toast.error(errorMsg)
    } finally {
      paypalCaptureLockRef.current = false
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    dispatch(clearOrderError())

    if (paymentMethod === 'PAYPAL') {
      if (!validateForm()) {
        return
      }

      toast(t('paypalClickToComplete'))

      return
    }

    if (!validateForm()) {
      return
    }

    try {
      const result = await dispatch(createOrder(buildCreateOrderPayload())).unwrap()

      // Clear cart và voucher sau khi đặt hàng thành công
      dispatch(removeAllItemsFromCart())
      dispatch(resetVoucher())
      toast.success(t('orderSuccess', { orderCode: result?.orderCode || 'N/A' }))
      router.push('/my-account')
    } catch (err: unknown) {
      // Error already set in Redux, toast for user feedback
      const errorMsg = getErrorMessage(err, t('orderError'))

      toast.error(errorMsg)
      console.error('Order creation error:', err)
    }
  }

  if (cartItems.length === 0) {
    return (
      <>
        <Breadcrumb title={t('title')} pages={[t('title')]} />
        <section className='overflow-hidden py-20 bg-gray-2'>
          <div className='max-w-[1170px] w-full mx-auto px-4 sm:px-8 xl:px-0'>
            <div className='text-center py-16'>
              <p className='text-lg text-dark-5 mb-6'>
                {t('emptyCartMessage')}
              </p>
              <button
                onClick={() => router.push('/shop-with-sidebar')}
                className='inline-flex font-medium text-white bg-blue py-3 px-6 rounded-md ease-out duration-200 hover:bg-blue-dark'
              >
                {t('continueShopping')}
              </button>
            </div>
          </div>
        </section>
      </>
    )
  }

  return (
    <>
      <Breadcrumb title={t('title')} pages={[t('title')]} />
      <section className='overflow-hidden py-20 bg-gray-2'>
        <div className='max-w-[1170px] w-full mx-auto px-4 sm:px-8 xl:px-0'>
          <form onSubmit={handleSubmit}>
            <div className='flex flex-col lg:flex-row gap-7.5 xl:gap-11'>
              {/* Checkout left - Billing form */}
              <div className='lg:max-w-[670px] w-full'>
                <div className='mt-9'>
                  <h2 className='font-medium text-dark text-2xl mb-7.5'>
                    {t('shippingInformation')}
                  </h2>

                  <div className='bg-white shadow-1 rounded-[10px] p-4 sm:p-8.5'>
                    {addresses.length === 0 ? (
                      <div>
                        <p className='mb-4 text-dark-5'>
                          {t('noSavedAddresses')}
                        </p>
                        <button
                          type='button'
                          onClick={() => router.push('/my-account')}
                          className='inline-flex font-medium text-white bg-blue py-2.5 px-5 rounded-md ease-out duration-200 hover:bg-blue-dark'
                        >
                          {t('goToAddressManagement')}
                        </button>
                      </div>
                    ) : (
                      <>
                        <label className='block mb-2.5'>
                          {t('selectSavedAddress')}
                        </label>
                        <select
                          value={selectedAddressId || ''}
                          onChange={(e) => setSelectedAddressId(Number(e.target.value) || null)}
                          className='rounded-md border border-gray-3 bg-gray-1 w-full py-2.5 px-5 outline-none duration-200 focus:border-transparent focus:shadow-input focus:ring-2 focus:ring-blue/20'
                        >
                          {addresses.map((addr) => (
                            <option key={addr.id} value={addr.id}>
                              {addr.fullName} - {addr.phone} - {addr.fullAddress}
                              {addr.isDefault ? ' ★' : ''}
                            </option>
                          ))}
                        </select>

                        {selectedAddress && (
                          <div className='mt-5 rounded-md border border-gray-3 bg-gray-1 p-4'>
                            <p className='text-dark font-medium'>{selectedAddress.fullName}</p>
                            <p className='text-dark-5'>{selectedAddress.phone}</p>
                            <p className='text-dark-5 mt-1'>{selectedAddress.fullAddress}</p>
                          </div>
                        )}

                      </>
                    )}
                  </div>
                </div>

              </div>

              {/* Checkout right - Order summary */}
              <div className='max-w-[455px] w-full'>
                {/* Order list */}
                <div className='bg-white shadow-1 rounded-[10px]'>
                  <div className='border-b border-gray-3 py-5 px-4 sm:px-8.5'>
                    <h3 className='font-medium text-xl text-dark'>
                      {t('yourOrder')}
                    </h3>
                  </div>

                  <div className='pt-2.5 pb-8.5 px-4 sm:px-8.5'>
                    {/* Header */}
                    <div className='flex items-center justify-between py-5 border-b border-gray-3'>
                      <h4 className='font-medium text-dark'>{t('product')}</h4>
                      <h4 className='font-medium text-dark text-right'>
                        {t('amount')}
                      </h4>
                    </div>

                    {/* Cart items */}
                    {cartItems.map((item) => (
                      <div
                        key={item.id}
                        className='flex items-center justify-between py-5 border-b border-gray-3'
                      >
                        <div className='pr-4'>
                          <p className='text-dark'>
                            {item.name}{' '}
                            <span className='text-dark-5'>x{item.quantity}</span>
                          </p>
                        </div>
                        <div>
                          <p className='text-dark text-right whitespace-nowrap'>
                            {formatCurrency(item.discountedPrice * item.quantity)}
                          </p>
                        </div>
                      </div>
                    ))}

                    {/* Giảm giá voucher */}
                    {discount > 0 && (
                      <div className='flex items-center justify-between py-5 border-b border-gray-3'>
                        <p className='text-dark flex items-center'>
                          {t('discount')}
                          {appliedVoucher?.voucher.code && (
                            <span className='ml-1 text-xs bg-green-light-6 text-green px-1.5 py-0.5 rounded font-mono'>
                              {appliedVoucher.voucher.code}
                            </span>
                          )}
                        </p>
                        <p className='text-green text-right font-medium'>
                          - {formatCurrency(discount)}
                        </p>
                      </div>
                    )}

                    {/* Shipping fee */}
                    <div className='flex items-center justify-between py-5 border-b border-gray-3'>
                      <p className='text-dark'>{t('shippingFee')}</p>
                      <p className='text-dark text-right'>
                        {quoteLoading ? t('calculating') : formatCurrency(shippingFee)}
                      </p>
                    </div>

                    {/* Total */}
                    <div className='flex items-center justify-between pt-5'>
                      <p className='font-medium text-lg text-dark'>{t('total')}</p>
                      <p className='font-medium text-lg text-dark text-right'>
                        {formatCurrency(total)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Coupon - truyền subtotal để có thể tính discount */}
                <Coupon subtotal={subtotal} />

                {/* Payment method */}
                <PaymentMethod
                  selected={paymentMethod}
                  onChange={setPaymentMethod}
                />

                {/* PayPal actions */}
                {isPaypalMethod && (
                  <div className='bg-white shadow-1 rounded-[10px] mt-7.5'>
                    <div className='border-b border-gray-3 py-5 px-4 sm:px-8.5'>
                      <h3 className='font-medium text-xl text-dark'>{t('paypalPayment')}</h3>
                    </div>

                    <div className='p-4 sm:p-8.5'>
                      {!paypalEnabled && (
                        <p className='text-red'>
                          {t('paypalNotConfigured')}
                        </p>
                      )}

                      {paypalEnabled && (
                        <>
                          <p className='text-dark-5 mb-4'>
                            {t('paypalInstruction')}
                          </p>

                          {pendingPaypalOrderCode && (
                            <p className='text-dark-5 text-sm mb-3'>
                              {t('pendingOrder')} <span className='font-semibold'>#{pendingPaypalOrderCode}</span>
                            </p>
                          )}

                          <PayPalScriptProvider options={paypalScriptOptions}>
                            <PayPalButtons
                              style={{
                                layout: 'vertical',
                                label: 'paypal',
                                shape: 'rect'
                              }}
                              disabled={creating || quoteLoading || !selectedAddressId}
                              createOrder={async () => await createPaypalSessionOrder()}
                              onApprove={async (data) => {
                                if (!data.orderID) {
                                  throw new Error(t('errorPaypalOrderId'))
                                }

                                await capturePaypalSessionOrder(data.orderID)
                              }}
                              onCancel={() => {
                                toast.error(t('paypalCanceled'))
                              }}
                              onError={(err) => {
                                const errorMsg =
                                  err instanceof Error
                                    ? err.message
                                    : t('paypalError')

                                setPaypalError(errorMsg)
                                toast.error(errorMsg)
                              }}
                            />
                          </PayPalScriptProvider>
                        </>
                      )}

                      {paypalError && (
                        <p className='text-red text-sm mt-3'>
                          {paypalError}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Errors */}
                {(formErrors.length > 0 || error || paypalError) && (
                  <div className='mt-4 p-4 bg-red-light-6 rounded-md'>
                    {formErrors.map((err, idx) => (
                      <p key={idx} className='text-red text-sm'>
                        • {err}
                      </p>
                    ))}
                    {error && (
                      <p className='text-red text-sm'>• {error}</p>
                    )}
                    {paypalError && (
                      <p className='text-red text-sm'>• {paypalError}</p>
                    )}
                  </div>
                )}

                {/* Submit button */}
                {!isPaypalMethod && (
                  <button
                    type='submit'
                    disabled={creating || quoteLoading || !selectedAddressId}
                    className='w-full flex justify-center font-medium text-white bg-blue py-3 px-6 rounded-md ease-out duration-200 hover:bg-blue-dark mt-7.5 disabled:opacity-50 disabled:cursor-not-allowed'
                  >
                    {creating ? (
                      <span className='flex items-center gap-2'>
                        <svg
                          className='animate-spin h-5 w-5'
                          viewBox='0 0 24 24'
                        >
                          <circle
                            className='opacity-25'
                            cx='12'
                            cy='12'
                            r='10'
                            stroke='currentColor'
                            strokeWidth='4'
                            fill='none'
                          />
                          <path
                            className='opacity-75'
                            fill='currentColor'
                            d='M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z'
                          />
                        </svg>
                        {t('processing')}
                      </span>
                    ) : (
                      t('placeOrder')
                    )}
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      </section>
    </>
  )
}

export default Checkout
