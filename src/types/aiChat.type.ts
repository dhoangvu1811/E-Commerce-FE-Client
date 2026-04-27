export interface AiChatRequest {
  message: string
  conversationId?: string
  productId?: number
  locale?: string
}

export interface AiChatSource {
  productId: number
  name?: string
  title?: string
  category?: string
  price?: number
  priceFormatted?: string
  image?: string
  url: string
  score?: number
}

export interface AiChatResponseData {
  reply: string
  sources: AiChatSource[]
}

export interface AiChatApiResponse {
  code: number
  message: string
  data: AiChatResponseData
}
