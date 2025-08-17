/**
 * Shopping Cart Utility - Local storage based cart management
 * Replaces Zustand cart store functionality
 */
class Cart {
    constructor() {
        this.storageKey = 'compuoptica_cart';
        this.items = this.loadFromStorage();
        this.listeners = [];
    }
    
    /**
     * Add item to cart
     */
    async addItem(productId, quantity = 1) {
        try {
            // Get product details from API
            const productService = new ProductService();
            const product = await productService.getProduct(productId);
            
            // Check if item already exists
            const existingItem = this.items.find(item => item.id === productId);
            
            if (existingItem) {
                existingItem.quantity += quantity;
            } else {
                this.items.push({
                    id: productId,
                    name: product.name,
                    price: product.effective_price,
                    image: product.primary_image?.url || 'assets/images/placeholder-product.jpg',
                    brand: product.brand?.name || '',
                    sku: product.sku,
                    quantity: quantity,
                    max_quantity: product.stock_quantity || 999
                });
            }
            
            this.saveToStorage();
            this.notifyListeners();
            
            return true;
        } catch (error) {
            console.error('Error adding item to cart:', error);
            throw error;
        }
    }
    
    /**
     * Remove item from cart
     */
    removeItem(productId) {
        this.items = this.items.filter(item => item.id !== productId);
        this.saveToStorage();
        this.notifyListeners();
    }
    
    /**
     * Update item quantity
     */
    updateQuantity(productId, quantity) {
        const item = this.items.find(item => item.id === productId);
        
        if (item) {
            if (quantity <= 0) {
                this.removeItem(productId);
            } else {
                // Ensure quantity doesn't exceed max
                item.quantity = Math.min(quantity, item.max_quantity);
                this.saveToStorage();
                this.notifyListeners();
            }
        }
    }
    
    /**
     * Clear entire cart
     */
    clear() {
        this.items = [];
        this.saveToStorage();
        this.notifyListeners();
    }
    
    /**
     * Get all cart items
     */
    getItems() {
        return [...this.items];
    }
    
    /**
     * Get total number of items
     */
    getItemCount() {
        return this.items.reduce((total, item) => total + item.quantity, 0);
    }
    
    /**
     * Get cart subtotal
     */
    getSubtotal() {
        return this.items.reduce((total, item) => total + (item.price * item.quantity), 0);
    }
    
    /**
     * Calculate tax (19% IVA in Colombia)
     */
    getTax() {
        return this.getSubtotal() * 0.19;
    }
    
    /**
     * Calculate shipping (free over 200,000 COP)
     */
    getShipping() {
        const subtotal = this.getSubtotal();
        return subtotal >= 200000 ? 0 : 15000; // Free shipping over 200k, else 15k
    }
    
    /**
     * Get cart total
     */
    getTotal() {
        return this.getSubtotal() + this.getTax() + this.getShipping();
    }
    
    /**
     * Check if cart is empty
     */
    isEmpty() {
        return this.items.length === 0;
    }
    
    /**
     * Get cart summary for display
     */
    getSummary() {
        return {
            items: this.getItems(),
            itemCount: this.getItemCount(),
            subtotal: this.getSubtotal(),
            tax: this.getTax(),
            shipping: this.getShipping(),
            total: this.getTotal(),
            isEmpty: this.isEmpty(),
            hasShippingDiscount: this.getSubtotal() >= 200000
        };
    }
    
    /**
     * Validate cart items (check stock, prices)
     */
    async validateItems() {
        const productService = new ProductService();
        const validation = {
            valid: true,
            errors: [],
            updates: []
        };
        
        for (const item of this.items) {
            try {
                const product = await productService.getProduct(item.id);
                
                // Check if product is still available
                if (!product.is_active || product.is_deleted) {
                    validation.valid = false;
                    validation.errors.push(`${item.name} ya no está disponible`);
                    continue;
                }
                
                // Check stock
                if (product.track_inventory && product.stock_quantity < item.quantity) {
                    validation.valid = false;
                    validation.errors.push(`${item.name}: solo ${product.stock_quantity} disponibles`);
                    
                    // Auto-update quantity to available stock
                    if (product.stock_quantity > 0) {
                        this.updateQuantity(item.id, product.stock_quantity);
                        validation.updates.push(`${item.name} cantidad actualizada a ${product.stock_quantity}`);
                    } else {
                        this.removeItem(item.id);
                        validation.updates.push(`${item.name} removido del carrito (sin stock)`);
                    }
                }
                
                // Check price changes
                if (Math.abs(product.effective_price - item.price) > 0.01) {
                    validation.updates.push(`${item.name} precio actualizado: ${this.formatPrice(product.effective_price)}`);
                    item.price = product.effective_price;
                }
                
            } catch (error) {
                validation.valid = false;
                validation.errors.push(`Error validando ${item.name}`);
            }
        }
        
        if (validation.updates.length > 0) {
            this.saveToStorage();
            this.notifyListeners();
        }
        
        return validation;
    }
    
    /**
     * Prepare cart data for checkout
     */
    prepareCheckoutData() {
        return {
            items: this.items.map(item => ({
                product_id: item.id,
                quantity: item.quantity,
                unit_price: item.price,
                total_price: item.price * item.quantity
            })),
            summary: this.getSummary()
        };
    }
    
    /**
     * Storage management
     */
    loadFromStorage() {
        try {
            const stored = localStorage.getItem(this.storageKey);
            return stored ? JSON.parse(stored) : [];
        } catch (error) {
            console.error('Error loading cart from storage:', error);
            return [];
        }
    }
    
    saveToStorage() {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.items));
        } catch (error) {
            console.error('Error saving cart to storage:', error);
        }
    }
    
    /**
     * Event listeners for cart changes
     */
    addListener(callback) {
        this.listeners.push(callback);
    }
    
    removeListener(callback) {
        this.listeners = this.listeners.filter(listener => listener !== callback);
    }
    
    notifyListeners() {
        this.listeners.forEach(callback => {
            try {
                callback(this.getSummary());
            } catch (error) {
                console.error('Error in cart listener:', error);
            }
        });
    }
    
    /**
     * Utility methods
     */
    formatPrice(price) {
        return new Intl.NumberFormat('es-CO', {
            style: 'currency',
            currency: 'COP',
            minimumFractionDigits: 0
        }).format(price);
    }
    
    /**
     * Export cart data for backup/sync
     */
    exportData() {
        return {
            items: this.items,
            timestamp: Date.now(),
            version: '1.0'
        };
    }
    
    /**
     * Import cart data from backup/sync
     */
    importData(data) {
        if (data && Array.isArray(data.items)) {
            this.items = data.items;
            this.saveToStorage();
            this.notifyListeners();
            return true;
        }
        return false;
    }
}