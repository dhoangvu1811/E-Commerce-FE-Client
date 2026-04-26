import { axiosClient, API_ENDPOINTS } from '@/apis'
import type { AiChatApiResponse, AiChatRequest } from '@/types/aiChat.type'

const AI_CHAT_REQUEST_TIMEOUT_MS = 190_000

export const aiChatService = {
  send: async (payload: AiChatRequest) => {
    const response = await axiosClient.post<AiChatApiResponse>(
      API_ENDPOINTS.AI_CHAT.ROOT,
      payload,
      {
        // Chat RAG qua n8n/Groq có thể chậm hơn timeout mặc định 30s của axiosClient.
        timeout: AI_CHAT_REQUEST_TIMEOUT_MS
      }
    )

    return response.data
  }
}
