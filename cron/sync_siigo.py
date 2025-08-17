#!/usr/bin/env python3
"""
Siigo Sync Cron Job
Replaces the Edge Function for syncing orders
Run every 30 minutes: */30 * * * * /path/to/sync_siigo.py
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from api.app import create_app
from api.services.siigo_service import SiigoService

def main():
    """Main sync function."""
    app = create_app('production')
    
    with app.app_context():
        siigo = SiigoService(app.config)
        result = siigo.sync_pending_orders()
        
        if result['success']:
            print(f"✅ Sync completed: {result['synced']}/{result['processed']} orders synced")
        else:
            print(f"❌ Sync failed: {result['error']}")
            sys.exit(1)

if __name__ == '__main__':
    main()
