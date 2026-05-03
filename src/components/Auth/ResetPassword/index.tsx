'use client'

import React, { useMemo, useState } from 'react'

import { useSearchParams } from 'next/navigation'

import type { SubmitHandler } from 'react-hook-form'
import { useForm } from 'react-hook-form'

import toast from 'react-hot-toast'

import { useTranslations } from 'next-intl'

import { Link, useRouter } from '@/intl/navigation'

import Breadcrumb from '@/components/Common/Breadcrumb'
import { useAppDispatch } from '@/redux/store'
import { resetPassword } from '@/redux/slices/authSlice'
import type { ResetPasswordRequest } from '@/types/auth.type'

const PASSWORD_RULE = /^(?=.*[a-zA-Z])(?=.*\d)[A-Za-z\d\W]{8,256}$/

const ResetPassword = () => {
  const t = useTranslations('AuthPage')
  const router = useRouter()
  const searchParams = useSearchParams()
  const dispatch = useAppDispatch()

  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const email = searchParams.get('email') || ''
  const token = searchParams.get('token') || ''

  const hasInvalidLink = useMemo(() => !email || !token, [email, token])

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors }
  } = useForm<Pick<ResetPasswordRequest, 'newPassword' | 'confirmPassword'>>()

  const onSubmit: SubmitHandler<
    Pick<ResetPasswordRequest, 'newPassword' | 'confirmPassword'>
  > = async (data) => {
    setLoading(true)

    try {
      await dispatch(
        resetPassword({
          email,
          token,
          newPassword: data.newPassword,
          confirmPassword: data.confirmPassword
        })
      ).unwrap()

      toast.success(t('resetSuccess'))
      setTimeout(() => {
        router.replace('/signin')
      }, 1000)
    } catch {
      // Error toast handled by axios interceptor
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Breadcrumb title={t('resetTitle')} pages={[t('resetTitle')]} />
      <section className='overflow-hidden py-20 bg-gray-2'>
        <div className='max-w-[1170px] w-full mx-auto px-4 sm:px-8 xl:px-0'>
          <div className='max-w-[570px] w-full mx-auto rounded-xl bg-white shadow-1 p-4 sm:p-7.5 xl:p-11'>
            <div className='text-center mb-11'>
              <h2 className='font-semibold text-xl sm:text-2xl xl:text-heading-5 text-dark mb-1.5'>
                {t('resetTitle')}
              </h2>
              <p>{t('resetSubtitle')}</p>
            </div>

            {hasInvalidLink ? (
              <div className='text-center'>
                <p className='text-red mb-6'>
                  {t('resetInvalidLink')}
                </p>
                <Link
                  href='/forgot-password'
                  className='inline-flex items-center gap-2 font-medium text-white bg-blue py-3 px-6 rounded-md ease-out duration-200 hover:bg-blue-dark'
                >
                  {t('resetRequestNewLink')}
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)}>
                <div className='mb-5'>
                  <label htmlFor='newPassword' className='block mb-2.5'>
                    {t('newPasswordLabel')}
                  </label>
                  <div className='relative'>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id='newPassword'
                      {...register('newPassword', {
                        required: t('newPasswordRequired'),
                        pattern: {
                          value: PASSWORD_RULE,
                          message: t('passwordPattern')
                        }
                      })}
                      className='rounded-lg border border-gray-3 bg-gray-1 placeholder:text-dark-5 w-full py-3 px-5 pr-12 outline-none duration-200 focus:border-transparent focus:shadow-input focus:ring-2 focus:ring-blue/20'
                    />
                    <button
                      type='button'
                      onClick={() => setShowPassword(!showPassword)}
                      className='absolute right-4 top-1/2 -translate-y-1/2 text-gray-5 hover:text-dark'
                    >
                      {showPassword ? t('hide') : t('show')}
                    </button>
                  </div>
                  {errors.newPassword && (
                    <span className='text-red text-sm'>
                      {errors.newPassword.message}
                    </span>
                  )}
                </div>

                <div className='mb-5'>
                  <label htmlFor='confirmPassword' className='block mb-2.5'>
                    {t('confirmNewPasswordLabel')}
                  </label>
                  <div className='relative'>
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      id='confirmPassword'
                      {...register('confirmPassword', {
                        required: t('confirmNewPasswordRequired'),
                        validate: (val) =>
                          val === watch('newPassword') ||
                          t('confirmPasswordMismatch')
                      })}
                      className='rounded-lg border border-gray-3 bg-gray-1 placeholder:text-dark-5 w-full py-3 px-5 pr-12 outline-none duration-200 focus:border-transparent focus:shadow-input focus:ring-2 focus:ring-blue/20'
                    />
                    <button
                      type='button'
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className='absolute right-4 top-1/2 -translate-y-1/2 text-gray-5 hover:text-dark'
                    >
                      {showConfirmPassword ? t('hide') : t('show')}
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <span className='text-red text-sm'>
                      {errors.confirmPassword.message}
                    </span>
                  )}
                </div>

                <button
                  type='submit'
                  disabled={loading}
                  className='w-full flex justify-center font-medium text-white bg-dark py-3 px-6 rounded-lg ease-out duration-200 hover:bg-blue disabled:bg-gray-4 disabled:cursor-not-allowed'
                >
                  {loading ? t('resetLoading') : t('resetButton')}
                </button>

                <p className='text-center mt-6'>
                  {t('backTo')}
                  <Link
                    href='/signin'
                    className='text-dark ease-out duration-200 hover:text-blue pl-2'
                  >
                    {t('signIn')}
                  </Link>
                </p>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  )
}

export default ResetPassword
