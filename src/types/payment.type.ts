export interface PaypalCreateOrderPayload {
  orderCode: string
}

export interface PaypalCreateOrderResponse {
  orderCode: string
  paypalOrderId: string
  paypalStatus: string
  currency: string
  amount: number
  paymentStatus: string
}

export interface PaypalCaptureOrderPayload {
  orderCode: string
  paypalOrderId: string
}

export interface PaypalCaptureOrderResponse {
  orderCode: string
  paypalOrderId: string
  paypalCaptureId: string
  paymentStatus: string
  orderStatus: string
  paidAt: string
}
