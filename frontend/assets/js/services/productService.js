/**
 * Product Service - API calls for products, brands, categories
 * Replaces Supabase client functionality
 */
class ProductService {
    constructor() {
        this.baseUrl = '/api';
        this.cache = new Map();
        this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
    }
    
    /**
     * Get products with filters and pagination
     */
    async getProducts(params = {}) {
        const cacheKey = `products_${JSON.stringify(params)}`;
        
        // Check cache first
        const cached = this.getFromCache(cacheKey);
        if (cached) return cached;
        
        try {
            const queryString = new URLSearchParams(params).toString();
            const url = `${this.baseUrl}/products${queryString ? `?${queryString}` : ''}`;
            
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const data = await response.json();
            
            // Cache the result
            this.setCache(cacheKey, data);
            
            return data;
        } catch (error) {
            console.error('Error fetching products:', error);
            throw error;
        }
    }
    
    /**
     * Get single product by ID
     */
    async getProduct(id) {
        const cacheKey = `product_${id}`;
        
        // Check cache first
        const cached = this.getFromCache(cacheKey);
        if (cached) return cached;
        
        try {
            const response = await fetch(`${this.baseUrl}/products/${id}`);
            if (!response.ok) {
                if (response.status === 404) {
                    throw new Error('Producto no encontrado');
                }
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const product = await response.json();
            
            // Cache the result
            this.setCache(cacheKey, product);
            
            return product;
        } catch (error) {
            console.error('Error fetching product:', error);
            throw error;
        }
    }
    
    /**
     * Get featured products
     */
    async getFeaturedProducts(limit = 10) {
        const cacheKey = `featured_products_${limit}`;
        
        // Check cache first
        const cached = this.getFromCache(cacheKey);
        if (cached) return cached;
        
        try {
            const response = await fetch(`${this.baseUrl}/products/featured?limit=${limit}`);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const products = await response.json();
            
            // Cache the result
            this.setCache(cacheKey, products);
            
            return products;
        } catch (error) {
            console.error('Error fetching featured products:', error);
            throw error;
        }
    }
    
    /**
     * Get all brands
     */
    async getBrands() {
        const cacheKey = 'brands';
        
        // Check cache first
        const cached = this.getFromCache(cacheKey);
        if (cached) return cached;
        
        try {
            const response = await fetch(`${this.baseUrl}/products/brands`);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const brands = await response.json();
            
            // Cache the result with longer timeout (brands don't change often)
            this.setCache(cacheKey, brands, 60 * 60 * 1000); // 1 hour
            
            return brands;
        } catch (error) {
            console.error('Error fetching brands:', error);
            throw error;
        }
    }
    
    /**
     * Get all categories
     */
    async getCategories() {
        const cacheKey = 'categories';
        
        // Check cache first
        const cached = this.getFromCache(cacheKey);
        if (cached) return cached;
        
        try {
            const response = await fetch(`${this.baseUrl}/products/categories`);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const categories = await response.json();
            
            // Cache the result with longer timeout
            this.setCache(cacheKey, categories, 60 * 60 * 1000); // 1 hour
            
            return categories;
        } catch (error) {
            console.error('Error fetching categories:', error);
            throw error;
        }
    }
    
    /**
     * Search products with text query
     */
    async searchProducts(query, filters = {}) {
        const params = {
            search: query,
            ...filters
        };
        
        return this.getProducts(params);
    }
    
    /**
     * Get products by category
     */
    async getProductsByCategory(categoryId, page = 1, perPage = 20) {
        const params = {
            category_id: categoryId,
            page,
            per_page: perPage
        };
        
        return this.getProducts(params);
    }
    
    /**
     * Get products by brand
     */
    async getProductsByBrand(brandId, page = 1, perPage = 20) {
        const params = {
            brand_id: brandId,
            page,
            per_page: perPage
        };
        
        return this.getProducts(params);
    }
    
    /**
     * Cache management
     */
    getFromCache(key) {
        const cached = this.cache.get(key);
        if (cached && Date.now() - cached.timestamp < cached.timeout) {
            return cached.data;
        }
        
        // Remove expired cache entry
        this.cache.delete(key);
        return null;
    }
    
    setCache(key, data, timeout = this.cacheTimeout) {
        this.cache.set(key, {
            data,
            timestamp: Date.now(),
            timeout
        });
        
        // Clean up old cache entries
        if (this.cache.size > 100) {
            this.cleanCache();
        }
    }
    
    cleanCache() {
        const now = Date.now();
        for (const [key, value] of this.cache.entries()) {
            if (now - value.timestamp >= value.timeout) {
                this.cache.delete(key);
            }
        }
    }
    
    clearCache() {
        this.cache.clear();
    }
}