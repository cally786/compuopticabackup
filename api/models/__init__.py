"""
CompuÓptica E-commerce Models
SQLAlchemy models mirroring the MySQL schema
"""

from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from sqlalchemy import func
import uuid

db = SQLAlchemy()
migrate = Migrate()


def generate_uuid():
    """Generate a new UUID string."""
    return str(uuid.uuid4())


# Base model with common fields
class BaseModel(db.Model):
    __abstract__ = True
    
    id = db.Column(db.String(36), primary_key=True, default=generate_uuid)
    created_at = db.Column(db.DateTime, default=func.now())
    updated_at = db.Column(db.DateTime, default=func.now(), onupdate=func.now())
    
    def to_dict(self):
        """Convert model to dictionary."""
        return {c.name: getattr(self, c.name) for c in self.__table__.columns}
    
    def save(self):
        """Save instance to database."""
        db.session.add(self)
        db.session.commit()
        return self
    
    def delete(self):
        """Delete instance from database."""
        db.session.delete(self)
        db.session.commit()


# Import all models
from .user import UserProfile
from .product import Brand, Category, Product, ProductImage
from .order import Order, OrderItem, OrderStatusHistory
from .analytics import ProductVisit, UserSession, AuditLog, SyncLog

__all__ = [
    'db',
    'migrate',
    'BaseModel',
    'UserProfile',
    'Brand',
    'Category', 
    'Product',
    'ProductImage',
    'Order',
    'OrderItem',
    'OrderStatusHistory',
    'ProductVisit',
    'UserSession',
    'AuditLog',
    'SyncLog'
]