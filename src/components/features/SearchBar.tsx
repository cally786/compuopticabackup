import React, { useState, useRef, useEffect } from 'react'
import { 
  MagnifyingGlassIcon, 
  XMarkIcon,
  ClockIcon,
  TrendingUpIcon
} from '@heroicons/react/24/outline'
import { useProductStore } from '../../stores'
import { useNavigate } from 'react-router-dom'

interface SearchBarProps {
  placeholder?: string
  showSuggestions?: boolean
  className?: string
  size?: 'sm' | 'md' | 'lg'
  onSearch?: (query: string) => void
}

interface SearchSuggestion {
  id: string
  text: string
  type: 'recent' | 'popular' | 'suggestion'
  category?: string
}

export const SearchBar: React.FC<SearchBarProps> = ({
  placeholder = 'Buscar monturas, marcas, modelos...',
  showSuggestions = true,
  className = '',
  size = 'md',
  onSearch
}) => {
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([])
  const [recentSearches, setRecentSearches] = useState<string[]>([])
  
  const inputRef = useRef<HTMLInputElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  
  const { setSearchQuery, searchQuery } = useProductStore()

  // Popular searches (in a real app, this would come from analytics)
  const popularSearches = [
    'Ray-Ban',
    'Oakley',
    'Lentes de sol',
    'Monturas graduadas',
    'Aviador',
    'Cat eye',
    'Deportivas'
  ]

  useEffect(() => {
    // Load recent searches from localStorage
    const saved = localStorage.getItem('compuoptica-recent-searches')
    if (saved) {
      try {
        setRecentSearches(JSON.parse(saved))
      } catch (error) {
        console.error('Error loading recent searches:', error)
      }
    }
  }, [])

  useEffect(() => {
    // Set initial query from store
    setQuery(searchQuery)
  }, [searchQuery])

  useEffect(() => {
    // Generate suggestions based on query
    if (query.trim().length >= 2) {
      const filtered = popularSearches
        .filter(search => 
          search.toLowerCase().includes(query.toLowerCase())
        )
        .map(text => ({
          id: `suggestion-${text}`,
          text,
          type: 'suggestion' as const
        }))

      setSuggestions(filtered.slice(0, 5))
    } else {
      // Show recent and popular searches when no query
      const recent = recentSearches.slice(0, 3).map(text => ({
        id: `recent-${text}`,
        text,
        type: 'recent' as const
      }))

      const popular = popularSearches.slice(0, 5).map(text => ({
        id: `popular-${text}`,
        text,
        type: 'popular' as const
      }))

      setSuggestions([...recent, ...popular])
    }
  }, [query, recentSearches])

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        !inputRef.current?.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const getSizeClasses = () => {
    switch (size) {
      case 'sm':
        return 'px-3 py-2 text-sm'
      case 'lg':
        return 'px-4 py-4 text-lg'
      default:
        return 'px-4 py-3 text-base'
    }
  }

  const saveRecentSearch = (searchTerm: string) => {
    if (!searchTerm.trim()) return

    const updated = [
      searchTerm,
      ...recentSearches.filter(term => term !== searchTerm)
    ].slice(0, 10) // Keep last 10 searches

    setRecentSearches(updated)
    localStorage.setItem('compuoptica-recent-searches', JSON.stringify(updated))
  }

  const handleSearch = (searchTerm: string) => {
    const trimmedQuery = searchTerm.trim()
    
    if (trimmedQuery) {
      saveRecentSearch(trimmedQuery)
      setSearchQuery(trimmedQuery)
      
      if (onSearch) {
        onSearch(trimmedQuery)
      } else {
        // Navigate to catalog page if not already there
        if (window.location.pathname !== '/catalogo') {
          navigate(`/catalogo?q=${encodeURIComponent(trimmedQuery)}`)
        }
      }
    }
    
    setIsOpen(false)
    inputRef.current?.blur()
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setQuery(value)
    
    if (!isOpen && value.trim()) {
      setIsOpen(true)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleSearch(query)
    } else if (e.key === 'Escape') {
      setIsOpen(false)
      inputRef.current?.blur()
    }
  }

  const handleSuggestionClick = (suggestion: SearchSuggestion) => {
    setQuery(suggestion.text)
    handleSearch(suggestion.text)
  }

  const handleClearSearch = () => {
    setQuery('')
    setSearchQuery('')
    inputRef.current?.focus()
  }

  const clearRecentSearches = () => {
    setRecentSearches([])
    localStorage.removeItem('compuoptica-recent-searches')
  }

  return (
    <div className={`relative ${className}`}>
      {/* Search input */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
        </div>
        
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => showSuggestions && setIsOpen(true)}
          placeholder={placeholder}
          className={`
            block w-full pl-10 pr-10 border border-gray-300 rounded-lg
            focus:ring-2 focus:ring-blue-500 focus:border-blue-500
            transition-colors duration-200
            ${getSizeClasses()}
          `}
        />

        {/* Clear button */}
        {query && (
          <button
            onClick={handleClearSearch}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Suggestions dropdown */}
      {isOpen && showSuggestions && (
        <div
          ref={dropdownRef}
          className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-96 overflow-y-auto"
        >
          {suggestions.length > 0 ? (
            <>
              {/* Recent searches */}
              {suggestions.some(s => s.type === 'recent') && (
                <div className="p-3 border-b border-gray-100">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                      Búsquedas recientes
                    </h4>
                    <button
                      onClick={clearRecentSearches}
                      className="text-xs text-blue-600 hover:text-blue-700"
                    >
                      Limpiar
                    </button>
                  </div>
                  <div className="space-y-1">
                    {suggestions
                      .filter(s => s.type === 'recent')
                      .map((suggestion) => (
                        <button
                          key={suggestion.id}
                          onClick={() => handleSuggestionClick(suggestion)}
                          className="flex items-center gap-3 w-full text-left px-2 py-2 rounded hover:bg-gray-50 transition-colors"
                        >
                          <ClockIcon className="w-4 h-4 text-gray-400 flex-shrink-0" />
                          <span className="text-sm text-gray-700">{suggestion.text}</span>
                        </button>
                      ))}
                  </div>
                </div>
              )}

              {/* Popular/Suggested searches */}
              <div className="p-3">
                {query.trim().length >= 2 ? (
                  <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
                    Sugerencias
                  </h4>
                ) : (
                  <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
                    Búsquedas populares
                  </h4>
                )}
                
                <div className="space-y-1">
                  {suggestions
                    .filter(s => s.type !== 'recent')
                    .map((suggestion) => (
                      <button
                        key={suggestion.id}
                        onClick={() => handleSuggestionClick(suggestion)}
                        className="flex items-center gap-3 w-full text-left px-2 py-2 rounded hover:bg-gray-50 transition-colors"
                      >
                        {suggestion.type === 'popular' ? (
                          <TrendingUpIcon className="w-4 h-4 text-gray-400 flex-shrink-0" />
                        ) : (
                          <MagnifyingGlassIcon className="w-4 h-4 text-gray-400 flex-shrink-0" />
                        )}
                        <span className="text-sm text-gray-700">
                          {query.trim().length >= 2 ? (
                            <span
                              dangerouslySetInnerHTML={{
                                __html: suggestion.text.replace(
                                  new RegExp(`(${query})`, 'gi'),
                                  '<strong>$1</strong>'
                                )
                              }}
                            />
                          ) : (
                            suggestion.text
                          )}
                        </span>
                      </button>
                    ))}
                </div>
              </div>
            </>
          ) : (
            <div className="p-4 text-center text-gray-500 text-sm">
              No se encontraron sugerencias
            </div>
          )}
        </div>
      )}
    </div>
  )
}