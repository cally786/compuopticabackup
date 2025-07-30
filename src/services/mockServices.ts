// Mock services to prevent cart store errors until real services are implemented
export const mockProductService = {
  checkProductAvailability: async (productId: string) => {
    return { success: true, data: true }
  },
  getProduct: async (productId: string) => {
    // Return mock product data - this will be replaced with real service later
    return { 
      success: true, 
      data: {
        id: productId,
        name: 'Mock Product',
        price_cents: 10000000,
        track_inventory: false,
        stock_quantity: null
      }
    }
  }
}

export const mockAnalyticsService = {
  trackProductVisit: async (data: any) => {
    console.log('Mock: Tracking product visit', data)
    return { success: true }
  },
  updateSession: async (data: any) => {
    console.log('Mock: Updating session', data)
    return { success: true }
  },
  getCurrentSessionId: () => {
    return 'mock-session-id'
  }
}