import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'

import { productService } from '@/services'
import type { Category, CategoryFilters } from '@/types/product.type'
import type { PaginationInfo } from '@/types/api.type'

interface CategoryState {
  categories: Category[]
  selectedCategory: Category | null
  pagination: PaginationInfo
  loading: boolean
  loadingDetail: boolean
  lastFetchedAt: number | null
  error: string | null
}

type FetchCategoriesParams = (CategoryFilters & { force?: boolean }) | undefined

const CATEGORY_CACHE_TTL_MS = 5 * 60 * 1000

const initialState: CategoryState = {
  categories: [],
  selectedCategory: null,
  pagination: {
    page: 1,
    itemsPerPage: 20,
    totalItems: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false
  },
  loading: false,
  loadingDetail: false,
  lastFetchedAt: null,
  error: null
}

export const fetchCategories = createAsyncThunk(
  'categories/fetchCategories',
  async (params: FetchCategoriesParams, { rejectWithValue }) => {
    try {
      const { force: _force, ...restParams } = (params || {}) as CategoryFilters & {
        force?: boolean
      }

      const requestParams = Object.keys(restParams).length > 0 ? restParams : undefined
      const response = await productService.getAllCategories(requestParams)

      
return response.data
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } }

      return rejectWithValue(
        err.response?.data?.message || 'Failed to fetch categories'
      )
    }
  },
  {
    condition: (params, { getState }) => {
      const state = getState() as {
        categoriesReducer?: CategoryState
      }

      const categoriesState = state.categoriesReducer

      if (!categoriesState) return true
      const forceRefresh = Boolean((params as { force?: boolean } | undefined)?.force)

      // Avoid firing duplicated requests when multiple components mount together.
      if (!forceRefresh && categoriesState.loading) {
        return false
      }

      const hasServerQuery = Boolean(params?.search || params?.page || params?.limit || params?.itemsPerPage)

      if (!forceRefresh && !hasServerQuery && categoriesState.categories.length > 0 && categoriesState.lastFetchedAt) {
        const isFresh = Date.now() - categoriesState.lastFetchedAt < CATEGORY_CACHE_TTL_MS

        if (isFresh) {
          return false
        }
      }

      return true
    }
  }
)

export const fetchCategoryById = createAsyncThunk(
  'categories/fetchCategoryById',
  async (id: number | string, { rejectWithValue }) => {
    try {
      const response = await productService.getCategoryById(id)

      
return response.data
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } }

      return rejectWithValue(
        err.response?.data?.message || 'Failed to fetch category'
      )
    }
  }
)

export const categorySlice = createSlice({
  name: 'categories',
  initialState,
  reducers: {
    clearSelectedCategory: (state) => {
      state.selectedCategory = null
    }
  },
  extraReducers: (builder) => {
    builder

      // Fetch all categories
      .addCase(fetchCategories.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.loading = false
        state.categories = action.payload.categories
        state.pagination = action.payload.pagination
        state.lastFetchedAt = Date.now()
      })
      .addCase(fetchCategories.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string
      })

      // Fetch category by ID
      .addCase(fetchCategoryById.pending, (state) => {
        state.loadingDetail = true
        state.error = null
      })
      .addCase(fetchCategoryById.fulfilled, (state, action) => {
        state.loadingDetail = false
        state.selectedCategory = action.payload
      })
      .addCase(fetchCategoryById.rejected, (state, action) => {
        state.loadingDetail = false
        state.error = action.payload as string
      })
  }
})

export const { clearSelectedCategory } = categorySlice.actions

export default categorySlice.reducer
