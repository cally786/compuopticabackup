"""
Wompi Payment Service - Colombian Payment Gateway Integration
Replaces the original Wompi React integration
"""

import requests
import hashlib
import hmac
import json
from datetime import datetime, timedelta
from typing import Dict, Optional

from models import Order, db


class WompiService:
    def __init__(self, config):
        self.public_key = config.WOMPI_PUBLIC_KEY
        self.private_key = config.WOMPI_PRIVATE_KEY
        self.events_secret = config.WOMPI_EVENTS_SECRET
        self.base_url = config.WOMPI_API_URL
        self.sandbox = 'test' in self.public_key.lower()
    
    def create_payment_source(self, card_data: Dict) -> Dict:
        """Create a payment source (tokenize card)."""
        try:
            payload = {
                "type": "CARD",
                "token": card_data.get('token'),
                "customer_email": card_data.get('customer_email'),
                "acceptance_token": card_data.get('acceptance_token')
            }
            
            response = requests.post(
                f"{self.base_url}/payment_sources",
                json=payload,
                headers={
                    'Authorization': f'Bearer {self.public_key}',
                    'Content-Type': 'application/json'
                }
            )
            
            if response.ok:
                return {'success': True, 'data': response.json()}
            else:
                return {'success': False, 'error': response.json()}
                
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    def create_transaction(self, order: Order, payment_source_id: str, 
                         installments: int = 1) -> Dict:
        """Create a payment transaction."""
        try:
            # Calculate amount in cents
            amount_in_cents = int(order.total_cents)
            
            # Create reference
            reference = f"CO-{order.order_number}-{int(datetime.now().timestamp())}"
            
            # Prepare transaction data
            payload = {
                "amount_in_cents": amount_in_cents,
                "currency": "COP",
                "customer_email": order.customer_email,
                "payment_method": {
                    "type": "CARD",
                    "installments": installments
                },
                "payment_source_id": payment_source_id,
                "redirect_url": f"https://compuoptica.com/payment/return?order={order.id}",
                "reference": reference,
                "customer_data": {
                    "phone_number": order.customer_phone or "",
                    "full_name": order.customer_name,
                    "legal_id": order.user.identification if order.user else order.customer_email,
                    "legal_id_type": "CC"
                },
                "shipping_address": self._format_address(order.shipping_address)
            }
            
            # Create signature
            signature = self._create_signature(reference, amount_in_cents)
            payload["signature"] = signature
            
            response = requests.post(
                f"{self.base_url}/transactions",
                json=payload,
                headers={
                    'Authorization': f'Bearer {self.private_key}',
                    'Content-Type': 'application/json'
                }
            )
            
            if response.ok:
                transaction_data = response.json()
                
                # Update order with payment information
                order.payment_id = transaction_data['data']['id']
                order.payment_data = transaction_data['data']
                order.payment_status = 'processing'
                order.save()
                
                return {'success': True, 'data': transaction_data['data']}
            else:
                error_data = response.json()
                return {'success': False, 'error': error_data}
                
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    def get_transaction(self, transaction_id: str) -> Dict:
        """Get transaction status."""
        try:
            response = requests.get(
                f"{self.base_url}/transactions/{transaction_id}",
                headers={'Authorization': f'Bearer {self.public_key}'}
            )
            
            if response.ok:
                return {'success': True, 'data': response.json()['data']}
            else:
                return {'success': False, 'error': response.json()}
                
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    def process_webhook(self, payload: Dict, signature: str) -> Dict:
        """Process Wompi webhook events."""
        try:
            # Verify webhook signature
            if not self._verify_webhook_signature(payload, signature):
                return {'success': False, 'error': 'Invalid signature'}
            
            event = payload.get('event')
            transaction_data = payload.get('data', {}).get('transaction', {})
            
            if event == 'transaction.updated':
                return self._handle_transaction_update(transaction_data)
            
            return {'success': True, 'message': 'Event processed'}
            
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    def _handle_transaction_update(self, transaction_data: Dict) -> Dict:
        """Handle transaction status updates."""
        try:
            transaction_id = transaction_data.get('id')
            status = transaction_data.get('status')
            
            # Find order by payment ID
            order = Order.query.filter_by(payment_id=transaction_id).first()
            if not order:
                return {'success': False, 'error': 'Order not found'}
            
            # Update order based on transaction status
            if status == 'APPROVED':
                order.payment_status = 'completed'
                order.status = 'confirmed'
                order.confirmed_at = datetime.now()
                
                # Reserve stock for order items
                for item in order.items:
                    item.product.reserve_stock(item.quantity)
                
            elif status == 'DECLINED':
                order.payment_status = 'failed'
                order.status = 'cancelled'
                order.cancelled_at = datetime.now()
                
            elif status == 'VOIDED':
                order.payment_status = 'refunded'
                order.status = 'cancelled'
                order.cancelled_at = datetime.now()
                
                # Release reserved stock
                for item in order.items:
                    item.product.release_stock(item.quantity)
            
            # Update payment data
            order.payment_data = transaction_data
            order.save()
            
            # Add status history
            order.add_status_change(
                order.status,
                f"Payment {status.lower()} via Wompi",
                automatic=True
            )
            
            return {'success': True, 'order_id': order.id, 'status': status}
            
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    def get_acceptance_token(self) -> Dict:
        """Get Wompi acceptance token for legal terms."""
        try:
            response = requests.get(
                f"{self.base_url}/merchants/{self.public_key}",
                headers={'Authorization': f'Bearer {self.public_key}'}
            )
            
            if response.ok:
                merchant_data = response.json()['data']
                return {
                    'success': True,
                    'acceptance_token': merchant_data['presigned_acceptance']['acceptance_token'],
                    'permalink': merchant_data['presigned_acceptance']['permalink']
                }
            else:
                return {'success': False, 'error': response.json()}
                
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    def get_payment_methods(self) -> Dict:
        """Get available payment methods."""
        try:
            response = requests.get(
                f"{self.base_url}/payment_methods",
                headers={'Authorization': f'Bearer {self.public_key}'}
            )
            
            if response.ok:
                return {'success': True, 'data': response.json()}
            else:
                return {'success': False, 'error': response.json()}
                
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    def _create_signature(self, reference: str, amount_in_cents: int) -> str:
        """Create transaction signature."""
        concatenated_string = f"{reference}{amount_in_cents}COP{self.events_secret}"
        return hashlib.sha256(concatenated_string.encode()).hexdigest()
    
    def _verify_webhook_signature(self, payload: Dict, signature: str) -> bool:
        """Verify webhook signature."""
        try:
            payload_string = json.dumps(payload, separators=(',', ':'), sort_keys=True)
            expected_signature = hmac.new(
                self.events_secret.encode(),
                payload_string.encode(),
                hashlib.sha256
            ).hexdigest()
            
            return hmac.compare_digest(signature, expected_signature)
        except Exception:
            return False
    
    def _format_address(self, address_data: Dict) -> Dict:
        """Format address for Wompi API."""
        if isinstance(address_data, str):
            # If address is a string, parse it or use as-is
            return {
                "address_line_1": address_data,
                "country": "CO",
                "region": "Bogotá",
                "city": "Bogotá",
                "name": "Dirección de envío",
                "phone_number": "",
                "postal_code": "110111"
            }
        
        return {
            "address_line_1": address_data.get('street', ''),
            "address_line_2": address_data.get('apartment', ''),
            "country": "CO",
            "region": address_data.get('state', 'Bogotá'),
            "city": address_data.get('city', 'Bogotá'),
            "name": address_data.get('name', 'Dirección de envío'),
            "phone_number": address_data.get('phone', ''),
            "postal_code": address_data.get('postal_code', '110111')
        }
    
    def get_installments(self, amount_in_cents: int, card_bin: str = None) -> Dict:
        """Get available installment options."""
        try:
            params = {'amount_in_cents': amount_in_cents}
            if card_bin:
                params['card_bin'] = card_bin
            
            response = requests.get(
                f"{self.base_url}/payment_methods/card/installments",
                params=params,
                headers={'Authorization': f'Bearer {self.public_key}'}
            )
            
            if response.ok:
                return {'success': True, 'data': response.json()}
            else:
                return {'success': False, 'error': response.json()}
                
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    def validate_card(self, card_number: str) -> Dict:
        """Validate card number and get card info."""
        try:
            # Remove spaces and validate format
            clean_number = card_number.replace(' ', '').replace('-', '')
            
            if not clean_number.isdigit() or len(clean_number) < 13:
                return {'success': False, 'error': 'Número de tarjeta inválido'}
            
            # Get card BIN (first 6 digits)
            card_bin = clean_number[:6]
            
            response = requests.get(
                f"{self.base_url}/payment_methods/card/{card_bin}",
                headers={'Authorization': f'Bearer {self.public_key}'}
            )
            
            if response.ok:
                card_info = response.json()['data']
                return {
                    'success': True,
                    'bin': card_bin,
                    'brand': card_info.get('brand'),
                    'type': card_info.get('type'),
                    'category': card_info.get('category'),
                    'issuer': card_info.get('issuer', {}).get('name')
                }
            else:
                return {'success': False, 'error': 'Tarjeta no soportada'}
                
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    def create_payment_link(self, order: Order, expiration_time: int = 3600) -> Dict:
        """Create a payment link for the order."""
        try:
            amount_in_cents = int(order.total_cents)
            reference = f"CO-{order.order_number}-{int(datetime.now().timestamp())}"
            
            payload = {
                "amount_in_cents": amount_in_cents,
                "currency": "COP",
                "customer_email": order.customer_email,
                "reference": reference,
                "expiration_time": expiration_time,
                "redirect_url": f"https://compuoptica.com/order/confirmation?id={order.id}",
                "customer_data": {
                    "phone_number": order.customer_phone or "",
                    "full_name": order.customer_name
                }
            }
            
            response = requests.post(
                f"{self.base_url}/payment_links",
                json=payload,
                headers={
                    'Authorization': f'Bearer {self.private_key}',
                    'Content-Type': 'application/json'
                }
            )
            
            if response.ok:
                link_data = response.json()['data']
                
                # Update order with payment link
                order.payment_id = link_data['id']
                order.payment_data = link_data
                order.save()
                
                return {'success': True, 'data': link_data}
            else:
                return {'success': False, 'error': response.json()}
                
        except Exception as e:
            return {'success': False, 'error': str(e)}