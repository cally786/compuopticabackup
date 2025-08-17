"""Order Models - Orders, Order Items, Order Status History"""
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
