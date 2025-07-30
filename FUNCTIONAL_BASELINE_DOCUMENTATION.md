# CompuÓptica E-commerce - Functional Baseline Documentation

## Overview

This document serves as a comprehensive functional baseline for the CompuÓptica e-commerce application, detailing all critical user journeys, data flows, API integrations, state management patterns, and error handling scenarios. This baseline will be used to verify that all functionality remains intact during optimization processes.

## Architecture Overview

- **Frontend**: React 18 + TypeScript + Vite
- **State Management**: Zustand with persistence middleware
- **Backend**: Supabase (PostgreSQL + Edge Functions + Authentication + Storage)
- **Payment Gateway**: Wompi (Colombian payment processor)
- **ERP Integration**: Siigo (Colombian ERP system)
- **Email Service**: Modular email system with multiple providers
- **Routing**: React Router v6

---

## 1. Critical User Journeys

### 1.1 Customer Product Browsing and Purchase Flow

#### **Journey Start: Landing Page**
- **Entry Point**: `/` (Landing Page)
- **Components**: `LandingPage.tsx`, `HeroSection.tsx`, `FeaturedProducts.tsx`
- **Data Sources**: 
  - Featured products from `productService.getFeaturedProducts()`
  - Cached product data via `ProductCacheService`

#### **Product Discovery**
- **Route**: `/catalog`
- **Component**: `CatalogPage.tsx`
- **Key Features**:
  - Product filtering (brand, category, price range)
  - Search functionality
  - Sorting controls
  - Pagination
- **Data Flow**:
  ```
  User Action → FilterSidebar → productStore.updateFilters() → 
  ProductCatalogService.getCatalogProducts() → Supabase Edge Function → 
  Frontend State Update → UI Re-render
  ```
- **State Management**: `productStore.ts` manages filters, pagination, and product lists

#### **Product Detail View**
- **Route**: `/product/:id`
- **Component**: `ProductDetailPage.tsx`
- **Key Features**:
  - Product image gallery
  - Specifications display
  - Add to cart functionality
  - Stock verification
  - Real-time inventory check via Siigo
- **Data Flow**:
  ```
  Route Parameter → ProductService.getProduct() → 
  ProductCacheService check → Supabase query → 
  Product data with relations → Component render
  ```

#### **Cart Management**
- **Route**: `/cart`
- **Component**: `CartDrawer.tsx`, `CartPage.tsx`
- **State**: `cartStore.ts` (Zustand with localStorage persistence)
- **Key Operations**:
  - Add item: `cartStore.addItem(product, quantity)`
  - Update quantity: `cartStore.updateQuantity(productId, quantity)`
  - Remove item: `cartStore.removeItem(productId)`
  - Cart validation: `cartStore.validateCart()` - checks stock availability
- **Persistence**: localStorage with selective serialization
- **Stock Validation**: Real-time checks against product inventory

#### **Checkout Process**
- **Route**: `/checkout`
- **Component**: `CheckoutPage.tsx`
- **State**: `checkoutStore.ts` (Zustand with sessionStorage persistence)
- **Steps**:
  1. **Shipping Information**: Customer details, delivery address
  2. **Billing Information**: Same as shipping or separate billing address
  3. **Payment Method**: Credit/debit card, PSE, digital wallets, cash on delivery
  4. **Review & Confirm**: Final order review with terms acceptance

#### **Payment Processing**
- **Integration**: Wompi Payment Gateway
- **Services**: `wompiPayments.ts`, `WompiPaymentService`
- **Flow**:
  ```
  Order Creation → Payment Intent → Wompi Widget → 
  Payment Processing → Webhook Verification → Order Confirmation
  ```
- **Security**: Transaction verification via Wompi API
- **Status Tracking**: Real-time payment status updates

#### **Order Confirmation**
- **Route**: `/order-confirmation/:orderId`
- **Component**: `OrderConfirmation.tsx`
- **Triggers**:
  - Email confirmation via `EmailService.sendOrderConfirmation()`
  - Order status update in database
  - Analytics tracking via `AnalyticsService`

### 1.2 Admin Product Management Workflow

#### **Admin Authentication**
- **Route**: `/admin/login`
- **Component**: `AdminLogin.tsx`
- **Security**: Role-based access control via Supabase RLS

#### **Product Management Dashboard**
- **Route**: `/admin/products`
- **Component**: `ProductManagement.tsx`
- **Features**:
  - Product listing with filters
  - Bulk operations
  - Stock management
  - Price updates
  - Image management

#### **Siigo Integration Management**
- **Route**: `/admin/products/siigo`
- **Component**: `SiigoProductManagement.tsx`
- **Services**: `SiigoProductSyncService.ts`
- **Operations**:
  - Sync products to Siigo ERP
  - Update stock from Siigo
  - Price synchronization
  - Batch sync operations

### 1.3 Order Processing and Fulfillment Flow

#### **Order Management**
- **Route**: `/admin/orders`
- **Component**: `OrderManagement.tsx`
- **Features**:
  - Order status tracking
  - Payment verification
  - Shipping label generation
  - Customer communication

#### **Status Updates**
- **Service**: `OrderService.updateOrderStatus()`
- **Automated Emails**:
  - Order confirmation
  - Shipping notification
  - Delivery confirmation

### 1.4 Inventory Synchronization with Siigo ERP

#### **Real-time Sync**
- **Service**: `SiigoProductSyncService`
- **Configuration**: `SyncConfiguration` interface
- **Operations**:
  - Bidirectional product sync
  - Stock level updates
  - Price synchronization
  - Metadata synchronization

#### **Sync Monitoring**
- **Route**: `/admin/siigo`
- **Component**: `SiigoMonitoring.tsx`
- **Features**:
  - Sync statistics
  - Error tracking
  - Manual sync triggers
  - Configuration management

### 1.5 Email Campaign Management Workflow

#### **Email Management Dashboard**
- **Route**: `/admin/emails`
- **Component**: `EmailManagement.tsx`
- **Services**: `EmailService.ts` (modular architecture)

#### **Campaign Creation**
- **Service**: `CampaignService.ts`
- **Templates**: Order confirmation, shipping, delivery, marketing
- **Features**:
  - Template management
  - Recipient segmentation
  - Scheduled sending
  - Performance analytics

### 1.6 Customer Account Management Journey

#### **Account Dashboard**
- **Route**: `/account/*`
- **Component**: `CustomerAccount.tsx`
- **Features**:
  - Profile management
  - Order history
  - Address book
  - Communication preferences

#### **Order Tracking**
- **Route**: `/track-order/:orderNumber`
- **Component**: `OrderTracking.tsx`
- **Service**: `orderTrackingMCP.ts`

---

## 2. Data Flow Analysis

### 2.1 Product Data Flow (Siigo → Supabase → Frontend)

```mermaid
graph LR
    A[Siigo ERP] --> B[SiigoProductSyncService]
    B --> C[Supabase Database]
    C --> D[ProductCacheService]
    D --> E[ProductService]
    E --> F[productStore]
    F --> G[React Components]
    
    H[Real-time Updates] --> C
    I[User Actions] --> F
    F --> J[State Updates]
    J --> G
```

#### **Data Transformation Points**:
1. **Siigo → Supabase**: Price conversion (pesos to cents), product normalization
2. **Supabase → Cache**: Data aggregation, relation joining
3. **Cache → State**: UI-optimized data structures
4. **State → Components**: Reactive updates via Zustand subscriptions

### 2.2 Order Creation and Payment Processing Flow

```mermaid
sequenceDiagram
    participant U as User
    participant C as Cart Store
    participant O as Checkout Store
    participant OS as Order Service
    participant W as Wompi Service
    participant S as Supabase
    participant E as Email Service
    
    U->>C: Add items to cart
    C->>C: Validate stock
    U->>O: Start checkout
    O->>O: Collect shipping info
    O->>O: Collect payment info
    U->>O: Submit order
    O->>OS: Create order
    OS->>S: Save order to database
    OS->>W: Create payment intent
    W->>U: Show payment widget
    U->>W: Complete payment
    W->>OS: Payment webhook
    OS->>S: Update order status
    OS->>E: Send confirmation email
    E->>U: Email confirmation
```

### 2.3 Cart State Management and Persistence

#### **Cart State Structure**:
```typescript
interface CartState {
  items: CartItem[]
  isOpen: boolean
  isLoading: boolean
  error: string | null
}

interface CartItem {
  product: ProductWithRelations
  quantity: number
  addedAt: string
}
```

#### **Persistence Strategy**:
- **Storage**: `localStorage` for cart persistence
- **Selective Serialization**: Only essential product data persisted
- **Rehydration**: Cart validation on app startup
- **Cache Invalidation**: Product data refresh on cart validation

### 2.4 Real-time Inventory Updates

#### **Stock Synchronization Flow**:
```
Siigo ERP → SiigoProductSyncService → Supabase → 
ProductCacheService → Real-time Subscriptions → 
Frontend State Update → UI Re-render
```

#### **Conflict Resolution**:
- Last-write-wins for price updates
- Additive approach for stock adjustments
- Alert system for significant discrepancies

### 2.5 Email Delivery and Tracking Flow

#### **Email Architecture**:
```mermaid
graph TD
    A[Email Trigger] --> B[EmailService]
    B --> C[EmailValidator]
    B --> D[TemplateRenderer]
    B --> E[EmailProvider]
    E --> F[EmailQueue]
    F --> G[External Provider]
    G --> H[DeliveryTracking]
    H --> I[EmailAnalytics]
```

#### **Template System**:
- **Order Confirmation**: `OrderConfirmationTemplate.ts`
- **Shipping Notification**: `ShippingNotificationTemplate.ts`
- **Delivery Confirmation**: `DeliveryConfirmationTemplate.ts`
- **Marketing Campaigns**: `MarketingTemplate.ts`

### 2.6 Authentication and Session Management

#### **Authentication Flow**:
```
User Login → Supabase Auth → JWT Token → 
RLS Policies → Protected Routes → Session Persistence
```

#### **Session Management**:
- **Token Storage**: Secure storage via Supabase client
- **Refresh Logic**: Automatic token refresh
- **Route Protection**: Route-level authentication guards
- **Role-based Access**: Admin vs customer permissions

---

## 3. API Integration Flows

### 3.1 Supabase Database Operations

#### **Service Architecture**:
- **Base Service**: `BaseService` class with caching and error handling
- **Specialized Services**: Product, Order, User, Email services
- **Query Builder**: `ProductQueryBuilder` for complex queries

#### **Caching Strategy**:
```typescript
interface CacheConfiguration {
  defaultTTL: number        // 5 minutes
  productTTL: number        // 15 minutes  
  categoryTTL: number       // 1 hour
  maxCacheSize: number      // 1000 entries
}
```

#### **Error Handling**:
- Automatic retry logic with exponential backoff
- Circuit breaker pattern for external services
- Graceful degradation for non-critical features

### 3.2 Wompi Payment Gateway Integration

#### **Payment Methods Supported**:
- Credit Cards (Visa, Mastercard, American Express)
- Debit Cards
- PSE (Colombian bank transfers)
- Digital Wallets (Nequi, Daviplata)
- Cash on Delivery

#### **Security Measures**:
- Transaction verification via Wompi API
- Webhook signature validation
- PCI DSS compliance through Wompi
- SSL/TLS encryption for all communications

#### **Payment Flow States**:
```
PENDING → APPROVED/DECLINED/VOIDED/ERROR
└── Webhook Processing → Order Status Update → Email Notification
```

### 3.3 Siigo ERP Synchronization Processes

#### **Sync Operations**:
1. **Product Creation/Update**: Bi-directional product data sync
2. **Stock Synchronization**: Real-time inventory updates
3. **Price Synchronization**: Automated price updates
4. **Order Export**: Send completed orders to Siigo

#### **Business Logic Validation**:
- Product data validation before sync
- Price range validation
- Stock quantity verification
- Category mapping validation

#### **Error Handling and Alerts**:
- **Service**: `SiigoAlertingService`
- **Alert Types**: Sync failures, data discrepancies, API errors
- **Notification Channels**: Email, admin dashboard, logs

### 3.4 Image Upload and Storage Processes

#### **Image Management**:
- **Storage**: Supabase Storage buckets
- **Processing**: Image optimization and resizing
- **CDN**: Global content delivery for performance
- **Organization**: Product-based folder structure

#### **Upload Flow**:
```
Image Selection → Client-side Validation → 
Supabase Storage Upload → URL Generation → 
Database Record Update → Cache Invalidation
```

---

## 4. State Management Flows

### 4.1 Zustand Store Architecture

#### **Store Separation**:
- **cartStore.ts**: Shopping cart state and operations
- **checkoutStore.ts**: Checkout process state
- **productStore.ts**: Product catalog and filters
- **userStore.ts**: User authentication and profile
- **toastStore.ts**: Global notifications

#### **Persistence Strategies**:
- **Cart**: `localStorage` for persistence across sessions
- **Checkout**: `sessionStorage` for single-session data
- **User**: Automatic persistence via Supabase auth
- **Products**: In-memory cache with TTL

### 4.2 Data Flow Between Stores

```mermaid
graph TD
    A[cartStore] --> B[checkoutStore]
    B --> C[orderService]
    C --> D[userStore]
    A --> E[productStore]
    E --> F[Product Services]
    F --> G[Supabase]
```

#### **Inter-store Communication**:
- **Event-driven Updates**: Store subscriptions for cross-store updates
- **Shared State**: User authentication state shared across stores
- **Action Coordination**: Cart operations trigger checkout updates

### 4.3 Component Re-rendering Patterns

#### **Optimization Strategies**:
- **Selective Subscriptions**: Components subscribe only to needed state slices
- **Memoization**: React.memo and useMemo for expensive computations
- **Lazy Loading**: Dynamic imports for non-critical components
- **Virtual Scrolling**: For large product lists

### 4.4 Cache Invalidation and Updates

#### **Cache Management**:
- **Time-based Expiration**: TTL for different data types
- **Event-based Invalidation**: Cache clearing on data mutations
- **Manual Cache Control**: Admin tools for cache management
- **Cache Statistics**: Monitoring cache hit rates and performance

---

## 5. Error Handling and Edge Cases

### 5.1 Payment Failure Scenarios

#### **Failure Types and Handling**:

1. **Network Timeout**:
   - **Detection**: Request timeout after 30 seconds
   - **Handling**: Automatic retry with exponential backoff
   - **User Experience**: Loading state with timeout message
   - **Recovery**: Manual retry option

2. **Card Declined**:
   - **Detection**: Wompi API response with DECLINED status
   - **Handling**: Clear error message to user
   - **User Experience**: Suggest alternative payment methods
   - **Recovery**: Allow payment method change

3. **Insufficient Funds**:
   - **Detection**: Specific error code from payment processor
   - **Handling**: User-friendly error message
   - **User Experience**: Suggest lower amount or different card
   - **Recovery**: Order preservation for later completion

4. **API Unavailability**:
   - **Detection**: Service health checks
   - **Handling**: Fallback to cash on delivery
   - **User Experience**: Service status notification
   - **Recovery**: Order queuing for later processing

### 5.2 Inventory Sync Failures

#### **Sync Error Types**:

1. **Siigo API Unavailable**:
   - **Detection**: Connection timeout or HTTP 5xx errors
   - **Handling**: Queue sync operations for retry
   - **Monitoring**: Alert system for prolonged outages
   - **Recovery**: Manual sync triggers when service restored

2. **Data Validation Errors**:
   - **Detection**: Business logic validation failures
   - **Handling**: Log specific validation errors
   - **User Experience**: Admin notification with details
   - **Recovery**: Manual data correction tools

3. **Stock Discrepancies**:
   - **Detection**: Significant variance between systems
   - **Handling**: Alert system for manual review
   - **User Experience**: Stock status warnings
   - **Recovery**: Manual reconciliation process

### 5.3 Network Connectivity Issues

#### **Offline Handling**:
- **Detection**: Network status monitoring
- **Cart Persistence**: Offline cart state preservation
- **User Notification**: Clear offline status indicators
- **Sync on Reconnect**: Automatic data synchronization

#### **Slow Connection Optimization**:
- **Progressive Loading**: Critical content first
- **Image Optimization**: Responsive images and lazy loading
- **Request Prioritization**: Critical API calls first
- **Timeout Management**: Appropriate timeouts for different operations

### 5.4 Authentication Token Expiration

#### **Token Management**:
- **Automatic Refresh**: Background token renewal
- **Session Recovery**: Seamless re-authentication
- **Secure Storage**: Token security best practices
- **Fallback Handling**: Graceful logout on refresh failure

---

## 6. Performance Optimization Baseline

### 6.1 Current Performance Metrics

#### **Page Load Times**:
- **Landing Page**: Target < 2 seconds
- **Catalog Page**: Target < 3 seconds  
- **Product Detail**: Target < 2.5 seconds
- **Checkout**: Target < 2 seconds

#### **API Response Times**:
- **Product Queries**: Target < 500ms
- **Order Creation**: Target < 1 second
- **Payment Processing**: Target < 5 seconds
- **Search Operations**: Target < 300ms

### 6.2 Caching Strategy

#### **Multi-level Caching**:
1. **Browser Cache**: Static assets (images, CSS, JS)
2. **Service Worker**: API response caching
3. **Application Cache**: Zustand state persistence
4. **Database Cache**: Supabase query caching
5. **CDN Cache**: Global asset distribution

### 6.3 Code Splitting and Lazy Loading

#### **Route-based Splitting**:
- Admin routes loaded separately
- Product catalog lazy-loaded
- Payment components loaded on-demand

#### **Component-level Splitting**:
- Heavy UI components (image galleries, data tables)
- Third-party integrations (payment widgets)
- Non-critical features (analytics, marketing)

---

## 7. Data Validation and Integrity

### 7.1 Input Validation

#### **Client-side Validation**:
- Form validation with real-time feedback
- Data type validation
- Business rule validation
- XSS prevention

#### **Server-side Validation**:
- Database constraints
- API endpoint validation
- Business logic enforcement
- SQL injection prevention

### 7.2 Data Consistency

#### **Transaction Management**:
- Database transactions for critical operations
- Rollback mechanisms for failed operations
- Idempotent API operations
- Conflict resolution strategies

### 7.3 Audit Trail

#### **Change Tracking**:
- Order status history
- Product update logs
- User activity logs
- System operation logs

---

## 8. Testing and Quality Assurance Baseline

### 8.1 Critical Test Scenarios

#### **End-to-End User Journeys**:
1. **Complete Purchase Flow**: Landing → Product → Cart → Checkout → Payment → Confirmation
2. **Admin Product Management**: Login → Product Edit → Siigo Sync → Inventory Update
3. **Payment Error Handling**: Failed payment → Retry → Success
4. **Stock Validation**: Low stock warning → Out of stock prevention

#### **API Integration Tests**:
- Wompi payment processing
- Siigo ERP synchronization
- Email delivery confirmation
- Database CRUD operations

### 8.2 Performance Benchmarks

#### **Load Testing Targets**:
- **Concurrent Users**: 100 simultaneous users
- **API Throughput**: 1000 requests per minute
- **Database Connections**: Efficient connection pooling
- **Memory Usage**: Stable memory consumption

### 8.3 Security Testing

#### **Security Validations**:
- Payment data protection
- User authentication security
- API endpoint authorization
- Data encryption validation

---

## 9. Monitoring and Alerting

### 9.1 Application Monitoring

#### **Key Metrics**:
- **Performance**: Page load times, API response times
- **Errors**: JavaScript errors, API failures, payment failures
- **Usage**: User journeys, conversion rates, cart abandonment
- **Business**: Order volume, revenue, inventory levels

### 9.2 System Health Checks

#### **Health Endpoints**:
- Database connectivity
- External API availability
- Cache system status
- Email service status

### 9.3 Alert System

#### **Alert Types**:
- **Critical**: Payment system down, database unavailable
- **Warning**: High error rates, slow response times
- **Info**: Scheduled maintenance, system updates

---

## 10. Disaster Recovery and Backup

### 10.1 Data Backup Strategy

#### **Backup Types**:
- **Database**: Daily automated backups
- **Images**: Replicated storage buckets
- **Configuration**: Version-controlled settings
- **Logs**: Archived system logs

### 10.2 Recovery Procedures

#### **Recovery Scenarios**:
- Database corruption recovery
- Payment system failure fallback
- CDN unavailability handling
- Third-party service outages

---

## Conclusion

This functional baseline documentation provides a comprehensive overview of the CompuÓptica e-commerce application's critical functionality. It serves as the reference point for:

1. **Optimization Verification**: Ensuring no functionality is lost during performance improvements
2. **Testing Reference**: Comprehensive test scenario definitions
3. **Development Guide**: Understanding system architecture and data flows
4. **Troubleshooting**: Error handling and recovery procedures

All optimization activities should reference this baseline to maintain system integrity while improving performance and user experience.

---

**Document Version**: 1.0  
**Last Updated**: January 30, 2025  
**Next Review**: March 30, 2025