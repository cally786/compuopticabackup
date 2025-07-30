# CompuÓptica E-commerce - Comprehensive Test Scenarios

## Overview
This document provides comprehensive test scenarios to validate that optimization doesn't break functionality in the CompuÓptica e-commerce application. These tests cover all critical user paths, performance benchmarks, error conditions, integrations, and state management.

## Test Environment Configuration

### Prerequisites
- Node.js 18+ installed
- Supabase project configured with proper environment variables
- SIIGO API credentials configured
- Wompi payment gateway test credentials
- PostgreSQL database with test data
- Email service provider configured

### Environment Variables Required
```bash
VITE_SUPABASE_URL=https://vwcnljszwldodinycxvc.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
VITE_WOMPI_PUBLIC_KEY=pub_test_xxxxxxxxxx
VITE_WOMPI_PRIVATE_KEY=prv_test_xxxxxxxxxx
VITE_WOMPI_INTEGRITY_KEY=test_integrity_key
VITE_WOMPI_ENVIRONMENT=sandbox
```

---

## 1. Critical Test Scenarios

### 1.1 Complete Customer Purchase Flow Test Cases

#### Test Case 1.1.1: Happy Path Purchase Flow
**Objective**: Verify complete purchase from product discovery to order confirmation

**Pre-conditions**:
- Clean browser state (no cart, no user session)
- Test products available in inventory
- Payment gateway in sandbox mode

**Test Steps**:
1. **Homepage Navigation**
   - Navigate to `/`
   - Verify hero section loads
   - Verify featured products display
   - Expected: Page loads within 3 seconds

2. **Product Catalog Browsing**
   - Navigate to `/catalog`
   - Apply filter: Brand = "Ray-Ban"
   - Apply filter: Price range = $100,000 - $500,000 COP
   - Verify filtered results display
   - Expected: 3-15 products displayed, filter applied correctly

3. **Product Detail View**
   - Click on first product from filtered results
   - Navigate to `/product/:id`
   - Verify product images gallery loads
   - Verify product specifications display
   - Verify price display (including tax)
   - Expected: All product data displays correctly

4. **Add to Cart**
   - Select quantity: 1
   - Click "Agregar al Carrito"
   - Verify cart drawer opens
   - Verify product appears in cart
   - Expected: Cart item count updates, total calculates correctly

5. **Cart Review**
   - Navigate to `/cart`
   - Verify cart items display
   - Update quantity to 2
   - Verify total updates
   - Expected: Subtotal, tax, shipping calculated correctly

6. **Checkout Initiation**
   - Click "Proceder al Pago"
   - Navigate to `/checkout`
   - Expected: Redirect to checkout page

7. **Shipping Information**
   - Fill shipping form:
     - First Name: "Juan"
     - Last Name: "Pérez"
     - Email: "juan.perez@test.com"
     - Phone: "3001234567"
     - ID Number: "12345678"
     - Address: "Carrera 10 #20-30"
     - City: "Bogotá"
     - Department: "Cundinamarca"
   - Expected: Form validates, shipping options display

8. **Payment Processing**
   - Select payment method: Credit Card
   - Complete Wompi payment widget
   - Use test card: 4242424242424242
   - Expected: Payment processes successfully

9. **Order Confirmation**
   - Redirect to `/order-confirmation/:orderId`
   - Verify order summary displays
   - Verify order number generated
   - Expected: Order confirmation page loads with correct details

**Success Criteria**:
- Complete flow completes within 5 minutes
- No JavaScript errors in console
- All prices calculate correctly
- Cart persists between page refreshes
- Order is created in database
- Email confirmation sent

#### Test Case 1.1.2: Guest Checkout Flow
**Test Steps**: Same as 1.1.1 but without user authentication
**Expected**: Guest can complete purchase without creating account

#### Test Case 1.1.3: Mobile Purchase Flow
**Test Steps**: Same as 1.1.1 on mobile viewport (375px width)
**Expected**: All functionality works on mobile devices

### 1.2 Admin Product Management Test Cases

#### Test Case 1.2.1: Admin Login and Dashboard Access
**Pre-conditions**:
- Admin credentials available
- Admin user exists in database

**Test Steps**:
1. Navigate to `/admin/login`
2. Enter admin credentials
3. Click "Iniciar Sesión"
4. Verify redirect to `/admin`
5. Verify dashboard widgets load

**Success Criteria**:
- Authentication successful
- Dashboard loads within 3 seconds
- All dashboard metrics display

#### Test Case 1.2.2: Product Creation and Management
**Test Steps**:
1. Navigate to `/admin/products`
2. Click "Crear Producto"
3. Fill product form:
   - Name: "Test Product"
   - Brand: "Test Brand"
   - Category: "Gafas de Sol"
   - Price: 150000
   - Description: "Test description"
4. Upload product image
5. Save product
6. Verify product appears in product list

**Success Criteria**:
- Product created successfully
- Product data saved correctly
- Image uploaded and displays
- Product searchable in catalog

#### Test Case 1.2.3: Bulk Product Import from SIIGO
**Test Steps**:
1. Navigate to `/admin/products/siigo`
2. Click "Sincronizar con SIIGO"
3. Monitor sync progress
4. Verify products imported
5. Check for sync errors

**Success Criteria**:
- SIIGO sync completes successfully
- Products imported with correct data
- Stock quantities updated
- Price information accurate

### 1.3 Inventory Sync Verification Scenarios

#### Test Case 1.3.1: Real-time Stock Updates
**Test Steps**:
1. Note current stock for test product
2. Simulate sale in SIIGO system
3. Trigger inventory sync
4. Verify stock updated in CompuÓptica
5. Check product availability on frontend

**Success Criteria**:
- Stock updates within 5 minutes
- Out-of-stock products marked unavailable
- Stock warnings display correctly

#### Test Case 1.3.2: Stock Validation During Checkout
**Test Steps**:
1. Add product to cart with quantity near stock limit
2. Simulate stock decrease in SIIGO
3. Proceed to checkout
4. Verify stock validation occurs
5. Handle insufficient stock scenario

**Success Criteria**:
- Stock validated before payment
- User notified of stock changes
- Checkout prevented if insufficient stock

---

## 2. Performance Benchmarks

### 2.1 Page Load Time Expectations

| Page | Target Load Time | Maximum Acceptable |
|------|-----------------|-------------------|
| Homepage (/) | < 2 seconds | 3 seconds |
| Catalog (/catalog) | < 2.5 seconds | 4 seconds |
| Product Detail | < 2 seconds | 3 seconds |
| Cart Page | < 1.5 seconds | 2 seconds |
| Checkout | < 2 seconds | 3 seconds |
| Admin Dashboard | < 3 seconds | 4 seconds |

### 2.2 API Response Time Expectations

| Endpoint Type | Target Response Time | Maximum Acceptable |
|---------------|---------------------|-------------------|
| Product Search | < 500ms | 1 second |
| Cart Operations | < 300ms | 500ms |
| User Authentication | < 1 second | 2 seconds |
| Payment Processing | < 3 seconds | 5 seconds |
| SIIGO Sync | < 30 seconds | 60 seconds |

### 2.3 Database Query Performance Baselines

```sql
-- Product catalog query (should execute in < 100ms)
SELECT p.*, b.name as brand_name, c.name as category_name
FROM products p
JOIN brands b ON p.brand_id = b.id
JOIN categories c ON p.category_id = c.id
WHERE p.is_active = true
LIMIT 20;

-- Cart validation query (should execute in < 50ms)
SELECT id, stock_quantity, price_cents
FROM products
WHERE id IN ('product-uuid-1', 'product-uuid-2');

-- Order creation transaction (should execute in < 200ms)
BEGIN;
INSERT INTO orders (...) VALUES (...);
INSERT INTO order_items (...) VALUES (...);
UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?;
COMMIT;
```

### 2.4 Memory Usage Patterns

| Component | Expected Memory Usage | Alert Threshold |
|-----------|----------------------|-----------------|
| Product Catalog | < 50MB | 100MB |
| Image Cache | < 100MB | 200MB |
| Cart State | < 5MB | 10MB |
| Admin Dashboard | < 75MB | 150MB |

### 2.5 Bundle Size and Optimization Metrics

| Bundle | Target Size | Maximum Size |
|--------|-------------|--------------|
| Main Bundle | < 500KB | 750KB |
| Vendor Bundle | < 800KB | 1.2MB |
| Admin Bundle | < 300KB | 500KB |
| CSS Bundle | < 100KB | 150KB |

---

## 3. Error Condition Tests

### 3.1 Payment Failure Handling

#### Test Case 3.1.1: Declined Credit Card
**Test Steps**:
1. Complete checkout flow
2. Use declined test card: 4000000000000002
3. Verify error handling
4. Ensure cart state preserved
5. Allow retry with different payment method

**Expected Behavior**:
- Clear error message displayed
- Cart remains intact
- User can retry payment
- No duplicate orders created

#### Test Case 3.1.2: Expired Credit Card
**Test Card**: 4000000000000069
**Expected**: Appropriate error message, retry option

#### Test Case 3.1.3: Insufficient Funds
**Test Card**: 4000000000009995
**Expected**: Clear error message, alternative payment methods offered

### 3.2 Network Timeout Scenarios

#### Test Case 3.2.1: API Timeout Simulation
**Test Steps**:
1. Use network throttling to simulate slow connection
2. Attempt product search
3. Verify timeout handling after 30 seconds
4. Ensure graceful degradation

**Expected Behavior**:
- Loading states display
- Timeout error message after 30 seconds
- Retry functionality available
- No application crash

#### Test Case 3.2.2: Payment Gateway Timeout
**Test Steps**:
1. Simulate payment gateway timeout
2. Verify order not created
3. Ensure payment not charged
4. Allow user to retry

### 3.3 Database Connection Issues

#### Test Case 3.3.1: Database Unavailable
**Simulation**: Stop database service temporarily
**Expected Behavior**:
- Graceful error messages
- Cached data served when possible
- No data corruption
- Service recovery when database returns

#### Test Case 3.3.2: Connection Pool Exhaustion
**Simulation**: High concurrent load testing
**Expected Behavior**:
- Request queuing
- Appropriate error messages
- No data loss
- Performance degradation rather than failure

### 3.4 Authentication Token Expiration

#### Test Case 3.4.1: Session Expiry During Checkout
**Test Steps**:
1. Start checkout process
2. Wait for session to expire (or force expiry)
3. Attempt to complete purchase
4. Verify re-authentication flow

**Expected Behavior**:
- Clear session expiry message
- Cart data preserved
- Seamless re-authentication
- Purchase completion after re-auth

### 3.5 Invalid Input Validation

#### Test Case 3.5.1: XSS Prevention
**Test Inputs**:
```html
<script>alert('xss')</script>
"><img src=x onerror=alert('xss')>
```
**Expected**: Input sanitized, no script execution

#### Test Case 3.5.2: SQL Injection Prevention
**Test Inputs**:
```sql
'; DROP TABLE products; --
' OR '1'='1
```
**Expected**: Queries parameterized, no database compromise

---

## 4. Integration Test Scenarios

### 4.1 SIIGO ERP Sync Verification

#### Test Case 4.1.1: Product Sync Accuracy
**Test Steps**:
1. Create product in SIIGO with specific data:
   - Code: "TEST001"
   - Name: "Test Product Sync"
   - Price: 125000 COP
   - Stock: 15 units
2. Run sync process
3. Verify product appears in CompuÓptica
4. Validate all data matches

**Success Criteria**:
- Product data 100% accurate
- Price converted correctly
- Stock quantity matches
- Product images handled appropriately

#### Test Case 4.1.2: Stock Movement Sync
**Test Steps**:
1. Record initial stock in both systems
2. Create sale in SIIGO
3. Wait for sync interval
4. Verify stock updated in CompuÓptica
5. Check stock alerts if low

**Success Criteria**:
- Stock updates within sync interval (5 minutes)
- No stock discrepancies
- Low stock alerts triggered correctly

### 4.2 Wompi Payment Gateway Testing

#### Test Case 4.2.1: Payment Method Validation
**Test Cards**:
- Visa: 4242424242424242
- Mastercard: 5555555555554444
- American Express: 378282246310005

**Test Steps**:
1. Complete checkout with each card type
2. Verify payment processing
3. Confirm order creation
4. Check webhook handling

**Success Criteria**:
- All card types accepted
- Correct fees calculated
- Webhooks processed correctly
- Order status updated appropriately

#### Test Case 4.2.2: PSE Bank Transfer
**Test Steps**:
1. Select PSE payment method
2. Choose test bank
3. Complete bank authentication
4. Verify payment confirmation

**Success Criteria**:
- PSE flow completes successfully
- Payment status tracked correctly
- Order confirmed after payment

### 4.3 Supabase Database Operations

#### Test Case 4.3.1: Real-time Subscriptions
**Test Steps**:
1. Open admin dashboard
2. Create new order from frontend
3. Verify order appears in admin without refresh
4. Update order status
5. Verify status updates in real-time

**Success Criteria**:
- Real-time updates work correctly
- No performance degradation
- Subscription cleanup on disconnect

#### Test Case 4.3.2: RLS (Row Level Security) Validation
**Test Steps**:
1. Attempt to access admin data as regular user
2. Try to modify other user's orders
3. Verify security policies enforced

**Success Criteria**:
- Unauthorized access blocked
- Error messages don't leak data
- Admin access works correctly

### 4.4 Email Delivery Confirmation

#### Test Case 4.4.1: Order Confirmation Email
**Test Steps**:
1. Complete purchase
2. Monitor email delivery
3. Verify email content accuracy
4. Check email formatting

**Success Criteria**:
- Email delivered within 2 minutes
- All order details correct
- HTML and text versions available
- Images display correctly

#### Test Case 4.4.2: Shipping Notification Email
**Test Steps**:
1. Update order status to "shipped"
2. Add tracking number
3. Verify shipping email sent
4. Validate tracking link

**Success Criteria**:
- Email triggered by status change
- Tracking information accurate
- Links work correctly

### 4.5 Image Upload and Storage

#### Test Case 4.5.1: Product Image Upload
**Test Steps**:
1. Navigate to admin product creation
2. Upload images of various formats (JPG, PNG, WebP)
3. Upload large image (>5MB)
4. Verify image processing and optimization

**Success Criteria**:
- Images uploaded successfully
- Automatic resizing applied
- Optimized formats generated
- CDN URLs returned

#### Test Case 4.5.2: Image CDN Performance
**Test Steps**:
1. Load product catalog page
2. Monitor image load times
3. Verify lazy loading implementation
4. Check image caching headers

**Success Criteria**:
- Images load within 2 seconds
- Lazy loading works correctly
- Proper cache headers set
- Progressive loading implemented

---

## 5. State Management Tests

### 5.1 Cart Persistence Across Sessions

#### Test Case 5.1.1: Browser Refresh Cart Persistence
**Test Steps**:
1. Add multiple products to cart
2. Refresh browser page
3. Verify cart contents preserved
4. Update quantities
5. Refresh again
6. Verify updates saved

**Success Criteria**:
- Cart state persists across refreshes
- All product data maintained
- Quantities preserved correctly
- No duplicate items created

#### Test Case 5.1.2: Cross-Tab Cart Synchronization
**Test Steps**:
1. Open two browser tabs
2. Add product to cart in tab 1
3. Switch to tab 2
4. Verify cart updated automatically
5. Remove item in tab 2
6. Verify removal reflected in tab 1

**Success Criteria**:
- Cart state synchronized across tabs
- Real-time updates work correctly
- No race conditions observed

### 5.2 User Authentication State

#### Test Case 5.2.1: Login State Persistence
**Test Steps**:
1. Login as user
2. Close browser completely
3. Reopen browser
4. Navigate to site
5. Verify login state preserved

**Success Criteria**:
- User remains logged in
- Session token valid
- User preferences maintained

#### Test Case 5.2.2: Automatic Token Refresh
**Test Steps**:
1. Login and wait for token near expiry
2. Perform action requiring authentication
3. Verify token refreshed automatically
4. Verify action completes successfully

**Success Criteria**:
- Token refreshes automatically
- No user interaction required
- Actions complete without interruption

### 5.3 Product Catalog Filtering and Search

#### Test Case 5.3.1: Filter State Persistence
**Test Steps**:
1. Apply multiple filters on catalog page
2. Navigate to product detail page
3. Return to catalog using browser back
4. Verify filters still applied
5. Verify filtered results maintained

**Success Criteria**:
- Filter state persists during navigation
- Results remain consistent
- URL reflects filter state

#### Test Case 5.3.2: Search State Management
**Test Steps**:
1. Perform product search
2. Navigate through search results
3. Modify search query
4. Use browser back/forward
5. Verify search state managed correctly

**Success Criteria**:
- Search queries preserved in history
- Results cached appropriately
- Navigation works smoothly

### 5.4 Checkout Flow State Management

#### Test Case 5.4.1: Multi-Step Checkout Progress
**Test Steps**:
1. Start checkout process
2. Complete shipping information
3. Navigate away from page
4. Return to checkout
5. Verify progress maintained

**Success Criteria**:
- Checkout progress saved
- Form data preserved
- User can continue from last step

#### Test Case 5.4.2: Payment State Recovery
**Test Steps**:
1. Reach payment step in checkout
2. Simulate browser crash/close
3. Reopen browser and return to checkout
4. Verify payment step accessible
5. Complete payment

**Success Criteria**:
- Payment state recoverable
- Security information maintained
- Payment completes successfully

---

## Test Execution Framework

### Automated Testing Setup

```javascript
// Jest configuration for unit tests
module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/src/setupTests.ts'],
  moduleNameMapping: {
    '^@/(.*)$': '<rootDir>/src/$1'
  },
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/main.tsx'
  ]
}

// Playwright configuration for E2E tests
const { defineConfig } = require('@playwright/test')

module.exports = defineConfig({
  testDir: './tests',
  timeout: 30000,
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure'
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'mobile', use: { ...devices['iPhone 12'] } }
  ]
})
```

### Performance Testing Setup

```javascript
// Lighthouse CI configuration
module.exports = {
  ci: {
    collect: {
      numberOfRuns: 3,
      url: [
        'http://localhost:5173/',
        'http://localhost:5173/catalog',
        'http://localhost:5173/cart',
        'http://localhost:5173/checkout'
      ]
    },
    assert: {
      assertions: {
        'categories:performance': ['error', {minScore: 0.8}],
        'categories:accessibility': ['error', {minScore: 0.9}],
        'categories:best-practices': ['error', {minScore: 0.9}],
        'categories:seo': ['error', {minScore: 0.9}]
      }
    }
  }
}
```

### Load Testing Setup

```javascript
// K6 load testing script
import http from 'k6/http'
import { check, sleep } from 'k6'

export let options = {
  stages: [
    { duration: '2m', target: 10 }, // Ramp up
    { duration: '5m', target: 10 }, // Stay at 10 users
    { duration: '2m', target: 20 }, // Ramp up to 20 users
    { duration: '5m', target: 20 }, // Stay at 20 users
    { duration: '2m', target: 0 },  // Ramp down
  ],
}

export default function() {
  // Test catalog page
  let response = http.get('http://localhost:5173/catalog')
  check(response, {
    'catalog page status is 200': (r) => r.status === 200,
    'catalog page loads in < 2s': (r) => r.timings.duration < 2000,
  })
  
  sleep(1)
  
  // Test API endpoints
  response = http.get('http://localhost:5173/api/products')
  check(response, {
    'API responds in < 500ms': (r) => r.timings.duration < 500,
    'API returns JSON': (r) => r.headers['Content-Type'].includes('application/json'),
  })
  
  sleep(1)
}
```

---

## Test Data Requirements

### Test Products
```json
{
  "test_products": [
    {
      "id": "test-rayban-001",
      "name": "Ray-Ban Aviator Classic",
      "brand": "Ray-Ban",
      "category": "Gafas de Sol",
      "price_cents": 35000000,
      "stock_quantity": 25,
      "track_inventory": true
    },
    {
      "id": "test-oakley-001", 
      "name": "Oakley Holbrook",
      "brand": "Oakley",
      "category": "Gafas Deportivas",
      "price_cents": 28000000,
      "stock_quantity": 10,
      "track_inventory": true
    }
  ]
}
```

### Test Users
```json
{
  "test_users": [
    {
      "email": "test.customer@compuoptica.com",
      "password": "TestPassword123",
      "role": "customer",
      "profile": {
        "first_name": "Test",
        "last_name": "Customer",
        "phone": "3001234567"
      }
    },
    {
      "email": "admin@compuoptica.com", 
      "password": "AdminPassword123",
      "role": "admin"
    }
  ]
}
```

---

## Success Criteria Summary

### Functional Requirements
- ✅ All user flows complete successfully
- ✅ Data integrity maintained throughout operations
- ✅ Payment processing works reliably
- ✅ Integration points function correctly
- ✅ Error handling provides clear feedback

### Performance Requirements
- ✅ Page load times meet targets
- ✅ API response times within limits
- ✅ Database queries optimized
- ✅ Memory usage controlled
- ✅ Bundle sizes optimized

### Security Requirements
- ✅ Input validation prevents attacks
- ✅ Authentication/authorization enforced
- ✅ Payment data handled securely
- ✅ No sensitive data exposure
- ✅ HTTPS enforced throughout

### Reliability Requirements
- ✅ Error recovery mechanisms work
- ✅ State management reliable
- ✅ Data synchronization accurate
- ✅ System handles concurrent users
- ✅ Graceful degradation under load

This comprehensive test suite ensures that any optimization maintains the full functionality and performance expectations of the CompuÓptica e-commerce platform.