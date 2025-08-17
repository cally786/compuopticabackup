// CompuÓptica E-commerce Main Application
class CompuOpticaApp {
    constructor() {
        this.cart = new Cart();
        this.productService = new ProductService();
        this.currentPage = 1;
        this.filters = {};
        
        this.init();
    }
    
    async init() {
        console.log('🚀 CompuÓptica App Starting...');
        
        // Initialize components
        this.setupEventListeners();
        await this.loadInitialData();
        
        console.log('✅ CompuÓptica App Ready!');
    }
    
    setupEventListeners() {
        // Cart button
        document.getElementById('cart-btn').addEventListener('click', () => {
            this.showCart();
        });
        
        // User button
        document.getElementById('user-btn').addEventListener('click', () => {
            this.showUserMenu();
        });
        
        // Search button
        document.getElementById('search-btn').addEventListener('click', () => {
            this.showSearch();
        });
        
        // Filters
        document.getElementById('category-filter').addEventListener('change', (e) => {
            this.filters.category_id = e.target.value;
            this.loadProducts();
        });
        
        document.getElementById('brand-filter').addEventListener('change', (e) => {
            this.filters.brand_id = e.target.value;
            this.loadProducts();
        });
        
        document.getElementById('price-range').addEventListener('input', (e) => {
            this.updatePriceDisplay(e.target.value);
            this.filters.max_price = parseInt(e.target.value);
            this.debounce(() => this.loadProducts(), 500)();
        });
    }
    
    async loadInitialData() {
        try {
            // Load categories and brands for filters
            await Promise.all([
                this.loadCategories(),
                this.loadBrands(),
                this.loadFeaturedProducts()
            ]);
            
            // Load main products
            await this.loadProducts();
            
        } catch (error) {
            console.error('Error loading initial data:', error);
            this.showError('Error al cargar datos iniciales');
        }
    }
    
    async loadCategories() {
        try {
            const categories = await this.productService.getCategories();
            const select = document.getElementById('category-filter');
            
            categories.forEach(category => {
                const option = document.createElement('option');
                option.value = category.id;
                option.textContent = category.name;
                select.appendChild(option);
            });
        } catch (error) {
            console.error('Error loading categories:', error);
        }
    }
    
    async loadBrands() {
        try {
            const brands = await this.productService.getBrands();
            const select = document.getElementById('brand-filter');
            
            brands.forEach(brand => {
                const option = document.createElement('option');
                option.value = brand.id;
                option.textContent = brand.name;
                select.appendChild(option);
            });
        } catch (error) {
            console.error('Error loading brands:', error);
        }
    }
    
    async loadFeaturedProducts() {
        try {
            const products = await this.productService.getFeaturedProducts();
            console.log('Featured products loaded:', products.length);
        } catch (error) {
            console.error('Error loading featured products:', error);
        }
    }
    
    async loadProducts() {
        const grid = document.getElementById('products-grid');
        grid.innerHTML = '<div class="loading">Cargando productos...</div>';
        
        try {
            const params = {
                page: this.currentPage,
                per_page: 20,
                ...this.filters
            };
            
            const result = await this.productService.getProducts(params);
            
            // Clear grid
            grid.innerHTML = '';
            
            // Render products
            if (result.products.length === 0) {
                grid.innerHTML = '<div class="text-center">No se encontraron productos</div>';
                return;
            }
            
            result.products.forEach(product => {
                const card = this.createProductCard(product);
                grid.appendChild(card);
            });
            
            // Update pagination
            this.updatePagination(result.pagination);
            
        } catch (error) {
            console.error('Error loading products:', error);
            grid.innerHTML = '<div class="text-center">Error al cargar productos</div>';
        }
    }
    
    createProductCard(product) {
        const card = document.createElement('div');
        card.className = 'product-card';
        
        const imageUrl = product.primary_image?.url || 'assets/images/placeholder-product.jpg';
        const price = this.formatPrice(product.effective_price);
        const originalPrice = product.is_on_sale ? this.formatPrice(product.price) : '';
        
        card.innerHTML = `
            <img src="${imageUrl}" alt="${product.name}" class="product-card__image" 
                 onerror="this.src='assets/images/placeholder-product.jpg'">
            <div class="product-card__content">
                <div class="product-card__brand">${product.brand?.name || ''}</div>
                <h3 class="product-card__title">${product.name}</h3>
                <div class="product-card__price">
                    ${price}
                    ${originalPrice ? `<span class="price-original">${originalPrice}</span>` : ''}
                </div>
                <div class="product-card__actions">
                    <button class="btn btn--primary" onclick="app.addToCart('${product.id}')">
                        <i class="fas fa-shopping-cart"></i> Agregar
                    </button>
                    <button class="btn btn--secondary" onclick="app.viewProduct('${product.id}')">
                        Ver Detalles
                    </button>
                </div>
            </div>
        `;
        
        return card;
    }
    
    addToCart(productId) {
        this.cart.addItem(productId, 1);
        this.updateCartCount();
        this.showNotification('Producto agregado al carrito');
    }
    
    viewProduct(productId) {
        // Navigate to product detail page
        window.location.href = `pages/product.html?id=${productId}`;
    }
    
    showCart() {
        const modal = document.getElementById('cart-modal');
        modal.classList.add('active');
        this.renderCart();
    }
    
    closeCart() {
        const modal = document.getElementById('cart-modal');
        modal.classList.remove('active');
    }
    
    renderCart() {
        const container = document.getElementById('cart-items');
        const items = this.cart.getItems();
        
        if (items.length === 0) {
            container.innerHTML = '<div class="text-center">Tu carrito está vacío</div>';
            return;
        }
        
        container.innerHTML = items.map(item => `
            <div class="cart-item">
                <img src="${item.image}" alt="${item.name}" class="cart-item__image">
                <div class="cart-item__details">
                    <h4>${item.name}</h4>
                    <div class="cart-item__price">${this.formatPrice(item.price)}</div>
                    <div class="cart-item__quantity">
                        <button onclick="app.cart.updateQuantity('${item.id}', ${item.quantity - 1})">-</button>
                        <span>${item.quantity}</span>
                        <button onclick="app.cart.updateQuantity('${item.id}', ${item.quantity + 1})">+</button>
                    </div>
                </div>
                <button class="cart-item__remove" onclick="app.cart.removeItem('${item.id}')">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `).join('');
        
        this.updateCartTotal();
    }
    
    updateCartCount() {
        const count = this.cart.getItemCount();
        document.getElementById('cart-count').textContent = count;
    }
    
    updateCartTotal() {
        const total = this.cart.getTotal();
        document.getElementById('cart-total').textContent = `Total: ${this.formatPrice(total)}`;
    }
    
    updatePriceDisplay(value) {
        const display = document.getElementById('price-display');
        display.textContent = `$0 - ${this.formatPrice(parseInt(value))}`;
    }
    
    updatePagination(pagination) {
        const container = document.getElementById('pagination');
        if (pagination.pages <= 1) {
            container.innerHTML = '';
            return;
        }
        
        let paginationHTML = '';
        
        // Previous button
        if (pagination.page > 1) {
            paginationHTML += `<button class="btn btn--secondary" onclick="app.goToPage(${pagination.page - 1})">Anterior</button>`;
        }
        
        // Page numbers
        for (let i = Math.max(1, pagination.page - 2); i <= Math.min(pagination.pages, pagination.page + 2); i++) {
            const activeClass = i === pagination.page ? 'btn--primary' : 'btn--secondary';
            paginationHTML += `<button class="btn ${activeClass}" onclick="app.goToPage(${i})">${i}</button>`;
        }
        
        // Next button
        if (pagination.page < pagination.pages) {
            paginationHTML += `<button class="btn btn--secondary" onclick="app.goToPage(${pagination.page + 1})">Siguiente</button>`;
        }
        
        container.innerHTML = paginationHTML;
    }
    
    goToPage(page) {
        this.currentPage = page;
        this.loadProducts();
        document.getElementById('products').scrollIntoView({ behavior: 'smooth' });
    }
    
    formatPrice(price) {
        return new Intl.NumberFormat('es-CO', {
            style: 'currency',
            currency: 'COP',
            minimumFractionDigits: 0
        }).format(price);
    }
    
    showNotification(message, type = 'success') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification--${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        // Auto remove after 3 seconds
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }
    
    showError(message) {
        this.showNotification(message, 'error');
    }
    
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
}

// Global functions for inline event handlers
window.showProducts = () => {
    document.getElementById('products').scrollIntoView({ behavior: 'smooth' });
};

window.closeCart = () => {
    app.closeCart();
};

window.checkout = () => {
    window.location.href = 'pages/checkout.html';
};

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new CompuOpticaApp();
});