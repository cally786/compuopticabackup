"""
CompuÓptica E-commerce API - Simplified Version
Basic Flask application for testing
"""

import os
from flask import Flask, jsonify
from flask_cors import CORS
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

def create_app():
    """Simple application factory."""
    
    app = Flask(__name__)
    
    # Basic configuration
    app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'dev-secret-key-change-in-production')
    app.config['DEBUG'] = True
    
    # CORS - Allow frontend to connect
    CORS(app, origins=['*'])  # For development only
    
    # Health check endpoint
    @app.route('/health')
    def health_check():
        return jsonify({
            'status': 'healthy',
            'service': 'compuoptica-api',
            'version': '1.0.0',
            'message': 'CompuÓptica E-commerce API is running!'
        })
    
    # API info endpoint
    @app.route('/api/info')
    def api_info():
        return jsonify({
            'name': 'CompuÓptica E-commerce API',
            'version': '1.0.0',
            'description': 'Python/Flask backend replacing Supabase',
            'status': 'running',
            'endpoints': {
                'health': '/health',
                'info': '/api/info',
                'products': '/api/products (coming soon)',
                'orders': '/api/orders (coming soon)',
                'auth': '/api/auth (coming soon)'
            }
        })
    
    # Test products endpoint
    @app.route('/api/products')
    def get_products():
        return jsonify({
            'products': [
                {
                    'id': '1',
                    'name': 'Gafas Oakley Holbrook',
                    'price': 250000,
                    'brand': 'Oakley',
                    'category': 'Sol',
                    'image': '/uploads/products/oakley-holbrook.jpg',
                    'in_stock': True
                },
                {
                    'id': '2', 
                    'name': 'Monturas Ray-Ban Aviator',
                    'price': 180000,
                    'brand': 'Ray-Ban',
                    'category': 'Graduadas',
                    'image': '/uploads/products/rayban-aviator.jpg',
                    'in_stock': True
                }
            ],
            'total': 2,
            'page': 1,
            'per_page': 10
        })
    
    # Test categories endpoint
    @app.route('/api/products/categories')
    def get_categories():
        return jsonify([
            {'id': '1', 'name': 'Sol', 'count': 45},
            {'id': '2', 'name': 'Graduadas', 'count': 32},
            {'id': '3', 'name': 'Lectura', 'count': 28}
        ])
    
    # Test brands endpoint
    @app.route('/api/products/brands')
    def get_brands():
        return jsonify([
            {'id': '1', 'name': 'Oakley', 'count': 15},
            {'id': '2', 'name': 'Ray-Ban', 'count': 25},
            {'id': '3', 'name': 'Persol', 'count': 12}
        ])
    
    # Error handlers
    @app.errorhandler(404)
    def not_found(error):
        return jsonify({'error': 'Resource not found'}), 404
    
    @app.errorhandler(500)
    def internal_error(error):
        return jsonify({'error': 'Internal server error'}), 500
    
    return app

if __name__ == '__main__':
    app = create_app()
    print("🚀 Starting CompuÓptica E-commerce API...")
    print("📍 Server running at: http://localhost:5000")
    print("🔗 Health check: http://localhost:5000/health")
    print("📊 API info: http://localhost:5000/api/info")
    print("🛒 Test products: http://localhost:5000/api/products")
    
    app.run(debug=True, host='0.0.0.0', port=5000)