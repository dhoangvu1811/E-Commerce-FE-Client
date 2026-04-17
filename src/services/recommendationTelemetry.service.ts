/**
 * Gửi sự kiện telemetry gợi ý (impression / click) tới Commerce-Api.
 * Dùng fetch + credentials + keepalive cho click (trước khi chuyển trang).
 */

import { BASE_URL, API_ENDPOINTS } from '@/apis/endpoints'

export type RecommendationStrategy = 'guest' | 'personalized' | 'fallback'

export type RecommendationTelemetryEvent = {
  type: 'similar_impression' | 'similar_click'
  sourceProductId: number
  recommendedProductId?: number
  position?: number
  strategy?: RecommendationStrategy
  similarityScore?: number
  occurredAt?: string
}

const postEvents = (events: RecommendationTelemetryEvent[], keepalive = false): void => {
  if (events.length === 0 || typeof window === 'undefined') {
    return
  }

  const url = `${BASE_URL}${API_ENDPOINTS.RECOMMENDATION_EVENTS}`

  void fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ events }),
    keepalive
  }).catch(() => {
    // Telemetry không chặn UX
  })
}

export const recommendationTelemetry = {
  /**
   * Gửi một hoặc nhiều sự kiện (tối đa 20 mỗi request phía server).
   */
  send: (events: RecommendationTelemetryEvent[], options?: { keepalive?: boolean }): void => {
    postEvents(events, options?.keepalive ?? false)
  }
}
