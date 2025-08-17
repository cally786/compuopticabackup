"""
Product Models
Handles products, brands, categories, and images
"""

from sqlalchemy import func, text
from sqlalchemy.dialects.mysql import JSON
from sqlalchemy.ext.hybrid import hybrid_property

from . import db, BaseModel


class Brand(BaseModel):
    __tablename__ = 'brands'
    
    name = db.Column(db.String(255), nullable=False, index=True)
    description = db.Column(db.Text)
    logo_url = db.Column(db.Text)
    website_url = db.Column(db.Text)
    country_origin = db.Column(db.String(100))
    is_premium = db.Column(db.Boolean, default=False, index=True)
    
    # SEO Fields
    meta_title = db.Column(db.String(255))
    meta_description = db.Column(db.Text)
    slug = db.Column(db.String(255), unique=True, index=True)
    
    # Status
    is_active = db.Column(db.Boolean, default=True, index=True)
    
    # Relationships
    products = db.relationship('Product', backref='brand', lazy='dynamic')
    
    def __repr__(self):
        return f'<Brand {self.name}>'
    
    @classmethod
    def get_active(cls):
        """Get all active brands."""
        return cls.query.filter_by(is_active=True)
    
    @classmethod
    def get_premium(cls):
        """Get premium brands."""
        return cls.query.filter_by(is_premium=True, is_active=True)


class Category(BaseModel):
    __tablename__ = 'categories'
    
    name = db.Column(db.String(255), nullable=False, index=True)
    description = db.Column(db.Text)
    image_url = db.Column(db.Text)
    parent_id = db.Column(db.String(36), db.ForeignKey('categories.id'), index=True)
    level = db.Column(db.Integer, default=0)
    lft = db.Column(db.Integer, nullable=False)
    rgt = db.Column(db.Integer, nullable=False)
    
    # SEO Fields
    meta_title = db.Column(db.String(255))
    meta_description = db.Column(db.Text)
    slug = db.Column(db.String(255), unique=True, index=True)
    
    # Status
    is_active = db.Column(db.Boolean, default=True, index=True)
    
    # Relationships
    children = db.relationship('Category', backref=db.backref('parent', remote_side='Category.id'))
    products = db.relationship('Product', backref='category', lazy='dynamic')
    
    def __repr__(self):
        return f'<Category {self.name}>'
    
    @classmethod
    def get_root_categories(cls):
        """Get top-level categories."""
        return cls.query.filter_by(parent_id=None, is_active=True)
    
    @classmethod
    def get_active(cls):
        """Get all active categories."""
        return cls.query.filter_by(is_active=True)
    
    def get_descendants(self):
        """Get all descendant categories using nested set model."""
        return Category.query.filter(
            Category.lft > self.lft,
            Category.rgt < self.rgt,
            Category.is_active == True
        )
    
    def get_product_count(self):
        """Get count of products in this category and subcategories."""
        descendant_ids = [cat.id for cat in self.get_descendants()] + [self.id]
        return Product.query.filter(
            Product.category_id.in_(descendant_ids),
            Product.is_active == True,
            Product.is_deleted == False
        ).count()


class Product(BaseModel):
    __tablename__ = 'products'
    
    # Basic Info
    name = db.Column(db.String(255), nullable=False, index=True)
    description = db.Column(db.Text)
    sku = db.Column(db.String(100), unique=True, nullable=False, index=True)
    brand_id = db.Column(db.String(36), db.ForeignKey('brands.id'), nullable=False, index=True)
    category_id = db.Column(db.String(36), db.ForeignKey('categories.id'), nullable=False, index=True)
    
    # Pricing (in cents)
    price_cents = db.Column(db.Integer, nullable=False, index=True)
    sale_price_cents = db.Column(db.Integer)
    cost_cents = db.Column(db.Integer)
    
    # Inventory
    stock_quantity = db.Column(db.Integer, default=0, index=True)
    low_stock_threshold = db.Column(db.Integer, default=5)
    track_inventory = db.Column(db.Boolean, default=True)
    
    # Product Details
    specifications = db.Column(JSON)
    dimensions = db.Column(JSON)
    weight_grams = db.Column(db.Integer)
    
    # Status Flags
    is_featured = db.Column(db.Boolean, default=False, index=True)
    is_new = db.Column(db.Boolean, default=False)
    is_active = db.Column(db.Boolean, default=True, index=True)
    is_deleted = db.Column(db.Boolean, default=False)
    deleted_at = db.Column(db.DateTime)
    
    # SEO Fields
    meta_title = db.Column(db.String(255))
    meta_description = db.Column(db.Text)
    slug = db.Column(db.String(255), unique=True, index=True)
    
    # Search (MySQL FULLTEXT handled by triggers)
    search_text = db.Column(db.Text)
    
    # Variant Support
    technical_name = db.Column(db.String(255))
    commercial_name = db.Column(db.String(255))
    short_description = db.Column(db.Text)
    variant_parent_id = db.Column(db.String(36), db.ForeignKey('products.id'), index=True)
    variant_type = db.Column(db.Enum('standalone', 'parent', 'variant'), default='standalone')
    variant_attributes = db.Column(JSON)
    position_in_variant = db.Column(db.Integer)
    
    # Siigo Integration
    siigo_id = db.Column(db.String(100), index=True)
    siigo_code = db.Column(db.String(100))
    siigo_synced = db.Column(db.Boolean, default=False, index=True)
    siigo_synced_at = db.Column(db.DateTime)
    
    # Relationships
    images = db.relationship('ProductImage', backref='product', lazy='dynamic', 
                           cascade='all, delete-orphan')
    order_items = db.relationship('OrderItem', backref='product', lazy='dynamic')
    visits = db.relationship('ProductVisit', backref='product', lazy='dynamic')
    variants = db.relationship('Product', backref=db.backref('variant_parent', remote_side='Product.id'))
    
    def __repr__(self):
        return f'<Product {self.name}>'
    
    @hybrid_property
    def price(self):
        """Get price in decimal format."""
        return self.price_cents / 100 if self.price_cents else 0
    
    @hybrid_property
    def sale_price(self):
        """Get sale price in decimal format."""
        return self.sale_price_cents / 100 if self.sale_price_cents else None
    
    @hybrid_property
    def effective_price(self):
        """Get the effective selling price (sale price if available, otherwise regular price)."""
        return self.sale_price if self.sale_price_cents else self.price
    
    @hybrid_property
    def is_on_sale(self):
        """Check if product is on sale."""
        return self.sale_price_cents is not None and self.sale_price_cents < self.price_cents
    
    @hybrid_property
    def discount_percentage(self):
        """Calculate discount percentage."""
        if self.is_on_sale:
            return round(((self.price_cents - self.sale_price_cents) / self.price_cents) * 100, 2)
        return 0
    
    @hybrid_property
    def is_low_stock(self):
        """Check if product has low stock."""
        return self.stock_quantity <= self.low_stock_threshold if self.track_inventory else False
    
    @hybrid_property
    def is_in_stock(self):
        """Check if product is in stock."""
        return self.stock_quantity > 0 if self.track_inventory else True
    
    def get_primary_image(self):
        """Get primary product image."""
        return self.images.filter_by(is_primary=True, is_active=True).first()
    
    def get_all_images(self):
        """Get all active images ordered by display order."""
        return self.images.filter_by(is_active=True).order_by(ProductImage.display_order)
    
    def update_stock(self, quantity_change, reason="manual"):
        """Update stock quantity with tracking."""
        old_quantity = self.stock_quantity
        self.stock_quantity += quantity_change
        
        # Ensure stock doesn't go negative
        if self.stock_quantity < 0:
            self.stock_quantity = 0
        
        # Log the change in audit_logs would be handled by triggers
        return self.save()
    
    def reserve_stock(self, quantity):
        """Reserve stock for an order."""
        if not self.track_inventory:
            return True
            
        if self.stock_quantity >= quantity:
            self.stock_quantity -= quantity
            return self.save()
        return False
    
    def release_stock(self, quantity):
        """Release reserved stock."""
        if self.track_inventory:
            self.stock_quantity += quantity
            return self.save()
        return True
    
    @classmethod
    def search(cls, query, category_id=None, brand_id=None, min_price=None, max_price=None, 
               in_stock_only=False, featured_only=False, limit=50, offset=0):
        """Advanced product search with filters."""
        
        # Base query for active, non-deleted products
        q = cls.query.filter(
            cls.is_active == True,
            cls.is_deleted == False
        )
        
        # Text search using FULLTEXT index
        if query:
            q = q.filter(text(f"MATCH(search_text) AGAINST('{query}' IN BOOLEAN MODE)"))
        
        # Filters
        if category_id:
            q = q.filter(cls.category_id == category_id)
        
        if brand_id:
            q = q.filter(cls.brand_id == brand_id)
        
        if min_price is not None:
            q = q.filter(cls.price_cents >= min_price * 100)
        
        if max_price is not None:
            q = q.filter(cls.price_cents <= max_price * 100)
        
        if in_stock_only:
            q = q.filter(cls.stock_quantity > 0)
        
        if featured_only:
            q = q.filter(cls.is_featured == True)
        
        # Order by relevance and created date
        q = q.order_by(cls.is_featured.desc(), cls.created_at.desc())
        
        return q.offset(offset).limit(limit)
    
    @classmethod
    def get_featured(cls, limit=10):
        """Get featured products."""
        return cls.query.filter(
            cls.is_featured == True,
            cls.is_active == True,
            cls.is_deleted == False
        ).order_by(cls.created_at.desc()).limit(limit)
    
    @classmethod
    def get_new_arrivals(cls, limit=10):
        """Get new arrival products."""
        return cls.query.filter(
            cls.is_new == True,
            cls.is_active == True,
            cls.is_deleted == False
        ).order_by(cls.created_at.desc()).limit(limit)
    
    @classmethod
    def get_low_stock_products(cls):
        """Get products with low stock."""
        return cls.query.filter(
            cls.stock_quantity <= cls.low_stock_threshold,
            cls.track_inventory == True,
            cls.is_active == True,
            cls.is_deleted == False
        )
    
    def to_dict_detailed(self):
        """Convert to detailed dictionary with relationships."""
        data = self.to_dict()
        data.update({
            'price': self.price,
            'sale_price': self.sale_price,
            'effective_price': self.effective_price,
            'is_on_sale': self.is_on_sale,
            'discount_percentage': self.discount_percentage,
            'is_low_stock': self.is_low_stock,
            'is_in_stock': self.is_in_stock,
            'brand': self.brand.to_dict() if self.brand else None,
            'category': self.category.to_dict() if self.category else None,
            'images': [img.to_dict() for img in self.get_all_images()],
            'primary_image': self.get_primary_image().to_dict() if self.get_primary_image() else None
        })
        return data


class ProductImage(BaseModel):
    __tablename__ = 'product_images'
    
    product_id = db.Column(db.String(36), db.ForeignKey('products.id'), index=True)
    url = db.Column(db.Text, nullable=False)
    webp_url = db.Column(db.Text)
    avif_url = db.Column(db.Text)
    thumbnail_url = db.Column(db.Text)
    alt_text = db.Column(db.String(255))
    title = db.Column(db.String(255))
    caption = db.Column(db.Text)
    image_type = db.Column(db.String(50), default='product')
    display_order = db.Column(db.Integer, default=0, index=True)
    width = db.Column(db.Integer)
    height = db.Column(db.Integer)
    file_size_bytes = db.Column(db.BigInteger)
    format = db.Column(db.String(10))
    storage_path = db.Column(db.Text)
    mime_type = db.Column(db.String(100))
    is_primary = db.Column(db.Boolean, default=False, index=True)
    
    # Variant Image Sharing
    family_id = db.Column(db.String(36), index=True)
    image_scope = db.Column(db.String(50))
    color_group = db.Column(db.String(50))
    design_group = db.Column(db.String(50))
    applies_to_attributes = db.Column(JSON)
    sharing_strategy = db.Column(db.String(50))
    is_catalog_image = db.Column(db.Boolean, default=True)
    catalog_priority = db.Column(db.Integer, default=0)
    
    is_active = db.Column(db.Boolean, default=True, index=True)
    
    def __repr__(self):
        return f'<ProductImage {self.id}>'
    
    def set_as_primary(self):
        """Set this image as primary for the product."""
        # Remove primary flag from other images
        ProductImage.query.filter(
            ProductImage.product_id == self.product_id,
            ProductImage.id != self.id
        ).update({'is_primary': False})
        
        self.is_primary = True
        return self.save()
    
    @classmethod
    def get_by_product(cls, product_id, active_only=True):
        """Get images for a specific product."""
        q = cls.query.filter_by(product_id=product_id)
        if active_only:
            q = q.filter_by(is_active=True)
        return q.order_by(cls.display_order)