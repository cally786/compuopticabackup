"""Analytics Models - User Sessions, Product Visits, Audit Logs"""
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
