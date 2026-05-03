import React from 'react'
import { useTranslations } from 'next-intl'

interface PaginationProps {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
}

type PaginationItem = number | 'ellipsis-left' | 'ellipsis-right'

const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange
}) => {
  const t = useTranslations('Pagination')

  if (totalPages <= 1) {
    return null
  }

  const safeCurrentPage = Math.min(Math.max(currentPage, 1), totalPages)

  const goToPage = (targetPage: number) => {
    const nextPage = Math.min(Math.max(targetPage, 1), totalPages)
    
    if (nextPage === safeCurrentPage) {
      return
    }

    onPageChange(nextPage)
  }

  const getPageItems = (): PaginationItem[] => {
    // Hien thi toi da 7 item: first, last, current +- 1 va 2 dau "..." neu can.
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_value, index) => index + 1)
    }

    if (safeCurrentPage <= 4) {
      return [1, 2, 3, 4, 5, 'ellipsis-right', totalPages]
    }

    if (safeCurrentPage >= totalPages - 3) {
      return [
        1,
        'ellipsis-left',
        totalPages - 4,
        totalPages - 3,
        totalPages - 2,
        totalPages - 1,
        totalPages
      ]
    }

    return [
      1,
      'ellipsis-left',
      safeCurrentPage - 1,
      safeCurrentPage,
      safeCurrentPage + 1,
      'ellipsis-right',
      totalPages
    ]
  }

  const pageItems = getPageItems()

  return (
    <div className='bg-white shadow-1 rounded-md p-2'>
      <ul className='flex flex-wrap items-center gap-2'>
        <li>
          <button
            onClick={() => goToPage(safeCurrentPage - 1)}
            disabled={safeCurrentPage === 1}
            aria-label={t('prevPage')}
            className='flex items-center justify-center w-8 h-9 ease-out duration-200 rounded-[3px] hover:text-white hover:bg-blue disabled:text-gray-4 disabled:hover:bg-transparent disabled:hover:text-gray-4 disabled:cursor-not-allowed'
          >
            <svg
              className='fill-current'
              width='18'
              height='18'
              viewBox='0 0 18 18'
              fill='none'
              xmlns='http://www.w3.org/2000/svg'
            >
              <path
                d='M12.1782 16.1156C12.0095 16.1156 11.8407 16.0594 11.7282 15.9187L5.37197 9.45C5.11885 9.19687 5.11885 8.80312 5.37197 8.55L11.7282 2.08125C11.9813 1.82812 12.3751 1.82812 12.6282 2.08125C12.8813 2.33437 12.8813 2.72812 12.6282 2.98125L6.72197 9L12.6563 15.0187C12.9095 15.2719 12.9095 15.6656 12.6563 15.9187C12.4876 16.0312 12.347 16.1156 12.1782 16.1156Z'
                fill=''
              />
            </svg>
          </button>
        </li>

        {pageItems.map((item, index) => {
          if (item === 'ellipsis-left' || item === 'ellipsis-right') {
            return (
              <li
                key={`${item}-${index}`}
                className='flex items-center justify-center py-1.5 px-2 text-dark-4'
                aria-hidden='true'
              >
                ...
              </li>
            )
          }

          const isActive = safeCurrentPage === item

          return (
            <li key={item}>
              <button
                onClick={() => goToPage(item)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center justify-center py-1.5 px-3.5 duration-200 rounded-[3px] ${
                  isActive ? 'bg-blue text-white' : 'hover:text-white hover:bg-blue text-dark'
                }`}
              >
                {item}
              </button>
            </li>
          )
        })}

        <li>
          <button
            onClick={() => goToPage(safeCurrentPage + 1)}
            disabled={safeCurrentPage === totalPages}
            aria-label={t('nextPage')}
            className='flex items-center justify-center w-8 h-9 ease-out duration-200 rounded-[3px] hover:text-white hover:bg-blue disabled:text-gray-4 disabled:hover:bg-transparent disabled:hover:text-gray-4 disabled:cursor-not-allowed'
          >
            <svg
              className='fill-current'
              width='18'
              height='18'
              viewBox='0 0 18 18'
              fill='none'
              xmlns='http://www.w3.org/2000/svg'
            >
              <path
                d='M5.82197 16.1156C5.65322 16.1156 5.5126 16.0594 5.37197 15.9469C5.11885 15.6937 5.11885 15.3 5.37197 15.0469L11.2782 9L5.37197 2.98125C5.11885 2.72812 5.11885 2.33437 5.37197 2.08125C5.6251 1.82812 6.01885 1.82812 6.27197 2.08125L12.6282 8.55C12.8813 8.80312 12.8813 9.19687 12.6282 9.45L6.27197 15.9187C6.15947 16.0312 5.99072 16.1156 5.82197 16.1156Z'
                fill=''
              />
            </svg>
          </button>
        </li>
      </ul>
    </div>
  )
}

export default Pagination
