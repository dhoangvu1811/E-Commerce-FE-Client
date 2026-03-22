import type { ApiResponse } from '@/types/api.type'

export interface ReviewUser {
  id: number
  name: string
  avatar?: string | null
}

export interface ReviewItem {
  id: number
  userId: number
  productId: number
  rating: number
  comment?: string | null
  createdAt: string
  user?: ReviewUser
}

export interface ReviewSummary {
  averageRating: number
  totalReviews: number
  ratingBreakdown: {
    1: number
    2: number
    3: number
    4: number
    5: number
  }
}

export interface ReviewEligibility {
  canReview: boolean
  hasReviewed: boolean
  reason: string | null
  myReview: ReviewItem | null
}

export type ReviewApiResponse<T> = ApiResponse<T>

export interface CreateReviewPayload {
  productId: number
  rating: number
  comment?: string
}
