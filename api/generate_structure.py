#!/usr/bin/env python3
"""
CompuÓptica E-commerce - Complete Structure Generator
Creates the entire Python/PHP structure to replace React/Supabase
"""

import os
import json
from pathlib import Path

def create_directories():
    """Create all necessary directories."""
    dirs = [
        'api',
        'api/models',
        'api/routes', 
        'api/services',
        'api/utils',
        'api/migrations',
        'api/tests',
        'frontend',
        'frontend/assets',
        'frontend/assets/css',
        'frontend/assets/js',
        'frontend/assets/js/components',
        'frontend/assets/js/services',
        'frontend/assets/js/utils',
        'frontend/assets/images',
        'frontend/pages',
        'frontend/admin',
        'database',
        'uploads',
        'uploads/products',
        'uploads/users',
        'scripts',
        'cron',
        'logs'
    ]
    
    for dir_path in dirs:
        os.makedirs(dir_path, exist_ok=True)
        print(f"✅ Created directory: {dir_path}")

def create_api_files():
    """Create all API files."""
    
    # Models
    models = {
        'order.py': '''"""Order Models - Orders, Order Items, Order Status History"""
from sqlalchemy.dialects.mysql import JSON
from . import db, BaseModel

class Order(BaseModel):
    __tablename__ = 'orders'
    
    order_number = db.Column(db.String(50), unique=True, nullable=False, index=True)
    user_id = db.Column(db.String(36), db.ForeignKey('user_profiles.id'), index=True)
    customer_email = db.Column(db.String(255), nullable=False, index=True)
    customer_name = db.Column(db.String(255), nullable=False)
    customer_phone = db.Column(db.String(20))
    
    # Status
    status = db.Column(db.Enum('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'), 
                      default='pending', index=True)
    payment_status = db.Column(db.Enum('pending', 'processing', 'completed', 'failed', 'refunded'), 
                              default='pending', index=True)
    
    # Payment
    payment_method = db.Column(db.String(100))
    payment_id = db.Column(db.String(255))
    payment_data = db.Column(JSON)
    
    # Pricing (in cents)
    subtotal_cents = db.Column(db.Integer, nullable=False)
    tax_cents = db.Column(db.Integer, default=0)
    discount_cents = db.Column(db.Integer, default=0)
    shipping_cents = db.Column(db.Integer, default=0)
    total_cents = db.Column(db.Integer, nullable=False)
    
    # Addresses
    shipping_address = db.Column(JSON, nullable=False)
    billing_address = db.Column(JSON)
    
    # Shipping
    shipping_method = db.Column(db.String(100))
    shipping_carrier = db.Column(db.String(100))
    tracking_number = db.Column(db.String(255))
    estimated_delivery_date = db.Column(db.Date)
    
    # Notes
    notes = db.Column(db.Text)
    admin_notes = db.Column(db.Text)
    source = db.Column(db.String(50), default='web')
    
    # Timestamps
    confirmed_at = db.Column(db.DateTime)
    shipped_at = db.Column(db.DateTime)
    delivered_at = db.Column(db.DateTime)
    cancelled_at = db.Column(db.DateTime)
    
    # Siigo Integration
    siigo_synced = db.Column(db.Boolean, default=False, index=True)
    siigo_invoice_id = db.Column(db.String(100))
    siigo_synced_at = db.Column(db.DateTime)
    sync_error = db.Column(db.Text)
    sync_error_at = db.Column(db.DateTime)
    
    # Relationships
    items = db.relationship('OrderItem', backref='order', lazy='dynamic', cascade='all, delete-orphan')
    status_history = db.relationship('OrderStatusHistory', backref='order', lazy='dynamic', 
                                   cascade='all, delete-orphan')
    
    @property
    def total(self):
        return self.total_cents / 100
    
    def add_status_change(self, new_status, notes=None, changed_by=None, automatic=False):
        """Add status change to history."""
        history = OrderStatusHistory(
            order_id=self.id,
            status=new_status,
            previous_status=self.status,
            notes=notes,
            changed_by=changed_by,
            automatic=automatic
        )
        self.status = new_status
        db.session.add(history)
        return self.save()

class OrderItem(BaseModel):
    __tablename__ = 'order_items'
    
    order_id = db.Column(db.String(36), db.ForeignKey('orders.id'), nullable=False, index=True)
    product_id = db.Column(db.String(36), db.ForeignKey('products.id'), nullable=False, index=True)
    quantity = db.Column(db.Integer, nullable=False)
    unit_price_cents = db.Column(db.Integer, nullable=False)
    total_price_cents = db.Column(db.Integer, nullable=False)
    discount_cents = db.Column(db.Integer, default=0)
    product_snapshot = db.Column(JSON, nullable=False)

class OrderStatusHistory(BaseModel):
    __tablename__ = 'order_status_history'
    
    order_id = db.Column(db.String(36), db.ForeignKey('orders.id'), nullable=False, index=True)
    status = db.Column(db.String(50), nullable=False)
    previous_status = db.Column(db.String(50))
    notes = db.Column(db.Text)
    changed_by = db.Column(db.String(36), db.ForeignKey('user_profiles.id'))
    automatic = db.Column(db.Boolean, default=False)
''',
        
        'analytics.py': '''"""Analytics Models - User Sessions, Product Visits, Audit Logs"""
from sqlalchemy.dialects.mysql import JSON
from . import db, BaseModel

class UserSession(BaseModel):
    __tablename__ = 'user_sessions'
    
    session_id = db.Column(db.String(255), unique=True, nullable=False, index=True)
    user_id = db.Column(db.String(36), db.ForeignKey('user_profiles.id'), index=True)
    ip_address = db.Column(db.String(45))
    user_agent = db.Column(db.Text)
    referrer = db.Column(db.Text)
    utm_source = db.Column(db.String(100))
    utm_medium = db.Column(db.String(100))
    utm_campaign = db.Column(db.String(100))
    device_type = db.Column(db.String(50))
    browser = db.Column(db.String(100))
    os = db.Column(db.String(100))
    country = db.Column(db.String(100))
    city = db.Column(db.String(100))
    pages_viewed = db.Column(db.Integer, default=0)
    duration_ms = db.Column(db.Integer, default=0)
    converted = db.Column(db.Boolean, default=False, index=True)
    conversion_value_cents = db.Column(db.Integer, default=0)

class ProductVisit(BaseModel):
    __tablename__ = 'product_visits'
    
    product_id = db.Column(db.String(36), db.ForeignKey('products.id'), nullable=False, index=True)
    session_id = db.Column(db.String(255), nullable=False, index=True)
    user_id = db.Column(db.String(36), db.ForeignKey('user_profiles.id'), index=True)
    duration_ms = db.Column(db.Integer)
    viewed_details = db.Column(db.Boolean, default=False)
    viewed_gallery = db.Column(db.Boolean, default=False)
    added_to_cart = db.Column(db.Boolean, default=False)

class AuditLog(BaseModel):
    __tablename__ = 'audit_logs'
    
    table_name = db.Column(db.String(100), nullable=False, index=True)
    record_id = db.Column(db.String(36), nullable=False, index=True)
    action = db.Column(db.Enum('INSERT', 'UPDATE', 'DELETE'), nullable=False, index=True)
    old_values = db.Column(JSON)
    new_values = db.Column(JSON)
    changed_by = db.Column(db.String(36), db.ForeignKey('user_profiles.id'))
    ip_address = db.Column(db.String(45))
    user_agent = db.Column(db.Text)

class SyncLog(BaseModel):
    __tablename__ = 'sync_logs'
    
    job_name = db.Column(db.String(100), nullable=False, index=True)
    status = db.Column(db.Enum('success', 'error', 'running'), nullable=False, index=True)
    started_at = db.Column(db.DateTime, default=db.func.now())
    completed_at = db.Column(db.DateTime)
    duration_ms = db.Column(db.Integer)
    records_processed = db.Column(db.Integer, default=0)
    records_updated = db.Column(db.Integer, default=0)
    error_message = db.Column(db.Text)
    metadata = db.Column(JSON, default=lambda: {})
'''
    }
    
    for filename, content in models.items():
        with open(f'api/models/{filename}', 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"✅ Created model: {filename}")

def create_routes():
    """Create API route files."""
    
    routes = {
        '__init__.py': '''"""Route registration for all API endpoints"""
from flask import Blueprint

def register_blueprints(app):
    """Register all blueprints."""
    from .auth import auth_bp
    from .products import products_bp
    from .orders import orders_bp
    from .users import users_bp
    from .admin import admin_bp
    from .analytics import analytics_bp
    
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(products_bp, url_prefix='/api/products')
    app.register_blueprint(orders_bp, url_prefix='/api/orders')
    app.register_blueprint(users_bp, url_prefix='/api/users')
    app.register_blueprint(admin_bp, url_prefix='/api/admin')
    app.register_blueprint(analytics_bp, url_prefix='/api/analytics')
''',
        
        'auth.py': '''"""Authentication routes - login, register, JWT management"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, create_access_token
from marshmallow import Schema, fields, ValidationError

from models import UserProfile, db
from utils.validators import validate_email, validate_password

auth_bp = Blueprint('auth', __name__)

class LoginSchema(Schema):
    email = fields.Email(required=True)
    password = fields.Str(required=True, validate=validate_password)

class RegisterSchema(Schema):
    email = fields.Email(required=True)
    password = fields.Str(required=True, validate=validate_password)
    first_name = fields.Str(required=True, validate=lambda x: len(x.strip()) >= 2)
    last_name = fields.Str(required=True, validate=lambda x: len(x.strip()) >= 2)
    phone = fields.Str(missing=None)

@auth_bp.route('/login', methods=['POST'])
def login():
    """User login endpoint."""
    schema = LoginSchema()
    try:
        data = schema.load(request.json)
    except ValidationError as err:
        return jsonify({'error': 'Validation error', 'details': err.messages}), 400
    
    user = UserProfile.authenticate(data['email'], data['password'])
    if not user:
        return jsonify({'error': 'Invalid credentials'}), 401
    
    return jsonify(user.generate_tokens()), 200

@auth_bp.route('/register', methods=['POST'])
def register():
    """User registration endpoint."""
    schema = RegisterSchema()
    try:
        data = schema.load(request.json)
    except ValidationError as err:
        return jsonify({'error': 'Validation error', 'details': err.messages}), 400
    
    try:
        user = UserProfile.create_user(**data)
        return jsonify(user.generate_tokens()), 201
    except ValueError as e:
        return jsonify({'error': str(e)}), 400

@auth_bp.route('/refresh', methods=['POST'])
@jwt_required(refresh=True)
def refresh():
    """Refresh access token."""
    current_user_id = get_jwt_identity()
    user = UserProfile.query.get(current_user_id)
    if not user or not user.is_active:
        return jsonify({'error': 'User not found or inactive'}), 404
    
    access_token = create_access_token(identity=user.id)
    return jsonify({'access_token': access_token}), 200

@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def get_current_user():
    """Get current user profile."""
    current_user_id = get_jwt_identity()
    user = UserProfile.query.get(current_user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    return jsonify(user.to_dict_safe()), 200
''',
        
        'products.py': '''"""Product routes - catalog, search, product details"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from marshmallow import Schema, fields, ValidationError

from models import Product, Brand, Category, ProductImage
from utils.cache import cache

products_bp = Blueprint('products', __name__)

@products_bp.route('/', methods=['GET'])
@cache.cached(timeout=300)  # Cache for 5 minutes
def get_products():
    """Get products with filtering and pagination."""
    # Get query parameters
    page = request.args.get('page', 1, type=int)
    per_page = min(request.args.get('per_page', 20, type=int), 100)
    search = request.args.get('search', '')
    category_id = request.args.get('category_id')
    brand_id = request.args.get('brand_id')
    min_price = request.args.get('min_price', type=float)
    max_price = request.args.get('max_price', type=float)
    in_stock_only = request.args.get('in_stock_only', 'false').lower() == 'true'
    featured_only = request.args.get('featured_only', 'false').lower() == 'true'
    
    # Calculate offset
    offset = (page - 1) * per_page
    
    # Search products
    products = Product.search(
        query=search,
        category_id=category_id,
        brand_id=brand_id,
        min_price=min_price,
        max_price=max_price,
        in_stock_only=in_stock_only,
        featured_only=featured_only,
        limit=per_page,
        offset=offset
    )
    
    # Get total count for pagination
    total = Product.search(
        query=search,
        category_id=category_id,
        brand_id=brand_id,
        min_price=min_price,
        max_price=max_price,
        in_stock_only=in_stock_only,
        featured_only=featured_only,
        limit=None,
        offset=0
    ).count()
    
    return jsonify({
        'products': [p.to_dict_detailed() for p in products],
        'pagination': {
            'page': page,
            'per_page': per_page,
            'total': total,
            'pages': (total + per_page - 1) // per_page
        }
    }), 200

@products_bp.route('/<product_id>', methods=['GET'])
def get_product(product_id):
    """Get single product details."""
    product = Product.query.filter_by(
        id=product_id, 
        is_active=True, 
        is_deleted=False
    ).first()
    
    if not product:
        return jsonify({'error': 'Product not found'}), 404
    
    return jsonify(product.to_dict_detailed()), 200

@products_bp.route('/featured', methods=['GET'])
@cache.cached(timeout=600)  # Cache for 10 minutes
def get_featured_products():
    """Get featured products."""
    limit = min(request.args.get('limit', 10, type=int), 50)
    products = Product.get_featured(limit=limit)
    
    return jsonify([p.to_dict_detailed() for p in products]), 200

@products_bp.route('/brands', methods=['GET'])
@cache.cached(timeout=3600)  # Cache for 1 hour
def get_brands():
    """Get all active brands."""
    brands = Brand.get_active().all()
    return jsonify([b.to_dict() for b in brands]), 200

@products_bp.route('/categories', methods=['GET'])
@cache.cached(timeout=3600)  # Cache for 1 hour
def get_categories():
    """Get all active categories."""
    categories = Category.get_active().all()
    return jsonify([c.to_dict() for c in categories]), 200
'''
    }
    
    for filename, content in routes.items():
        with open(f'api/routes/{filename}', 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"✅ Created route: {filename}")

def create_frontend():
    """Create frontend structure."""
    
    # Main HTML
    html_content = '''<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>CompuÓptica - Monturas y Gafas de Sol</title>
    <meta name="description" content="Encuentra las mejores monturas y gafas de sol en CompuÓptica. Calidad garantizada y entrega rápida.">
    
    <!-- CSS -->
    <link rel="stylesheet" href="assets/css/main.css">
    <link rel="stylesheet" href="assets/css/components.css">
    
    <!-- Icons -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
</head>
<body>
    <!-- Header -->
    <header id="header" class="header">
        <nav class="nav container">
            <div class="nav__logo">
                <img src="assets/images/logo.png" alt="CompuÓptica" class="nav__logo-img">
            </div>
            
            <div class="nav__menu" id="nav-menu">
                <ul class="nav__list">
                    <li class="nav__item"><a href="#home" class="nav__link">Inicio</a></li>
                    <li class="nav__item"><a href="#products" class="nav__link">Productos</a></li>
                    <li class="nav__item"><a href="#brands" class="nav__link">Marcas</a></li>
                    <li class="nav__item"><a href="#contact" class="nav__link">Contacto</a></li>
                </ul>
            </div>
            
            <div class="nav__actions">
                <button class="nav__search-btn" id="search-btn">
                    <i class="fas fa-search"></i>
                </button>
                <button class="nav__cart-btn" id="cart-btn">
                    <i class="fas fa-shopping-cart"></i>
                    <span class="nav__cart-count" id="cart-count">0</span>
                </button>
                <button class="nav__user-btn" id="user-btn">
                    <i class="fas fa-user"></i>
                </button>
            </div>
        </nav>
    </header>

    <!-- Main Content -->
    <main id="main-content">
        <!-- Home Section -->
        <section id="home" class="hero">
            <div class="hero__container container">
                <div class="hero__content">
                    <h1 class="hero__title">Encuentra tu estilo perfecto</h1>
                    <p class="hero__description">Descubre nuestra colección de monturas y gafas de sol de las mejores marcas</p>
                    <button class="hero__cta-btn" onclick="showProducts()">Ver Productos</button>
                </div>
                <div class="hero__image">
                    <img src="assets/images/hero-glasses.jpg" alt="Gafas CompuÓptica">
                </div>
            </div>
        </section>

        <!-- Products Section -->
        <section id="products" class="products section">
            <div class="container">
                <h2 class="section__title">Nuestros Productos</h2>
                
                <!-- Filters -->
                <div class="products__filters">
                    <div class="filter-group">
                        <label for="category-filter">Categoría:</label>
                        <select id="category-filter" class="filter-select">
                            <option value="">Todas las categorías</option>
                        </select>
                    </div>
                    
                    <div class="filter-group">
                        <label for="brand-filter">Marca:</label>
                        <select id="brand-filter" class="filter-select">
                            <option value="">Todas las marcas</option>
                        </select>
                    </div>
                    
                    <div class="filter-group">
                        <label for="price-range">Precio:</label>
                        <input type="range" id="price-range" min="0" max="500000" step="10000" class="filter-range">
                        <span id="price-display">$0 - $500,000</span>
                    </div>
                </div>
                
                <!-- Product Grid -->
                <div class="products__grid" id="products-grid">
                    <!-- Products will be loaded here -->
                </div>
                
                <!-- Pagination -->
                <div class="products__pagination" id="pagination">
                    <!-- Pagination will be loaded here -->
                </div>
            </div>
        </section>
    </main>

    <!-- Cart Modal -->
    <div id="cart-modal" class="modal">
        <div class="modal__content">
            <div class="modal__header">
                <h3>Carrito de Compras</h3>
                <button class="modal__close" onclick="closeCart()">&times;</button>
            </div>
            <div class="modal__body" id="cart-items">
                <!-- Cart items will be loaded here -->
            </div>
            <div class="modal__footer">
                <div class="cart__total" id="cart-total">Total: $0</div>
                <button class="btn btn--primary" onclick="checkout()">Proceder al Pago</button>
            </div>
        </div>
    </div>

    <!-- Scripts -->
    <script src="assets/js/utils/api.js"></script>
    <script src="assets/js/utils/cart.js"></script>
    <script src="assets/js/components/productCard.js"></script>
    <script src="assets/js/services/productService.js"></script>
    <script src="assets/js/app.js"></script>
</body>
</html>'''
    
    with open('frontend/index.html', 'w', encoding='utf-8') as f:
        f.write(html_content)
    
    # Main CSS
    css_content = '''/* CompuÓptica E-commerce Styles */
:root {
    --primary-color: #0ea5e9;
    --secondary-color: #64748b;
    --accent-color: #f59e0b;
    --text-color: #1e293b;
    --text-light: #64748b;
    --bg-color: #ffffff;
    --bg-light: #f8fafc;
    --border-color: #e2e8f0;
    --success-color: #10b981;
    --error-color: #ef4444;
    --warning-color: #f59e0b;
    
    --font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    --font-size-sm: 0.875rem;
    --font-size-base: 1rem;
    --font-size-lg: 1.125rem;
    --font-size-xl: 1.25rem;
    --font-size-2xl: 1.5rem;
    --font-size-3xl: 1.875rem;
    
    --spacing-xs: 0.25rem;
    --spacing-sm: 0.5rem;
    --spacing-md: 1rem;
    --spacing-lg: 1.5rem;
    --spacing-xl: 2rem;
    --spacing-2xl: 3rem;
    
    --border-radius: 0.5rem;
    --border-radius-lg: 0.75rem;
    --shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1);
    --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
    --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
}

* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

body {
    font-family: var(--font-family);
    font-size: var(--font-size-base);
    line-height: 1.5;
    color: var(--text-color);
    background-color: var(--bg-color);
}

.container {
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 var(--spacing-md);
}

/* Header */
.header {
    background: var(--bg-color);
    box-shadow: var(--shadow);
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 1000;
}

.nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--spacing-md) 0;
}

.nav__logo-img {
    height: 40px;
}

.nav__menu {
    display: flex;
}

.nav__list {
    display: flex;
    list-style: none;
    gap: var(--spacing-lg);
}

.nav__link {
    text-decoration: none;
    color: var(--text-color);
    font-weight: 500;
    transition: color 0.2s;
}

.nav__link:hover {
    color: var(--primary-color);
}

.nav__actions {
    display: flex;
    align-items: center;
    gap: var(--spacing-md);
}

.nav__cart-btn {
    position: relative;
    background: none;
    border: none;
    font-size: var(--font-size-lg);
    color: var(--text-color);
    cursor: pointer;
}

.nav__cart-count {
    position: absolute;
    top: -8px;
    right: -8px;
    background: var(--error-color);
    color: white;
    border-radius: 50%;
    width: 20px;
    height: 20px;
    font-size: var(--font-size-sm);
    display: flex;
    align-items: center;
    justify-content: center;
}

/* Hero Section */
.hero {
    padding: calc(80px + var(--spacing-2xl)) 0 var(--spacing-2xl);
    background: linear-gradient(135deg, var(--bg-light) 0%, #e0f2fe 100%);
}

.hero__container {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--spacing-2xl);
    align-items: center;
}

.hero__title {
    font-size: var(--font-size-3xl);
    font-weight: 700;
    color: var(--text-color);
    margin-bottom: var(--spacing-md);
}

.hero__description {
    font-size: var(--font-size-lg);
    color: var(--text-light);
    margin-bottom: var(--spacing-xl);
}

.hero__cta-btn {
    background: var(--primary-color);
    color: white;
    border: none;
    padding: var(--spacing-md) var(--spacing-xl);
    border-radius: var(--border-radius);
    font-size: var(--font-size-base);
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;
}

.hero__cta-btn:hover {
    background: #0284c7;
    transform: translateY(-2px);
    box-shadow: var(--shadow-md);
}

/* Products Section */
.section {
    padding: var(--spacing-2xl) 0;
}

.section__title {
    font-size: var(--font-size-2xl);
    font-weight: 700;
    text-align: center;
    margin-bottom: var(--spacing-xl);
}

.products__filters {
    display: flex;
    gap: var(--spacing-lg);
    margin-bottom: var(--spacing-xl);
    padding: var(--spacing-lg);
    background: var(--bg-light);
    border-radius: var(--border-radius-lg);
}

.filter-group {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-xs);
}

.filter-select,
.filter-range {
    padding: var(--spacing-sm);
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius);
    font-size: var(--font-size-sm);
}

.products__grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: var(--spacing-lg);
    margin-bottom: var(--spacing-xl);
}

/* Product Card */
.product-card {
    background: var(--bg-color);
    border-radius: var(--border-radius-lg);
    box-shadow: var(--shadow);
    overflow: hidden;
    transition: all 0.2s;
    cursor: pointer;
}

.product-card:hover {
    transform: translateY(-4px);
    box-shadow: var(--shadow-lg);
}

.product-card__image {
    width: 100%;
    height: 200px;
    object-fit: cover;
}

.product-card__content {
    padding: var(--spacing-lg);
}

.product-card__title {
    font-size: var(--font-size-lg);
    font-weight: 600;
    margin-bottom: var(--spacing-sm);
}

.product-card__brand {
    color: var(--text-light);
    font-size: var(--font-size-sm);
    margin-bottom: var(--spacing-sm);
}

.product-card__price {
    font-size: var(--font-size-xl);
    font-weight: 700;
    color: var(--primary-color);
    margin-bottom: var(--spacing-md);
}

.product-card__actions {
    display: flex;
    gap: var(--spacing-sm);
}

.btn {
    padding: var(--spacing-sm) var(--spacing-md);
    border: none;
    border-radius: var(--border-radius);
    font-size: var(--font-size-sm);
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;
    text-decoration: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
}

.btn--primary {
    background: var(--primary-color);
    color: white;
}

.btn--primary:hover {
    background: #0284c7;
}

.btn--secondary {
    background: var(--bg-light);
    color: var(--text-color);
    border: 1px solid var(--border-color);
}

.btn--secondary:hover {
    background: var(--border-color);
}

/* Modal */
.modal {
    display: none;
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    z-index: 2000;
    align-items: center;
    justify-content: center;
}

.modal.active {
    display: flex;
}

.modal__content {
    background: var(--bg-color);
    border-radius: var(--border-radius-lg);
    max-width: 600px;
    width: 90%;
    max-height: 80vh;
    overflow: hidden;
    display: flex;
    flex-direction: column;
}

.modal__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--spacing-lg);
    border-bottom: 1px solid var(--border-color);
}

.modal__close {
    background: none;
    border: none;
    font-size: var(--font-size-xl);
    cursor: pointer;
    padding: var(--spacing-xs);
}

.modal__body {
    flex: 1;
    padding: var(--spacing-lg);
    overflow-y: auto;
}

.modal__footer {
    padding: var(--spacing-lg);
    border-top: 1px solid var(--border-color);
    display: flex;
    align-items: center;
    justify-content: space-between;
}

/* Responsive Design */
@media (max-width: 768px) {
    .hero__container {
        grid-template-columns: 1fr;
        text-align: center;
    }
    
    .products__filters {
        flex-direction: column;
        gap: var(--spacing-md);
    }
    
    .products__grid {
        grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    }
    
    .nav__menu {
        display: none;
    }
}

/* Loading States */
.loading {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--spacing-xl);
    color: var(--text-light);
}

.loading::after {
    content: '';
    width: 20px;
    height: 20px;
    border: 2px solid var(--border-color);
    border-top: 2px solid var(--primary-color);
    border-radius: 50%;
    animation: spin 1s linear infinite;
    margin-left: var(--spacing-sm);
}

@keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
}

/* Utility Classes */
.text-center { text-align: center; }
.text-left { text-align: left; }
.text-right { text-align: right; }

.mb-0 { margin-bottom: 0; }
.mb-1 { margin-bottom: var(--spacing-xs); }
.mb-2 { margin-bottom: var(--spacing-sm); }
.mb-3 { margin-bottom: var(--spacing-md); }
.mb-4 { margin-bottom: var(--spacing-lg); }

.hidden { display: none !important; }
.visible { display: block !important; }'''
    
    with open('frontend/assets/css/main.css', 'w', encoding='utf-8') as f:
        f.write(css_content)
    
    # Main JavaScript
    js_content = '''// CompuÓptica E-commerce Main Application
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
});'''
    
    with open('frontend/assets/js/app.js', 'w', encoding='utf-8') as f:
        f.write(js_content)
    
    print("✅ Created frontend structure")

def create_services():
    """Create service files."""
    
    # Siigo Service
    siigo_service = '''"""Siigo Integration Service - Replaces Edge Functions"""
import requests
import json
from datetime import datetime, timedelta
from typing import Dict, List, Optional

from models import Order, Product, SyncLog, db

class SiigoService:
    def __init__(self, config):
        self.base_url = config.SIIGO_API_URL
        self.username = config.SIIGO_USERNAME
        self.access_key = config.SIIGO_ACCESS_KEY
        self.access_token = None
        self.token_expiry = None
    
    def authenticate(self) -> bool:
        """Authenticate with Siigo API."""
        try:
            response = requests.post(f"{self.base_url}/auth", 
                json={
                    'username': self.username,
                    'access_key': self.access_key
                },
                headers={'Partner-Id': 'CompuOpticaEcommerce'}
            )
            
            if response.ok:
                data = response.json()
                self.access_token = data['access_token']
                self.token_expiry = datetime.now() + timedelta(seconds=data['expires_in'])
                return True
            return False
        except Exception as e:
            print(f"Siigo authentication error: {e}")
            return False
    
    def ensure_authenticated(self):
        """Ensure we have a valid access token."""
        if not self.access_token or datetime.now() >= self.token_expiry:
            if not self.authenticate():
                raise Exception("Failed to authenticate with Siigo")
    
    def make_request(self, endpoint: str, method: str = 'GET', data: dict = None):
        """Make authenticated request to Siigo API."""
        self.ensure_authenticated()
        
        headers = {
            'Authorization': f'Bearer {self.access_token}',
            'Content-Type': 'application/json',
            'Partner-Id': 'CompuOptica_Colombia'
        }
        
        url = f"{self.base_url}{endpoint}"
        
        if method == 'GET':
            response = requests.get(url, headers=headers)
        elif method == 'POST':
            response = requests.post(url, headers=headers, json=data)
        elif method == 'PUT':
            response = requests.put(url, headers=headers, json=data)
        elif method == 'DELETE':
            response = requests.delete(url, headers=headers)
        else:
            raise ValueError(f"Unsupported HTTP method: {method}")
        
        if not response.ok:
            raise Exception(f"Siigo API error: {response.status_code} - {response.text}")
        
        return response.json()
    
    def create_purchase(self, order: Order) -> Dict:
        """Create purchase in Siigo for completed order."""
        try:
            # Get customer data
            customer_id = order.user.identification if order.user else order.customer_email
            
            # Prepare purchase data for Siigo
            purchase_data = {
                "document": {"id": 24446},  # Default purchase document type
                "date": datetime.now().strftime('%Y-%m-%d'),
                "supplier": {
                    "identification": customer_id,
                    "branch_office": 0
                },
                "provider_invoice": {
                    "prefix": "CO",
                    "number": order.order_number
                },
                "observations": f"Compra CompuÓptica #{order.order_number}",
                "items": [],
                "payments": [{
                    "id": 5638,  # Default payment method for purchases
                    "value": order.total
                }]
            }
            
            # Add items
            for item in order.items:
                if not item.product.siigo_code:
                    raise Exception(f"Product {item.product.name} has no Siigo code")
                
                purchase_data["items"].append({
                    "code": item.product.siigo_code,
                    "quantity": item.quantity,
                    "price": item.unit_price_cents / 100,
                    "taxes": [{"id": 13156}]  # IVA 19%
                })
            
            # Create purchase in Siigo
            result = self.make_request('/v1/purchases', 'POST', purchase_data)
            
            # Update order
            order.siigo_synced = True
            order.siigo_invoice_id = result['id']
            order.siigo_synced_at = datetime.now()
            order.sync_error = None
            order.sync_error_at = None
            order.save()
            
            return {"success": True, "siigo_id": result['id']}
            
        except Exception as e:
            # Log error
            order.sync_error = str(e)
            order.sync_error_at = datetime.now()
            order.save()
            
            return {"success": False, "error": str(e)}
    
    def sync_pending_orders(self) -> Dict:
        """Sync all pending orders to Siigo."""
        start_time = datetime.now()
        processed = 0
        synced = 0
        errors = []
        
        # Log sync start
        log = SyncLog(
            job_name='siigo-sync-sales',
            status='running'
        ).save()
        
        try:
            # Get pending orders
            pending_orders = Order.query.filter(
                Order.siigo_synced == False,
                Order.status == 'completed'
            ).limit(20).all()
            
            for order in pending_orders:
                processed += 1
                result = self.create_purchase(order)
                
                if result['success']:
                    synced += 1
                else:
                    errors.append({
                        'order_number': order.order_number,
                        'error': result['error']
                    })
            
            # Update log
            duration = (datetime.now() - start_time).total_seconds() * 1000
            log.status = 'success'
            log.completed_at = datetime.now()
            log.duration_ms = int(duration)
            log.records_processed = processed
            log.records_updated = synced
            log.save()
            
            return {
                'success': True,
                'processed': processed,
                'synced': synced,
                'errors': errors,
                'duration': duration
            }
            
        except Exception as e:
            # Update log with error
            log.status = 'error'
            log.completed_at = datetime.now()
            log.error_message = str(e)
            log.save()
            
            return {
                'success': False,
                'error': str(e),
                'processed': processed,
                'synced': synced
            }
'''
    
    with open('api/services/siigo_service.py', 'w', encoding='utf-8') as f:
        f.write(siigo_service)
    
    print("✅ Created Siigo service")

def create_cron_scripts():
    """Create cron scripts to replace Edge Functions."""
    
    # Siigo sync script
    sync_script = '''#!/usr/bin/env python3
"""
Siigo Sync Cron Job
Replaces the Edge Function for syncing orders
Run every 30 minutes: */30 * * * * /path/to/sync_siigo.py
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from api.app import create_app
from api.services.siigo_service import SiigoService

def main():
    """Main sync function."""
    app = create_app('production')
    
    with app.app_context():
        siigo = SiigoService(app.config)
        result = siigo.sync_pending_orders()
        
        if result['success']:
            print(f"✅ Sync completed: {result['synced']}/{result['processed']} orders synced")
        else:
            print(f"❌ Sync failed: {result['error']}")
            sys.exit(1)

if __name__ == '__main__':
    main()
'''
    
    with open('cron/sync_siigo.py', 'w', encoding='utf-8') as f:
        f.write(sync_script)
    
    # Make it executable
    os.chmod('cron/sync_siigo.py', 0o755)
    
    print("✅ Created cron scripts")

def create_deployment_files():
    """Create deployment and configuration files."""
    
    # Docker files
    dockerfile = '''FROM python:3.11-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \\
    gcc \\
    default-libmysqlclient-dev \\
    pkg-config \\
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY api/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application
COPY api/ ./api/
COPY frontend/ ./frontend/
COPY database/ ./database/

# Create uploads directory
RUN mkdir -p uploads/products uploads/users

# Set permissions
RUN chmod +x api/app.py

EXPOSE 5000

CMD ["gunicorn", "--bind", "0.0.0.0:5000", "--workers", "4", "api.app:create_app()"]
'''
    
    with open('Dockerfile', 'w', encoding='utf-8') as f:
        f.write(dockerfile)
    
    # Docker Compose
    docker_compose = '''version: '3.8'

services:
  web:
    build: .
    ports:
      - "5000:5000"
    environment:
      - FLASK_ENV=production
      - MYSQL_HOST=db
      - MYSQL_USER=compuoptica
      - MYSQL_PASSWORD=secure_password
      - MYSQL_DATABASE=compuoptica_ecommerce
      - REDIS_URL=redis://redis:6379/0
    depends_on:
      - db
      - redis
    volumes:
      - ./uploads:/app/uploads
      - ./logs:/app/logs

  db:
    image: mysql:8.0
    environment:
      - MYSQL_ROOT_PASSWORD=root_password
      - MYSQL_DATABASE=compuoptica_ecommerce
      - MYSQL_USER=compuoptica
      - MYSQL_PASSWORD=secure_password
    volumes:
      - mysql_data:/var/lib/mysql
      - ./database/schema.sql:/docker-entrypoint-initdb.d/schema.sql
    ports:
      - "3306:3306"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./frontend:/usr/share/nginx/html
      - ./uploads:/usr/share/nginx/html/uploads
    depends_on:
      - web

volumes:
  mysql_data:
'''
    
    with open('docker-compose.yml', 'w', encoding='utf-8') as f:
        f.write(docker_compose)
    
    # Environment file template
    env_template = '''# CompuÓptica E-commerce Environment Configuration
# Copy to .env and fill in your values

# Flask Configuration
FLASK_ENV=production
SECRET_KEY=your-secret-key-here
JWT_SECRET_KEY=your-jwt-secret-here

# Database Configuration
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=compuoptica_user
MYSQL_PASSWORD=your-mysql-password
MYSQL_DATABASE=compuoptica_ecommerce

# Redis Configuration
REDIS_URL=redis://localhost:6379/0

# Siigo API Configuration
SIIGO_API_URL=https://api.siigo.com
SIIGO_USERNAME=your-siigo-username
SIIGO_ACCESS_KEY=your-siigo-access-key

# Wompi Payment Configuration
WOMPI_API_URL=https://production.wompi.co/v1
WOMPI_PUBLIC_KEY=your-wompi-public-key
WOMPI_PRIVATE_KEY=your-wompi-private-key
WOMPI_EVENTS_SECRET=your-wompi-events-secret

# Email Configuration
MAIL_SERVER=smtp.gmail.com
MAIL_PORT=587
MAIL_USE_TLS=true
MAIL_USERNAME=your-email@gmail.com
MAIL_PASSWORD=your-app-password
MAIL_DEFAULT_SENDER=noreply@compuoptica.com

# File Upload Configuration
UPLOAD_FOLDER=uploads
MAX_CONTENT_LENGTH=16777216

# CORS Configuration
CORS_ORIGINS=https://compuoptica.com,https://www.compuoptica.com

# Analytics
GOOGLE_ANALYTICS_ID=your-ga-id
'''
    
    with open('.env.example', 'w', encoding='utf-8') as f:
        f.write(env_template)
    
    print("✅ Created deployment files")

def main():
    """Generate complete Python/PHP structure."""
    print("🚀 Generating CompuÓptica Python/PHP Structure...")
    print("=" * 50)
    
    create_directories()
    create_api_files()
    create_routes()
    create_frontend()
    create_services()
    create_cron_scripts()
    create_deployment_files()
    
    print("=" * 50)
    print("✅ STRUCTURE GENERATION COMPLETE!")
    print()
    print("📁 Generated Structure:")
    print("├── api/                 # Python Flask backend")
    print("├── frontend/            # Vanilla JS frontend")
    print("├── database/            # MySQL schema")
    print("├── cron/                # Background jobs")
    print("├── uploads/             # File storage")
    print("└── docker-compose.yml   # Deployment config")
    print()
    print("🎯 Next Steps:")
    print("1. Copy .env.example to .env and configure")
    print("2. Run: docker-compose up -d")
    print("3. Import database: mysql < database/schema.sql")
    print("4. Setup cron jobs from cron/ directory")
    print("5. Configure web server to serve frontend/")

if __name__ == '__main__':
    main()
'''
with open('api/generate_structure.py', 'w', encoding='utf-8') as f:
    f.write(create_structure_content)
print("✅ Created structure generator script")'''