'use client'

import React, { useMemo, useState } from 'react'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'

import type { SubmitHandler } from 'react-hook-form'
import { useForm } from 'react-hook-form'

import toast from 'react-hot-toast'

import Breadcrumb from '@/components/Common/Breadcrumb'
import { useAppDispatch } from '@/redux/store'
import { resetPassword } from '@/redux/slices/authSlice'
import type { ResetPasswordRequest } from '@/types/auth.type'

const PASSWORD_RULE = /^(?=.*[a-zA-Z])(?=.*\d)[A-Za-z\d\W]{8,256}$/

const ResetPassword = () => {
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

      toast.success('Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.')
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
      <Breadcrumb title='Đặt lại mật khẩu' pages={['Đặt lại mật khẩu']} />
      <section className='overflow-hidden py-20 bg-gray-2'>
        <div className='max-w-[1170px] w-full mx-auto px-4 sm:px-8 xl:px-0'>
          <div className='max-w-[570px] w-full mx-auto rounded-xl bg-white shadow-1 p-4 sm:p-7.5 xl:p-11'>
            <div className='text-center mb-11'>
              <h2 className='font-semibold text-xl sm:text-2xl xl:text-heading-5 text-dark mb-1.5'>
                Đặt lại mật khẩu
              </h2>
              <p>Tạo mật khẩu mới cho tài khoản của bạn</p>
            </div>

            {hasInvalidLink ? (
              <div className='text-center'>
                <p className='text-red mb-6'>
                  Link đặt lại mật khẩu không hợp lệ hoặc thiếu thông tin.
                </p>
                <Link
                  href='/forgot-password'
                  className='inline-flex items-center gap-2 font-medium text-white bg-blue py-3 px-6 rounded-md ease-out duration-200 hover:bg-blue-dark'
                >
                  Yêu cầu link mới
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)}>
                <div className='mb-5'>
                  <label htmlFor='newPassword' className='block mb-2.5'>
                    Mật khẩu mới
                  </label>
                  <div className='relative'>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id='newPassword'
                      {...register('newPassword', {
                        required: 'Mật khẩu mới là bắt buộc',
                        pattern: {
                          value: PASSWORD_RULE,
                          message:
                            'Mật khẩu phải có ít nhất 8 ký tự, bao gồm chữ cái và số'
                        }
                      })}
                      className='rounded-lg border border-gray-3 bg-gray-1 placeholder:text-dark-5 w-full py-3 px-5 pr-12 outline-none duration-200 focus:border-transparent focus:shadow-input focus:ring-2 focus:ring-blue/20'
                    />
                    <button
                      type='button'
                      onClick={() => setShowPassword(!showPassword)}
                      className='absolute right-4 top-1/2 -translate-y-1/2 text-gray-5 hover:text-dark'
                    >
                      {showPassword ? 'Ẩn' : 'Hiện'}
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
                    Xác nhận mật khẩu mới
                  </label>
                  <div className='relative'>
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      id='confirmPassword'
                      {...register('confirmPassword', {
                        required: 'Xác nhận mật khẩu là bắt buộc',
                        validate: (val) =>
                          val === watch('newPassword') ||
                          'Xác nhận mật khẩu không khớp'
                      })}
                      className='rounded-lg border border-gray-3 bg-gray-1 placeholder:text-dark-5 w-full py-3 px-5 pr-12 outline-none duration-200 focus:border-transparent focus:shadow-input focus:ring-2 focus:ring-blue/20'
                    />
                    <button
                      type='button'
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className='absolute right-4 top-1/2 -translate-y-1/2 text-gray-5 hover:text-dark'
                    >
                      {showConfirmPassword ? 'Ẩn' : 'Hiện'}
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
                  {loading ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
                </button>

                <p className='text-center mt-6'>
                  Quay lại
                  <Link
                    href='/signin'
                    className='text-dark ease-out duration-200 hover:text-blue pl-2'
                  >
                    Đăng nhập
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
