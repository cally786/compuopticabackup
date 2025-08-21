"""
User Profile Model
Handles authentication and user management
"""

from sqlalchemy import func
from sqlalchemy.dialects.mysql import JSON
from werkzeug.security import generate_password_hash, check_password_hash
from flask_jwt_extended import create_access_token, create_refresh_token

from . import db, BaseModel


class UserProfile(BaseModel):
    __tablename__ = 'user_profiles'
    
    # Basic Info
    email = db.Column(db.String(255), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    first_name = db.Column(db.String(100), nullable=False)
    last_name = db.Column(db.String(100), nullable=False)
    phone = db.Column(db.String(20))
    birth_date = db.Column(db.Date)
    gender = db.Column(db.Enum('masculino', 'femenino', 'otro'))
    avatar_url = db.Column(db.Text)
    
    # Role and Status
    role = db.Column(db.Enum('admin', 'logistics', 'customer', 'guest'), 
                     default='customer', nullable=False, index=True)
    preferences = db.Column(JSON, default=lambda: {})
    email_verified = db.Column(db.Boolean, default=False)
    last_login = db.Column(db.DateTime)
    is_active = db.Column(db.Boolean, default=True, index=True)
    
    # Relationships
    orders = db.relationship('Order', backref='user', lazy='dynamic')
    sessions = db.relationship('UserSession', backref='user', lazy='dynamic')
    product_visits = db.relationship('ProductVisit', backref='user', lazy='dynamic')
    
    def __repr__(self):
        return f'<User {self.email}>'
    
    @property
    def full_name(self):
        """Get user's full name."""
        return f"{self.first_name} {self.last_name}"
    
    def set_password(self, password):
        """Hash and set password."""
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        """Check if provided password matches hash."""
        return check_password_hash(self.password_hash, password)
    
    def generate_tokens(self):
        """Generate JWT access and refresh tokens."""
        additional_claims = {
            'role': self.role,
            'email': self.email,
            'full_name': self.full_name
        }
        
        access_token = create_access_token(
            identity=self.id,
            additional_claims=additional_claims
        )
        refresh_token = create_refresh_token(identity=self.id)
        
        return {
            'access_token': access_token,
            'refresh_token': refresh_token,
            'user': self.to_dict_safe()
        }
    
    def to_dict_safe(self):
        """Convert to dict without sensitive data."""
        data = self.to_dict()
        # Remove sensitive fields
        data.pop('password_hash', None)
        return data
    
    def update_last_login(self):
        """Update last login timestamp."""
        self.last_login = func.now()
        db.session.commit()
    
    def is_admin(self):
        """Check if user is admin."""
        return self.role == 'admin'
    
    def is_admin_or_logistics(self):
        """Check if user is admin or logistics."""
        return self.role in ['admin', 'logistics']
    
    def can_access_admin(self):
        """Check if user can access admin functions."""
        return self.is_admin_or_logistics() and self.is_active
    
    @classmethod
    def create_user(cls, email, password, first_name, last_name, **kwargs):
        """Create a new user with proper validation."""
        
        # Check if email already exists
        if cls.query.filter_by(email=email).first():
            raise ValueError("Email already registered")
        
        user = cls(
            email=email,
            first_name=first_name,
            last_name=last_name,
            **kwargs
        )
        user.set_password(password)
        
        return user.save()
    
    @classmethod
    def authenticate(cls, email, password):
        """Authenticate user with email and password."""
        user = cls.query.filter_by(email=email, is_active=True).first()
        
        if user and user.check_password(password):
            user.update_last_login()
            return user
        
        return None
    
    @classmethod
    def get_by_email(cls, email):
        """Get user by email."""
        return cls.query.filter_by(email=email).first()
    
    @classmethod
    def get_active_users(cls):
        """Get all active users."""
        return cls.query.filter_by(is_active=True)
    
    @classmethod
    def get_users_by_role(cls, role):
        """Get users by role."""
        return cls.query.filter_by(role=role, is_active=True)
    
    @classmethod
    def get_user_stats(cls):
        """Get user statistics for admin dashboard."""
        from sqlalchemy import func, and_
        from datetime import datetime, timedelta
        
        thirty_days_ago = datetime.utcnow() - timedelta(days=30)
        seven_days_ago = datetime.utcnow() - timedelta(days=7)
        
        stats = db.session.query(
            func.count(cls.id).label('total_users'),
            func.sum(func.if_(cls.role == 'admin', 1, 0)).label('total_admins'),
            func.sum(func.if_(cls.role == 'customer', 1, 0)).label('total_customers'),
            func.sum(func.if_(cls.created_at >= thirty_days_ago, 1, 0)).label('new_users_this_month'),
            func.sum(func.if_(cls.last_login >= seven_days_ago, 1, 0)).label('active_users_this_week')
        ).filter(cls.is_active == True).first()
        
        return {
            'total_users': stats.total_users or 0,
            'total_admins': stats.total_admins or 0,
            'total_customers': stats.total_customers or 0,
            'new_users_this_month': stats.new_users_this_month or 0,
            'active_users_this_week': stats.active_users_this_week or 0
        }