"""Product routes - catalog, search, product details"""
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
