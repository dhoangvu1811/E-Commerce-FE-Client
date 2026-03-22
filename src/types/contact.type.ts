import type { ApiResponse } from '@/types/api.type'

export interface ContactPayload {
  fullName: string
  email: string
  phoneNumber: string
  message: string
}

export interface ContactItem {
  id: number
  fullName: string
  email: string
  phoneNumber: string
  message: string
  isReply: boolean
  createdAt: string
}

export type ContactApiResponse<T> = ApiResponse<T>

export interface ContactSubmitResult {
  contact: ContactItem
  emailNotificationSent: boolean
  autoReplySent: boolean
}
