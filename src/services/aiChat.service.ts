import { axiosClient, API_ENDPOINTS } from '@/apis'
import type { AiChatApiResponse, AiChatRequest } from '@/types/aiChat.type'

const AI_CHAT_REQUEST_TIMEOUT_MS = 190_000

export const aiChatService = {
  /**
   * Unified chat: gửi text + optional image trong 1 request duy nhất.
   * Commerce-Api sẽ orchestrate image search (nếu có) → gom context → n8n AI Agent.
   */
  send: async (payload: AiChatRequest, imageFile?: File, signal?: AbortSignal) => {
    if (imageFile) {
      // Multipart request khi có ảnh
      const formData = new FormData()
      formData.append('image', imageFile)
      if (payload.message) formData.append('message', payload.message)
      if (payload.conversationId) formData.append('conversationId', payload.conversationId)
      if (payload.productId) formData.append('productId', String(payload.productId))
      if (payload.locale) formData.append('locale', payload.locale)

      const response = await axiosClient.post<AiChatApiResponse>(
        API_ENDPOINTS.AI_CHAT.ROOT,
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: AI_CHAT_REQUEST_TIMEOUT_MS,
          signal
        }
      )

      return response.data
    }

    // JSON request khi chỉ có text (backward compatible)
    const response = await axiosClient.post<AiChatApiResponse>(
      API_ENDPOINTS.AI_CHAT.ROOT,
      payload,
      {
        timeout: AI_CHAT_REQUEST_TIMEOUT_MS,
        signal
      }
    )

    return response.data
  }
}
