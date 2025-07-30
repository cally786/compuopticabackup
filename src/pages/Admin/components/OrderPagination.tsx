// Order Pagination Component
// Handles pagination controls for order list

import React from 'react'
import { getPaginationInfo } from '../utils/OrderUtils'

interface OrderPaginationProps {
  currentPage: number
  totalItems: number
  itemsPerPage: number
  onPageChange: (page: number) => void
  showItemsInfo?: boolean
}

export const OrderPagination: React.FC<OrderPaginationProps> = ({
  currentPage,
  totalItems,
  itemsPerPage,
  onPageChange,
  showItemsInfo = true
}) => {
  const paginationInfo = getPaginationInfo(currentPage, totalItems, itemsPerPage)
  
  if (paginationInfo.totalPages <= 1) {
    return null
  }

  const generatePageNumbers = () => {
    const pages: (number | string)[] = []
    const maxVisiblePages = 5
    
    if (paginationInfo.totalPages <= maxVisiblePages) {
      // Show all pages if total pages is less than max visible
      for (let i = 1; i <= paginationInfo.totalPages; i++) {
        pages.push(i)
      }
    } else {
      // Complex pagination logic for many pages
      if (currentPage <= 3) {
        // Near the beginning
        pages.push(1, 2, 3, 4, '...', paginationInfo.totalPages)
      } else if (currentPage >= paginationInfo.totalPages - 2) {
        // Near the end
        pages.push(1, '...', paginationInfo.totalPages - 3, paginationInfo.totalPages - 2, paginationInfo.totalPages - 1, paginationInfo.totalPages)
      } else {
        // In the middle
        pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', paginationInfo.totalPages)
      }
    }
    
    return pages
  }

  const pageNumbers = generatePageNumbers()

  return (
    <div className="bg-white px-6 py-3 border-t border-gray-200 flex items-center justify-between">
      {/* Items Info */}
      {showItemsInfo && (
        <div className="text-sm text-gray-700">
          Mostrando {paginationInfo.startIndex + 1} a {Math.min(paginationInfo.endIndex, totalItems)} de {totalItems} pedidos
        </div>
      )}

      {/* Pagination Controls */}
      <div className="flex items-center space-x-1">
        {/* Previous Button */}
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={!paginationInfo.hasPrevPage}
          className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          Anterior
        </button>

        {/* Page Numbers */}
        {pageNumbers.map((page, index) => {
          if (page === '...') {
            return (
              <span key={`ellipsis-${index}`} className="px-3 py-2 text-sm text-gray-500">
                ...
              </span>
            )
          }

          const pageNumber = page as number
          const isCurrentPage = pageNumber === currentPage

          return (
            <button
              key={pageNumber}
              onClick={() => onPageChange(pageNumber)}
              className={`px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                isCurrentPage
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-500 bg-white border border-gray-300 hover:bg-gray-50'
              }`}
            >
              {pageNumber}
            </button>
          )
        })}

        {/* Next Button */}
        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={!paginationInfo.hasNextPage}
          className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          Siguiente
        </button>
      </div>
    </div>
  )
}

// Compact pagination for mobile views
interface CompactOrderPaginationProps {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
}

export const CompactOrderPagination: React.FC<CompactOrderPaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange
}) => {
  if (totalPages <= 1) return null

  return (
    <div className="flex items-center justify-between px-4 py-3 bg-white border-t border-gray-200">
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Anterior
      </button>
      
      <span className="text-sm text-gray-700">
        Página {currentPage} de {totalPages}
      </span>
      
      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Siguiente
      </button>
    </div>
  )
}