'use client'
import React, { useEffect, useMemo, useState } from 'react'

import { useSearchParams } from 'next/navigation'

import { useForm } from 'react-hook-form'

import Breadcrumb from '../Common/Breadcrumb'
import PriceDropdown from './PriceDropdown'
import SingleGridItem from '../Shop/SingleGridItem'
import SingleListItem from '../Shop/SingleListItem'
import { useAppDispatch, useAppSelector } from '@/redux/store'
import { fetchProducts } from '@/redux/slices/productsSlice'
import { fetchCategories } from '@/redux/slices/categorySlice'
import type { Category, ProductFilters } from '@/types/product.type'

import PreLoader from '../Common/PreLoader'
import Pagination from '../Common/Pagination'
import { useTranslations } from 'next-intl'

type ShopFilterForm = {
  search: string
  categoryId: string
  sort: NonNullable<ProductFilters['sort']>
}

// Will translate inside component
const sortOptionsKeys = [
  { labelKey: 'sortNewest', value: 'newest' },
  { labelKey: 'sortPriceAsc', value: 'price_asc' },
  { labelKey: 'sortPriceDesc', value: 'price_desc' },
  { labelKey: 'sortNameAsc', value: 'name_asc' },
  { labelKey: 'sortNameDesc', value: 'name_desc' },
  { labelKey: 'sortRating', value: 'rating' }
] as const;

const PAGE_SIZE = 9

const ShopWithSidebar = () => {
  const searchParams = useSearchParams()
  const focusParam = searchParams.get('focus')
  const categoryIdParam = searchParams.get('categoryId')
  const searchParam = searchParams.get('search')

  const t = useTranslations('ShopPage')
  const dispatch = useAppDispatch()

  const { products, loading, pagination } = useAppSelector(state => state.productsReducer)
  const { categories } = useAppSelector(state => state.categoriesReducer)

  const [productStyle, setProductStyle] = useState<'grid' | 'list'>('grid')
  const [productSidebar, setProductSidebar] = useState(false)
  const [page, setPage] = useState(1)
  const [priceRange, setPriceRange] = useState<{ min: number; max: number } | undefined>(undefined)
  const [resetKey, setResetKey] = useState(0)
  const [debouncedPriceRange, setDebouncedPriceRange] = useState(priceRange)
  const [debouncedSearch, setDebouncedSearch] = useState((searchParam || '').trim())
  const [hasRequestedProducts, setHasRequestedProducts] = useState(false)

  const { register, watch, setValue } = useForm<ShopFilterForm>({
    defaultValues: {
      search: searchParam || '',
      categoryId: categoryIdParam || '',
      sort: 'newest'
    }
  })

  const searchInputRef = React.useRef<HTMLInputElement | null>(null)
  const { ref, ...searchRegister } = register('search')

  useEffect(() => {
    if (focusParam === 'true' && searchInputRef.current) {
      searchInputRef.current.focus()
    }
  }, [focusParam])

  const watchedSearch = watch('search')
  const watchedCategoryId = watch('categoryId')
  const watchedSort = watch('sort')

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedPriceRange(priceRange)
    }, 500)

    return () => window.clearTimeout(timer)
  }, [priceRange])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch((watchedSearch || '').trim())
    }, 350)

    return () => window.clearTimeout(timer)
  }, [watchedSearch])

  useEffect(() => {
    setValue('categoryId', categoryIdParam || '')
    setValue('search', searchParam || '')
  }, [categoryIdParam, searchParam, setValue])

  const selectedCategory = useMemo(() => {
    if (!watchedCategoryId) return null

    return categories.find((cat: Category) => String(cat.id) === watchedCategoryId) || null
  }, [categories, watchedCategoryId])

  const hasSearchFilter = Boolean((watchedSearch || '').trim())
  const hasCategoryFilter = Boolean(watchedCategoryId)
  const hasPriceFilter = Boolean(debouncedPriceRange)
  const activeFilterCount = Number(hasSearchFilter) + Number(hasCategoryFilter) + Number(hasPriceFilter)

  useEffect(() => {
    setPage(1)
  }, [watchedCategoryId, watchedSort, debouncedSearch, debouncedPriceRange])

  useEffect(() => {
    dispatch(fetchCategories(undefined))
  }, [dispatch])

  useEffect(() => {
    setHasRequestedProducts(true)
    dispatch(
      fetchProducts({
        page,
        itemsPerPage: PAGE_SIZE,
        categoryId: watchedCategoryId || undefined,
        sort: watchedSort || 'newest',
        search: debouncedSearch || undefined,
        minPrice: debouncedPriceRange?.min,
        maxPrice: debouncedPriceRange?.max
      })
    )
  }, [dispatch, page, watchedCategoryId, watchedSort, debouncedSearch, debouncedPriceRange])

  const openSidebar = () => setProductSidebar(true)
  const closeSidebar = () => setProductSidebar(false)

  const clearPriceFilter = () => {
    setPriceRange(undefined)
    setResetKey(prev => prev + 1)
  }

  const clearAllFilters = () => {
    setValue('search', '')
    setValue('categoryId', '')
    setValue('sort', 'newest')
    clearPriceFilter()
  }

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null

      if (target && !target.closest('.sidebar-content')) {
        closeSidebar()
      }
    }

    if (productSidebar) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [productSidebar])

  useEffect(() => {
    if (!productSidebar) return
    if (window.innerWidth >= 1280) return

    const originalOverflow = document.body.style.overflow

    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = originalOverflow
    }
  }, [productSidebar])

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeSidebar()
      }
    }

    if (productSidebar) {
      window.addEventListener('keydown', handleEscape)
    }

    return () => {
      window.removeEventListener('keydown', handleEscape)
    }
  }, [productSidebar])

  const formatPrice = (value: number) => value.toLocaleString('vi-VN')

  return (
    <>
      <Breadcrumb title={t('title')} pages={[t('title')]} />

      {!productSidebar && (
        <button
          type='button'
          onClick={openSidebar}
          aria-label='Open filters'
          className='xl:hidden fixed bottom-5 left-4 sm:left-8 z-[998] inline-flex items-center gap-2 justify-center h-10 px-4 rounded-full bg-blue text-white shadow-1 hover:bg-blue-dark ease-out duration-200'
        >
          <span>{t('filters')}</span>
          {activeFilterCount > 0 && (
            <span className='inline-flex h-5 min-w-5 px-1 items-center justify-center rounded-full bg-white text-blue text-xs font-medium'>
              {activeFilterCount}
            </span>
          )}
        </button>
      )}

      <section className='overflow-hidden relative pb-20 pt-5 lg:pt-20 xl:pt-28 bg-[#f3f4f6]'>
        <div className='max-w-[1170px] w-full mx-auto px-4 sm:px-8 xl:px-0'>
          <div className='flex flex-col xl:flex-row gap-7.5'>
            {productSidebar && (
              <div className='fixed inset-0 bg-dark/50 z-[9998] xl:hidden' onClick={closeSidebar} aria-hidden='true' />
            )}

            <aside
              className={`sidebar-content fixed inset-y-0 left-0 z-[9999] w-full max-w-[340px] bg-white p-5 overflow-y-auto ease-out duration-300 xl:static xl:z-10 xl:max-w-[290px] xl:rounded-2xl xl:border xl:border-gray-3 xl:shadow-1 xl:self-start xl:translate-x-0 ${
                productSidebar ? 'translate-x-0' : '-translate-x-full xl:translate-x-0'
              }`}
            >
              <div className='flex items-start justify-between border-b border-gray-3 pb-4'>
                <div>
                  <p className='text-[11px] uppercase tracking-[0.18em] text-dark-4'>{t('smartFilters')}</p>
                  <h3 className='font-medium text-dark text-lg'>{t('refineResults')}</h3>
                </div>

                <button
                  onClick={closeSidebar}
                  type='button'
                  aria-label='Close filters'
                  className='xl:hidden inline-flex items-center justify-center h-8 px-3 rounded-md bg-gray-1 text-dark hover:bg-gray-2 ease-out duration-200'
                >
                  {t('close')}
                </button>
              </div>

              <div className='mt-5 rounded-xl border border-gray-3 p-4'>
                <div className='flex items-center justify-between'>
                  <p className='font-medium text-dark'>{t('activeFilters')}</p>
                  <span className='inline-flex h-6 min-w-6 px-2 items-center justify-center rounded-full bg-blue/10 text-blue text-xs font-medium'>
                    {activeFilterCount}
                  </span>
                </div>

                <button
                  type='button'
                  onClick={clearAllFilters}
                  className='mt-3 text-sm text-blue hover:text-blue-dark ease-out duration-200'
                >
                  {t('clearAllFilters')}
                </button>
              </div>

              <div className='mt-5 rounded-xl border border-gray-3 p-4'>
                <h3 className='mb-3 font-medium text-dark'>{t('categories')}</h3>

                <div className='flex flex-col gap-2.5'>
                  <label className='cursor-pointer'>
                    <input type='radio' value='' {...register('categoryId')} className='sr-only' />
                    <div
                      className={`rounded-lg border px-3 py-2.5 flex items-center justify-between ease-out duration-200 ${
                        watchedCategoryId === ''
                          ? 'border-blue bg-blue/5 text-blue'
                          : 'border-gray-3 text-dark hover:border-blue/50'
                      }`}
                    >
                      <span>{t('allCategories')}</span>
                    </div>
                  </label>

                  {categories.map((cat: Category) => {
                    const isActive = watchedCategoryId === String(cat.id)

                    return (
                      <label key={cat.id} className='cursor-pointer'>
                        <input type='radio' value={String(cat.id)} {...register('categoryId')} className='sr-only' />
                        <div
                          className={`rounded-lg border px-3 py-2.5 flex items-center justify-between ease-out duration-200 ${
                            isActive
                              ? 'border-blue bg-blue/5 text-blue'
                              : 'border-gray-3 text-dark hover:border-blue/50'
                          }`}
                        >
                          <span>{cat.name}</span>
                          {typeof cat._count?.products === 'number' && (
                            <span className='text-xs rounded-full bg-gray-1 px-2 py-0.5'>{cat._count.products}</span>
                          )}
                        </div>
                      </label>
                    )
                  })}
                </div>
              </div>

              <div className='mt-5'>
                <PriceDropdown key={resetKey} onChange={val => setPriceRange(val)} />
              </div>

              <div className='xl:hidden sticky bottom-0 -mx-5 mt-6 border-t border-gray-3 bg-white px-5 pt-4 pb-2'>
                <button
                  type='button'
                  onClick={closeSidebar}
                  className='w-full inline-flex items-center justify-center h-10 rounded-md bg-blue text-white hover:bg-blue-dark ease-out duration-200'
                >
                  {t('showProducts', { count: pagination.totalItems || products.length })}
                </button>
              </div>
            </aside>

            <div className='xl:max-w-[870px] w-full'>
              <div className='rounded-2xl border border-gray-3 bg-white shadow-1 p-4 sm:p-5 mb-6'>
                <div className='flex flex-col gap-4'>
                  <div className='flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3'>
                    <div className='flex flex-wrap items-center gap-2.5'>
                      <span className='inline-flex items-center rounded-full bg-gray-1 px-3 py-1.5 text-sm text-dark'>
                        {loading
                          ? t('updatingProducts')
                          : t('showingProducts', { count: products.length, total: pagination.totalItems || products.length })}
                      </span>
                    </div>

                    <div className='flex items-center gap-2.5'>
                      <label htmlFor='sort-products' className='text-sm text-dark-4'>
                        {t('sortBy')}
                      </label>
                      <select
                        id='sort-products'
                        {...register('sort')}
                        className='h-9 px-3 rounded-md border border-gray-3 bg-gray-1 text-dark outline-none focus:ring-2 focus:ring-blue/20'
                      >
                        {sortOptionsKeys.map(opt => (
                          <option key={opt.value} value={opt.value}>
                            {t(opt.labelKey as any)}
                          </option>
                        ))}
                      </select>

                      <div className='flex items-center gap-2'>
                        <button
                          type='button'
                          onClick={() => setProductStyle('grid')}
                          className={`${
                            productStyle === 'grid'
                              ? 'bg-blue border-blue text-white'
                              : 'text-dark bg-gray-1 border-gray-3'
                          } flex items-center justify-center w-10.5 h-9 rounded-[5px] border ease-out duration-200 hover:bg-blue hover:border-blue hover:text-white`}
                        >
                          {t('grid')}
                        </button>

                        <button
                          type='button'
                          onClick={() => setProductStyle('list')}
                          className={`${
                            productStyle === 'list'
                              ? 'bg-blue border-blue text-white'
                              : 'text-dark bg-gray-1 border-gray-3'
                          } flex items-center justify-center w-10.5 h-9 rounded-[5px] border ease-out duration-200 hover:bg-blue hover:border-blue hover:text-white`}
                        >
                          {t('list')}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className='relative'>
                    <svg
                      className='absolute left-3.5 top-1/2 -translate-y-1/2 text-dark-4'
                      width='18'
                      height='18'
                      viewBox='0 0 24 24'
                      fill='none'
                      xmlns='http://www.w3.org/2000/svg'
                    >
                      <path
                        d='M21 21L16.65 16.65M19 11C19 15.4183 15.4183 19 11 19C6.58172 19 3 15.4183 3 11C3 6.58172 6.58172 3 11 3C15.4183 3 19 6.58172 19 11Z'
                        stroke='currentColor'
                        strokeWidth='1.8'
                        strokeLinecap='round'
                        strokeLinejoin='round'
                      />
                    </svg>
                    <input
                      type='text'
                      {...searchRegister}
                      ref={(e) => {
                        ref(e)
                        searchInputRef.current = e
                      }}
                      placeholder={t('searchPlaceholder')}
                      className='w-full h-11 rounded-md border border-gray-3 bg-gray-1 pl-10 pr-4 outline-none duration-200 focus:border-transparent focus:shadow-input focus:ring-2 focus:ring-blue/20'
                    />
                  </div>

                  {activeFilterCount > 0 && (
                    <div className='flex flex-wrap items-center gap-2'>
                      {hasSearchFilter && (
                        <button
                          type='button'
                          onClick={() => setValue('search', '')}
                          className='inline-flex items-center gap-1 rounded-full border border-gray-3 bg-white px-3 py-1.5 text-sm text-dark hover:border-blue hover:text-blue ease-out duration-200'
                        >
                          {t('searchLabel', { value: watchedSearch.trim() })}
                          <span aria-hidden='true'>x</span>
                        </button>
                      )}

                      {hasCategoryFilter && selectedCategory && (
                        <button
                          type='button'
                          onClick={() => setValue('categoryId', '')}
                          className='inline-flex items-center gap-1 rounded-full border border-gray-3 bg-white px-3 py-1.5 text-sm text-dark hover:border-blue hover:text-blue ease-out duration-200'
                        >
                          {t('categoryLabel', { value: selectedCategory.name })}
                          <span aria-hidden='true'>x</span>
                        </button>
                      )}

                      {hasPriceFilter && debouncedPriceRange && (
                        <button
                          type='button'
                          onClick={clearPriceFilter}
                          className='inline-flex items-center gap-1 rounded-full border border-gray-3 bg-white px-3 py-1.5 text-sm text-dark hover:border-blue hover:text-blue ease-out duration-200'
                        >
                          {t('priceLabel', { min: formatPrice(debouncedPriceRange.min), max: formatPrice(debouncedPriceRange.max) })}
                          <span aria-hidden='true'>x</span>
                        </button>
                      )}

                      <button
                        type='button'
                        onClick={clearAllFilters}
                        className='inline-flex items-center rounded-full px-3 py-1.5 text-sm text-blue hover:text-blue-dark ease-out duration-200'
                      >
                        {t('resetAll')}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {!hasRequestedProducts || (products.length === 0 && loading) ? (
                <PreLoader fullScreen={false} className='rounded-xl border border-gray-3 bg-white' />
              ) : products.length === 0 ? (
                <div className='rounded-xl border border-dashed border-gray-3 bg-white p-10 text-center text-dark-4'>
                  {t('noProductsFound')}
                </div>
              ) : (
                <div className='relative'>
                  <div
                    className={`${
                      productStyle === 'grid'
                        ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7.5 gap-y-9'
                        : 'flex flex-col gap-7.5'
                    }`}
                  >
                    {products.map(item =>
                      productStyle === 'grid' ? (
                        <SingleGridItem item={item} key={item.id} />
                      ) : (
                        <SingleListItem item={item} key={item.id} />
                      )
                    )}
                  </div>

                  {loading && (
                    <div className='pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl bg-white/60 backdrop-blur-[1px]'>
                      <div className='h-10 w-10 animate-spin rounded-full border-4 border-solid border-blue border-t-transparent'></div>
                    </div>
                  )}
                </div>
              )}

              <div className='flex justify-center mt-15'>
                <Pagination
                  currentPage={page}
                  totalPages={pagination.totalPages}
                  onPageChange={nextPage => setPage(nextPage)}
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

export default ShopWithSidebar
