"""Route registration for all API endpoints"""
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
