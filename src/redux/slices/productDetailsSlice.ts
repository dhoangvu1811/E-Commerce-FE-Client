import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'

import { productService } from '@/services'
import type { Product } from '@/types/product.type'

interface ProductDetailsState {
  item: Product | null
  loading: boolean
  error: string | null
}

const initialState: ProductDetailsState = {
  item: null,
  loading: false,
  error: null
}

export const fetchProductDetails = createAsyncThunk(
  'productDetails/fetchProductDetails',
  async (identifier: number | string, { rejectWithValue }) => {
    try {
      const data = await productService.getById(identifier)

      return data.data
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch product details'

      return rejectWithValue(message)
    }
  }
)

export const productDetailsSlice = createSlice({
  name: 'productDetails',
  initialState,
  reducers: {
    setProductDetails: (state, action) => {
      state.item = action.payload
    }
  },
  extraReducers: builder => {
    builder
      .addCase(fetchProductDetails.pending, state => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchProductDetails.fulfilled, (state, action) => {
        state.loading = false
        state.item = action.payload
      })
      .addCase(fetchProductDetails.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string
      })
  }
})

export const { setProductDetails } = productDetailsSlice.actions
export default productDetailsSlice.reducer
