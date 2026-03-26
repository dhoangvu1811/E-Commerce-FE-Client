'use client'
import React, { useState, useEffect } from 'react'

import toast from 'react-hot-toast'

import { useAppDispatch } from '@/redux/store'
import {
  createAddress,
  updateAddress
} from '@/redux/slices/shippingAddressSlice'
import type {
  ShippingAddressItem,
  CreateShippingAddressPayload,
  UpdateShippingAddressPayload
} from '@/types/shippingAddress.type'
import { shippingService } from '@/services/shipping.service'
import type { ShippingProvince, ShippingDistrict, ShippingWard } from '@/types/shipping.type'

interface AddressModalProps {
  isOpen: boolean
  onClose: () => void
  editAddress: ShippingAddressItem | null
  onSuccess: () => void
}

const AddressModal = ({
  isOpen,
  onClose,
  editAddress,
  onSuccess
}: AddressModalProps) => {
  const dispatch = useAppDispatch()
  const isEditing = !!editAddress

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    addressLine: '',
    provinceId: 0,
    province: '',
    districtId: 0,
    district: '',
    wardCode: '',
    ward: '',
    fullAddress: '',
    postalCode: '',
    isDefault: false
  })

  const [submitting, setSubmitting] = useState(false)
  const [provinces, setProvinces] = useState<ShippingProvince[]>([])
  const [districts, setDistricts] = useState<ShippingDistrict[]>([])
  const [wards, setWards] = useState<ShippingWard[]>([])
  const [locationLoading, setLocationLoading] = useState(false)

  useEffect(() => {
    if (!isOpen) return

    const fetchProvinces = async () => {
      try {
        const res = await shippingService.getProvinces()

        setProvinces(res.data.data || [])
      } catch {
        toast.error('Không tải được danh sách tỉnh/thành')
      }
    }

    fetchProvinces()
  }, [isOpen])

  // Populate form when editing
  useEffect(() => {
    if (editAddress) {
      setForm({
        fullName: editAddress.fullName,
        phone: editAddress.phone,
        addressLine: editAddress.addressLine,
        provinceId: editAddress.provinceId,
        province: editAddress.province,
        districtId: editAddress.districtId,
        district: editAddress.district,
        wardCode: editAddress.wardCode,
        ward: editAddress.ward,
        fullAddress: editAddress.fullAddress,
        postalCode: editAddress.postalCode || '',
        isDefault: editAddress.isDefault
      })
    } else {
      setForm({
        fullName: '',
        phone: '',
        addressLine: '',
        provinceId: 0,
        province: '',
        districtId: 0,
        district: '',
        wardCode: '',
        ward: '',
        fullAddress: '',
        postalCode: '',
        isDefault: false
      })
    }
  }, [editAddress, isOpen])

  useEffect(() => {
    if (!form.provinceId) {
      setDistricts([])
      setWards([])

      return
    }

    const fetchDistricts = async () => {
      setLocationLoading(true)

      try {
        const res = await shippingService.getDistricts(form.provinceId)

        setDistricts(res.data.data || [])
      } catch {
        toast.error('Không tải được danh sách quận/huyện')
      } finally {
        setLocationLoading(false)
      }
    }

    fetchDistricts()
  }, [form.provinceId])

  useEffect(() => {
    if (!form.districtId) {
      setWards([])

      return
    }

    const fetchWards = async () => {
      setLocationLoading(true)
      
      try {
        const res = await shippingService.getWards(form.districtId)

        setWards(res.data.data || [])
      } catch {
        toast.error('Không tải được danh sách phường/xã')
      } finally {
        setLocationLoading(false)
      }
    }

    fetchWards()
  }, [form.districtId])

  useEffect(() => {
    const fullAddress = [form.addressLine, form.ward, form.district, form.province]
      .filter(Boolean)
      .join(', ')

    setForm((prev) => ({ ...prev, fullAddress }))
  }, [form.addressLine, form.ward, form.district, form.province])

  const handleChange = (field: string, value: string | boolean | number) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validate
    if (!form.fullName.trim()) return toast.error('Vui lòng nhập họ tên')
    if (!form.phone.trim()) return toast.error('Vui lòng nhập số điện thoại')
    if (!form.addressLine.trim()) return toast.error('Vui lòng nhập số nhà, tên đường')
    if (!form.provinceId || !form.province.trim()) return toast.error('Vui lòng chọn tỉnh/thành')
    if (!form.districtId || !form.district.trim()) return toast.error('Vui lòng chọn quận/huyện')
    if (!form.wardCode || !form.ward.trim()) return toast.error('Vui lòng chọn phường/xã')

    setSubmitting(true)

    try {
      if (isEditing) {
        const payload: UpdateShippingAddressPayload = {
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          addressLine: form.addressLine.trim(),
          fullAddress: form.fullAddress,
          provinceId: form.provinceId,
          districtId: form.districtId,
          district: form.district.trim(),
          province: form.province.trim(),
          wardCode: form.wardCode,
          ward: form.ward,
          postalCode: form.postalCode.trim() || undefined,
          isDefault: form.isDefault
        }

        await dispatch(
          updateAddress({ id: editAddress!.id, payload })
        ).unwrap()
        toast.success('Cập nhật địa chỉ thành công')
      } else {
        const payload: CreateShippingAddressPayload = {
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          addressLine: form.addressLine.trim(),
          fullAddress: form.fullAddress,
          provinceId: form.provinceId,
          districtId: form.districtId,
          district: form.district.trim(),
          province: form.province.trim(),
          wardCode: form.wardCode,
          ward: form.ward,
          postalCode: form.postalCode.trim() || undefined,
          isDefault: form.isDefault
        }

        await dispatch(createAddress(payload)).unwrap()
        toast.success('Thêm địa chỉ thành công')
      }

      onSuccess()
    } catch (err: any) {
      toast.error(err || 'Có lỗi xảy ra')
    } finally {
      setSubmitting(false)
    }
  }

  if (!isOpen) return null

  const inputClass =
    'rounded-md border border-gray-3 bg-gray-1 placeholder:text-dark-5 w-full py-2.5 px-5 outline-none duration-200 focus:border-transparent focus:shadow-input focus:ring-2 focus:ring-blue/20'

  return (
    <div className='fixed top-0 left-0 overflow-y-auto no-scrollbar w-full h-screen sm:py-20 xl:py-25 2xl:py-[230px] bg-dark/70 sm:px-8 px-4 py-5 z-99999'>
      <div className='flex items-center justify-center'>
        <div className='w-full max-w-[600px] rounded-xl shadow-3 bg-white p-7.5 relative modal-content'>
          {/* Close button */}
          <button
            onClick={onClose}
            aria-label='Đóng modal'
            className='absolute top-3 right-3 flex items-center justify-center w-10 h-10 rounded-full ease-in duration-150 bg-meta text-body hover:text-dark'
          >
            <svg
              width='20'
              height='20'
              viewBox='0 0 20 20'
              fill='none'
              xmlns='http://www.w3.org/2000/svg'
            >
              <path
                d='M15 5L5 15M5 5L15 15'
                stroke='currentColor'
                strokeWidth='2'
                strokeLinecap='round'
              />
            </svg>
          </button>

          <h3 className='font-medium text-xl text-dark mb-6'>
            {isEditing ? 'Sửa địa chỉ' : 'Thêm địa chỉ mới'}
          </h3>

          <form onSubmit={handleSubmit}>
            <div className='flex flex-col lg:flex-row gap-5 mb-5'>
              <div className='w-full'>
                <label htmlFor='addressFullName' className='block mb-2'>
                  Họ và tên <span className='text-red'>*</span>
                </label>
                <input
                  type='text'
                  id='addressFullName'
                  placeholder='Nhập họ và tên'
                  value={form.fullName}
                  onChange={(e) => handleChange('fullName', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className='w-full'>
                <label htmlFor='addressPhone' className='block mb-2'>
                  Số điện thoại <span className='text-red'>*</span>
                </label>
                <input
                  type='tel'
                  id='addressPhone'
                  placeholder='Nhập số điện thoại'
                  value={form.phone}
                  onChange={(e) => handleChange('phone', e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className='mb-5'>
              <label htmlFor='addressDetail' className='block mb-2'>
                Địa chỉ chi tiết <span className='text-red'>*</span>
              </label>
              <input
                type='text'
                id='addressDetail'
                placeholder='Số nhà, tên đường'
                value={form.addressLine}
                onChange={(e) => handleChange('addressLine', e.target.value)}
                className={inputClass}
              />
            </div>

            <div className='flex flex-col lg:flex-row gap-5 mb-5'>
              <div className='w-full'>
                <label htmlFor='addressCity' className='block mb-2'>
                  Tỉnh/Thành <span className='text-red'>*</span>
                </label>
                <select
                  id='addressCity'
                  value={form.provinceId || ''}
                  onChange={(e) => {
                    const selected = provinces.find((item) => item.provinceId === Number(e.target.value))

                    handleChange('provinceId', Number(e.target.value) || 0)
                    handleChange('province', selected?.provinceName || '')
                    handleChange('districtId', 0)
                    handleChange('district', '')
                    handleChange('wardCode', '')
                    handleChange('ward', '')
                  }}
                  className={inputClass}
                >
                  <option value=''>Chọn tỉnh/thành</option>
                  {provinces.map((item) => (
                    <option key={item.provinceId} value={item.provinceId}>
                      {item.provinceName}
                    </option>
                  ))}
                </select>
              </div>

              <div className='w-full'>
                <label htmlFor='addressDistrict' className='block mb-2'>
                  Quận/Huyện <span className='text-red'>*</span>
                </label>
                <select
                  id='addressDistrict'
                  value={form.districtId || ''}
                  onChange={(e) => {
                    const selected = districts.find((item) => item.districtId === Number(e.target.value))

                    handleChange('districtId', Number(e.target.value) || 0)
                    handleChange('district', selected?.districtName || '')
                    handleChange('wardCode', '')
                    handleChange('ward', '')
                  }}
                  className={inputClass}
                  disabled={!form.provinceId || locationLoading}
                >
                  <option value=''>Chọn quận/huyện</option>
                  {districts.map((item) => (
                    <option key={item.districtId} value={item.districtId}>
                      {item.districtName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className='mb-5'>
              <label htmlFor='addressWard' className='block mb-2'>
                Phường/Xã <span className='text-red'>*</span>
              </label>
              <select
                id='addressWard'
                value={form.wardCode}
                onChange={(e) => {
                  const selected = wards.find((item) => item.wardCode === e.target.value)

                  handleChange('wardCode', e.target.value)
                  handleChange('ward', selected?.wardName || '')
                }}
                className={inputClass}
                disabled={!form.districtId || locationLoading}
              >
                <option value=''>Chọn phường/xã</option>
                {wards.map((item) => (
                  <option key={item.wardCode} value={item.wardCode}>
                    {item.wardName}
                  </option>
                ))}
              </select>
            </div>

            <div className='mb-5'>
              <label htmlFor='addressPostalCode' className='block mb-2'>
                Mã bưu chính{' '}
                <span className='text-dark-5 text-sm'>(không bắt buộc)</span>
              </label>
              <input
                type='text'
                id='addressPostalCode'
                placeholder='Nhập mã bưu chính'
                value={form.postalCode}
                onChange={(e) => handleChange('postalCode', e.target.value)}
                className={inputClass}
              />
            </div>

            {/* Default checkbox */}
            <div className='mb-6'>
              <label className='flex items-center gap-3 cursor-pointer'>
                <input
                  type='checkbox'
                  checked={form.isDefault}
                  onChange={(e) => handleChange('isDefault', e.target.checked)}
                  className='w-4.5 h-4.5 rounded border-gray-3 text-blue focus:ring-blue'
                  disabled={isEditing && editAddress?.isDefault}
                />
                <span className='text-dark text-sm'>
                  Đặt làm địa chỉ mặc định
                </span>
              </label>
            </div>

            <div className='flex items-center gap-3'>
              <button
                type='submit'
                disabled={submitting}
                className='inline-flex font-medium text-white bg-blue py-3 px-7 rounded-md ease-out duration-200 hover:bg-blue-dark disabled:opacity-50 disabled:cursor-not-allowed'
              >
                {submitting
                  ? 'Đang lưu...'
                  : isEditing
                    ? 'Cập nhật'
                    : 'Thêm địa chỉ'}
              </button>
              <button
                type='button'
                onClick={onClose}
                className='inline-flex font-medium text-dark bg-gray-1 py-3 px-7 rounded-md ease-out duration-200 hover:bg-gray-3'
              >
                Hủy
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default AddressModal
