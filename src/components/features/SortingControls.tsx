import React, { useState, useRef, useEffect } from 'react'
import { 
  ChevronDownIcon,
  Bars3BottomLeftIcon,
  Bars3Icon,
  Squares2X2Icon
} from '@heroicons/react/24/outline'
import { useProductStore } from '../../stores'

interface SortOption {
  value: string
  label: string
  sortBy: string
  sortOrder: 'asc' | 'desc'
}

interface SortingControlsProps {
  showViewToggle?: boolean
  currentView?: 'grid' | 'list'
  onViewChange?: (view: 'grid' | 'list') => void
  className?: string
}

const sortOptions: SortOption[] = [
  {
    value: 'newest',
    label: 'Más recientes',
    sortBy: 'created_at',
    sortOrder: 'desc'
  },
  {
    value: 'price-low',
    label: 'Precio: menor a mayor',
    sortBy: 'price_cents',
    sortOrder: 'asc'
  },
  {
    value: 'price-high',
    label: 'Precio: mayor a menor',
    sortBy: 'price_cents',
    sortOrder: 'desc'
  },
  {
    value: 'name-asc',
    label: 'Nombre: A-Z',
    sortBy: 'name',
    sortOrder: 'asc'
  },
  {
    value: 'featured',
    label: 'Destacados',
    sortBy: 'is_featured',
    sortOrder: 'desc'
  },
  {
    value: 'brand',
    label: 'Por marca',
    sortBy: 'brand_id',
    sortOrder: 'asc'
  }
]

export const SortingControls: React.FC<SortingControlsProps> = ({
  showViewToggle = true,
  currentView = 'grid',
  onViewChange,
  className = ''
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  
  const { sortBy, sortOrder, setSorting, totalProducts } = useProductStore()

  // Find current sort option
  const currentSortOption = sortOptions.find(
    option => option.sortBy === sortBy && option.sortOrder === sortOrder
  ) || sortOptions[0]

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSortChange = (option: SortOption) => {
    setSorting(option.sortBy, option.sortOrder)
    setIsOpen(false)
  }

  const formatProductCount = (count: number) => {
    return new Intl.NumberFormat('es-CO').format(count)
  }

  return (
    <div className={`flex items-center justify-between gap-4 ${className}`}>
      {/* Product count */}
      <div className="text-sm text-gray-600">
        {totalProducts > 0 && (
          <span>
            {formatProductCount(totalProducts)} producto{totalProducts !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      <div className="flex items-center gap-4">
        {/* View toggle */}
        {showViewToggle && onViewChange && (
          <div className="hidden sm:flex items-center border border-gray-300 rounded-lg p-1">
            <button
              onClick={() => onViewChange('grid')}
              className={`
                p-2 rounded transition-colors
                ${currentView === 'grid' 
                  ? 'bg-blue-600 text-white' 
                  : 'text-gray-400 hover:text-gray-600'
                }
              `}
              title="Vista en cuadrícula"
            >
              <Squares2X2Icon className="w-4 h-4" />
            </button>
            <button
              onClick={() => onViewChange('list')}
              className={`
                p-2 rounded transition-colors
                ${currentView === 'list' 
                  ? 'bg-blue-600 text-white' 
                  : 'text-gray-400 hover:text-gray-600'
                }
              `}
              title="Vista en lista"
            >
              <Bars3Icon className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Sort dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:border-gray-400 transition-colors bg-white"
          >
            <Bars3BottomLeftIcon className="w-4 h-4 text-gray-400" />
            <span className="text-sm font-medium text-gray-700 hidden sm:inline">
              {currentSortOption.label}
            </span>
            <span className="text-sm font-medium text-gray-700 sm:hidden">
              Ordenar
            </span>
            <ChevronDownIcon 
              className={`w-4 h-4 text-gray-400 transition-transform ${
                isOpen ? 'rotate-180' : ''
              }`} 
            />
          </button>

          {/* Dropdown menu */}
          {isOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
              <div className="py-1">
                {sortOptions.map((option) => (
                  <button
                    key={option.value}
                    onClick={() => handleSortChange(option)}
                    className={`
                      w-full text-left px-4 py-2 text-sm transition-colors
                      ${option.value === currentSortOption.value
                        ? 'bg-blue-50 text-blue-700 font-medium'
                        : 'text-gray-700 hover:bg-gray-50'
                      }
                    `}
                  >
                    {option.label}
                    {option.value === currentSortOption.value && (
                      <span className="float-right text-blue-600">✓</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}