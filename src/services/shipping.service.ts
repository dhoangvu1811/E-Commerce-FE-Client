import axiosInstance from '@/apis/axiosInstance'
import { API_ENDPOINTS } from '@/apis/endpoints'
import type { ApiResponse } from '@/types/api.type'
import type {
  ShippingProvince,
  ShippingDistrict,
  ShippingWard,
  ShippingServiceItem,
  ShippingQuote,
  ShippingQuotePayload
} from '@/types/shipping.type'

export const shippingService = {
  getProvinces: async () => {
    return await axiosInstance.get<ApiResponse<ShippingProvince[]>>(
      API_ENDPOINTS.SHIPPING.PROVINCES
    )
  },

  getDistricts: async (provinceId: number) => {
    return await axiosInstance.get<ApiResponse<ShippingDistrict[]>>(
      API_ENDPOINTS.SHIPPING.DISTRICTS,
      { params: { provinceId } }
    )
  },

  getWards: async (districtId: number) => {
    return await axiosInstance.get<ApiResponse<ShippingWard[]>>(
      API_ENDPOINTS.SHIPPING.WARDS,
      { params: { districtId } }
    )
  },

  getServices: async (toDistrictId: number) => {
    return await axiosInstance.get<ApiResponse<ShippingServiceItem[]>>(
      API_ENDPOINTS.SHIPPING.SERVICES,
      { params: { toDistrictId } }
    )
  },

  quote: async (payload: ShippingQuotePayload) => {
    return await axiosInstance.post<ApiResponse<ShippingQuote>>(
      API_ENDPOINTS.SHIPPING.QUOTE,
      payload
    )
  }
}
