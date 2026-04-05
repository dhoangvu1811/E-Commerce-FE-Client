import axiosInstance from '@/apis/axiosInstance'
import { API_ENDPOINTS } from '@/apis/endpoints'
import type { ApiResponse } from '@/types/api.type'
import type {
  PaypalCreateOrderPayload,
  PaypalCreateOrderResponse,
  PaypalCaptureOrderPayload,
  PaypalCaptureOrderResponse
} from '@/types/payment.type'

export const paymentService = {
  createPaypalOrder: async (payload: PaypalCreateOrderPayload) => {
    return await axiosInstance.post<ApiResponse<PaypalCreateOrderResponse>>(
      API_ENDPOINTS.PAYMENTS.PAYPAL_CREATE_ORDER,
      payload
    )
  },

  capturePaypalOrder: async (payload: PaypalCaptureOrderPayload) => {
    return await axiosInstance.post<ApiResponse<PaypalCaptureOrderResponse>>(
      API_ENDPOINTS.PAYMENTS.PAYPAL_CAPTURE_ORDER,
      payload
    )
  }
}
