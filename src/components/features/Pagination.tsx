import React from 'react'
import { 
  ChevronLeftIcon, 
  ChevronRightIcon,
  EllipsisHorizontalIcon
} from '@heroicons/react/24/outline'
import { useProductStore } from '../../stores'

interface PaginationProps {
  className?: string
  showInfo?: boolean
  size?: 'sm' | 'md' | 'lg'
}

export const Pagination: React.FC<PaginationProps> = ({
  className = '',
  showInfo = true,
  size = 'md'
}) => {
  const {
    currentPage,
    totalPages,
    totalProducts,
    products,
    setPage,
    isLoading
  } = useProductStore()

  const getSizeClasses = () => {
    switch (size) {
      case 'sm':
        return {
          button: 'px-2 py-1 text-sm',
          icon: 'w-4 h-4'
        }
      case 'lg':
        return {
          button: 'px-4 py-3 text-lg',
          icon: 'w-6 h-6'
        }
      default:
        return {
          button: 'px-3 py-2 text-base',
          icon: 'w-5 h-5'
        }
    }
  }

  const sizeClasses = getSizeClasses()

  // Don't render if there's only one page or no products
  if (totalPages <= 1) return null

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages && page !== currentPage && !isLoading) {
      setPage(page)
      // Scroll to top of page
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const generatePageNumbers = () => {
    const pages: (number | 'ellipsis')[] = []
    const showEllipsis = totalPages > 7

    if (!showEllipsis) {
      // Show all pages if total is 7 or less
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i)
      }
    } else {
      // Always show first page
      pages.push(1)

      if (currentPage > 4) {
        pages.push('ellipsis')
      }

      // Show pages around current page
      const start = Math.max(2, currentPage - 1)
      const end = Math.min(totalPages - 1, currentPage + 1)

      for (let i = start; i <= end; i++) {
        pages.push(i)
      }

      if (currentPage < totalPages - 3) {
        pages.push('ellipsis')
      }

      // Always show last page if there are more than 1 page
      if (totalPages > 1) {
        pages.push(totalPages)
      }
    }

    return pages
  }

  const pageNumbers = generatePageNumbers()
  const itemsPerPage = 20 // This should match PRODUCTS_PER_PAGE from store
  const startItem = (currentPage - 1) * itemsPerPage + 1
  const endItem = Math.min(currentPage * itemsPerPage, totalProducts)

  return (
    <div className={`flex flex-col sm:flex-row items-center justify-between gap-4 ${className}`}>
      {/* Results info */}
      {showInfo && (
        <div className="text-sm text-gray-700 order-2 sm:order-1">
          Mostrando{' '}
          <span className="font-medium">{startItem.toLocaleString('es-CO')}</span>
          {' '}-{' '}
          <span className="font-medium">{endItem.toLocaleString('es-CO')}</span>
          {' '}de{' '}
          <span className="font-medium">{totalProducts.toLocaleString('es-CO')}</span>
          {' '}productos
        </div>
      )}

      {/* Pagination controls */}
      <nav className="flex items-center gap-1 order-1 sm:order-2" aria-label="Paginación">
        {/* Previous button */}
        <button
          onClick={() => handlePageChange(currentPage - 1)}
          disabled={currentPage === 1 || isLoading}
          className={`
            ${sizeClasses.button} border border-gray-300 rounded-l-md
            flex items-center justify-center font-medium transition-colors
            ${currentPage === 1 || isLoading
              ? 'bg-white text-gray-400 cursor-not-allowed'
              : 'bg-white text-gray-500 hover:bg-gray-50 hover:text-gray-700'
            }
          `}
          aria-label="Página anterior"
        >
          <ChevronLeftIcon className={sizeClasses.icon} />
        </button>

        {/* Page numbers */}
        <div className="flex">
          {pageNumbers.map((page, index) => {
            if (page === 'ellipsis') {
              return (
                <span
                  key={`ellipsis-${index}`}
                  className={`
                    ${sizeClasses.button} border-t border-b border-gray-300
                    flex items-center justify-center text-gray-500 bg-white
                  `}
                >
                  <EllipsisHorizontalIcon className={sizeClasses.icon} />
                </span>
              )
            }

            const isCurrentPage = page === currentPage

            return (
              <button
                key={page}
                onClick={() => handlePageChange(page)}
                disabled={isLoading}
                className={`
                  ${sizeClasses.button} border-t border-b border-gray-300
                  flex items-center justify-center font-medium transition-colors
                  ${isCurrentPage
                    ? 'bg-blue-600 text-white border-blue-600 z-10 relative'
                    : isLoading
                    ? 'bg-white text-gray-400 cursor-not-allowed'
                    : 'bg-white text-gray-500 hover:bg-gray-50 hover:text-gray-700'
                  }
                `}
                aria-label={`Ir a la página ${page}`}
                aria-current={isCurrentPage ? 'page' : undefined}
              >
                {page}
              </button>
            )
          })}
        </div>

        {/* Next button */}
        <button
          onClick={() => handlePageChange(currentPage + 1)}
          disabled={currentPage === totalPages || isLoading}
          className={`
            ${sizeClasses.button} border border-gray-300 rounded-r-md
            flex items-center justify-center font-medium transition-colors
            ${currentPage === totalPages || isLoading
              ? 'bg-white text-gray-400 cursor-not-allowed'
              : 'bg-white text-gray-500 hover:bg-gray-50 hover:text-gray-700'
            }
          `}
          aria-label="Página siguiente"
        >
          <ChevronRightIcon className={sizeClasses.icon} />
        </button>
      </nav>
    </div>
  )
}

// Mobile-optimized pagination for smaller screens
export const MobilePagination: React.FC<PaginationProps> = ({ className = '' }) => {
  const { currentPage, totalPages, setPage, isLoading } = useProductStore()

  if (totalPages <= 1) return null

  return (
    <div className={`flex items-center justify-between ${className}`}>
      <button
        onClick={() => setPage(currentPage - 1)}
        disabled={currentPage === 1 || isLoading}
        className={`
          flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md
          ${currentPage === 1 || isLoading
            ? 'text-gray-400 cursor-not-allowed'
            : 'text-gray-700 hover:text-gray-900'
          }
        `}
      >
        <ChevronLeftIcon className="w-4 h-4" />
        Anterior
      </button>

      <span className="text-sm text-gray-700">
        Página {currentPage} de {totalPages}
      </span>

      <button
        onClick={() => setPage(currentPage + 1)}
        disabled={currentPage === totalPages || isLoading}
        className={`
          flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md
          ${currentPage === totalPages || isLoading
            ? 'text-gray-400 cursor-not-allowed'
            : 'text-gray-700 hover:text-gray-900'
          }
        `}
      >
        Siguiente
        <ChevronRightIcon className="w-4 h-4" />
      </button>
    </div>
  )
}