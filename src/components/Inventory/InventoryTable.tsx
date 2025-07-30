import React from 'react'
import {
  ArrowUpIcon,
  ArrowDownIcon,
  PhotoIcon,
  BuildingStorefrontIcon
} from '@heroicons/react/24/outline'
import type { InventoryItem, SortConfig, PaginationConfig } from '../../types/inventory'
import { 
  formatCurrency, 
  formatDate, 
  getStatusColor, 
  getStatusText 
} from '../../utils/inventoryUtils'
import InventoryTableRow from './InventoryTableRow'
import TablePagination from './TablePagination'

interface InventoryTableProps {
  items: InventoryItem[]
  sortConfig: SortConfig
  onSort: (field: SortConfig['field']) => void
  pagination: PaginationConfig
  onPageChange: (page: number) => void
}

const InventoryTable: React.FC<InventoryTableProps> = ({
  items,
  sortConfig,
  onSort,
  pagination,
  onPageChange
}) => {
  const getSortIcon = (field: SortConfig['field']) => {
    if (sortConfig.field !== field) return null
    
    return sortConfig.direction === 'asc' ? (
      <ArrowUpIcon className="h-4 w-4" />
    ) : (
      <ArrowDownIcon className="h-4 w-4" />
    )
  }

  const SortableHeader: React.FC<{
    field: SortConfig['field']
    children: React.ReactNode
    className?: string
  }> = ({ field, children, className = "" }) => (
    <th 
      className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 ${className}`}
      onClick={() => onSort(field)}
    >
      <div className="flex items-center space-x-1">
        <span>{children}</span>
        {getSortIcon(field)}
      </div>
    </th>
  )

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Producto
              </th>
              <SortableHeader field="currentStock">
                Stock Actual
              </SortableHeader>
              <SortableHeader field="availableStock">
                Disponible
              </SortableHeader>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Min/Max
              </th>
              <SortableHeader field="totalValue">
                Valor Total
              </SortableHeader>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Proveedor
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Estado
              </th>
              <SortableHeader field="lastRestocked">
                Última Reposición
              </SortableHeader>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {items.map((item) => (
              <InventoryTableRow key={item.id} item={item} />
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <TablePagination
          pagination={pagination}
          onPageChange={onPageChange}
        />
      )}
    </div>
  )
}

export default React.memo(InventoryTable)