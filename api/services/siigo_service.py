"""Siigo Integration Service - Replaces Edge Functions"""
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
