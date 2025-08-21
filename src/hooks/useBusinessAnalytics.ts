import { useState, useEffect, useCallback } from 'react'
import { toast } from 'react-hot-toast'
import { businessAnalyticsService } from '../services/BusinessAnalyticsService'
import type {
  SalesMetrics,
  TopCategory,
  TopBrand,
  GeographicData,
  HourlyData
} from '../services/BusinessAnalyticsService'

export type TimeRange = '7d' | '30d' | '90d' | '1y'

export const useBusinessAnalytics = (initialTimeRange: TimeRange = '30d') => {
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState<TimeRange>(initialTimeRange)
  
  // Data states
  const [salesMetrics, setSalesMetrics] = useState<SalesMetrics | null>(null)
  const [topCategories, setTopCategories] = useState<TopCategory[]>([])
  const [topBrands, setTopBrands] = useState<TopBrand[]>([])
  const [geographicData, setGeographicData] = useState<GeographicData[]>([])
  const [hourlyData, setHourlyData] = useState<HourlyData[]>([])

  // Load all analytics data
  const loadAnalyticsData = useCallback(async () => {
    setLoading(true)
    try {
      // Load all data in parallel for better performance
      const [
        salesResult,
        categoriesResult,
        brandsResult,
        geographicResult,
        hourlyResult
      ] = await Promise.all([
        businessAnalyticsService.getSalesMetrics(timeRange),
        businessAnalyticsService.getTopCategories(timeRange),
        businessAnalyticsService.getTopBrands(timeRange),
        businessAnalyticsService.getGeographicData(timeRange),
        businessAnalyticsService.getHourlyData(timeRange)
      ])

      // Set sales metrics
      if (salesResult.success && salesResult.data) {
        setSalesMetrics(salesResult.data)
      } else {
        console.warn('Failed to load sales metrics:', salesResult.error)
        setSalesMetrics(null)
      }

      // Set top categories
      if (categoriesResult.success && categoriesResult.data) {
        setTopCategories(categoriesResult.data)
      } else {
        console.warn('Failed to load top categories:', categoriesResult.error)
        setTopCategories([])
      }

      // Set top brands
      if (brandsResult.success && brandsResult.data) {
        setTopBrands(brandsResult.data)
      } else {
        console.warn('Failed to load top brands:', brandsResult.error)
        setTopBrands([])
      }

      // Set geographic data
      if (geographicResult.success && geographicResult.data) {
        setGeographicData(geographicResult.data)
      } else {
        console.warn('Failed to load geographic data:', geographicResult.error)
        setGeographicData([])
      }

      // Set hourly data
      if (hourlyResult.success && hourlyResult.data) {
        setHourlyData(hourlyResult.data)
      } else {
        console.warn('Failed to load hourly data:', hourlyResult.error)
        setHourlyData([])
      }

    } catch (error) {
      console.error('Error loading analytics data:', error)
      toast.error('Error al cargar datos de analytics')
    } finally {
      setLoading(false)
    }
  }, [timeRange])

  // Load data on mount and time range change
  useEffect(() => {
    loadAnalyticsData()
  }, [loadAnalyticsData])

  // Manual refresh
  const refreshData = useCallback(() => {
    loadAnalyticsData()
  }, [loadAnalyticsData])

  return {
    // State
    loading,
    timeRange,
    salesMetrics,
    topCategories,
    topBrands,
    geographicData,
    hourlyData,
    
    // Actions
    setTimeRange,
    refreshData
  }
}