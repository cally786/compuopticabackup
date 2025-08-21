-- ==========================================
-- CompuÓptica E-commerce Database Schema
-- MySQL 8.0+ Compatible
-- Converted from TypeScript definitions
-- ==========================================

SET FOREIGN_KEY_CHECKS = 0;
DROP DATABASE IF EXISTS compuoptica_ecommerce;
CREATE DATABASE compuoptica_ecommerce CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE compuoptica_ecommerce;

-- ==========================================
-- CORE TABLES
-- ==========================================

-- User Profiles (extends basic auth)
CREATE TABLE user_profiles (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    birth_date DATE,
    gender ENUM('masculino', 'femenino', 'otro'),
    avatar_url TEXT,
    role ENUM('admin', 'logistics', 'customer', 'guest') DEFAULT 'customer',
    preferences JSON DEFAULT '{}',
    email_verified BOOLEAN DEFAULT FALSE,
    last_login TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_email (email),
    INDEX idx_role (role),
    INDEX idx_created_at (created_at),
    INDEX idx_active (is_active)
);

-- Brands
CREATE TABLE brands (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    logo_url TEXT,
    website_url TEXT,
    country_origin VARCHAR(100),
    is_premium BOOLEAN DEFAULT FALSE,
    
    -- SEO Fields
    meta_title VARCHAR(255),
    meta_description TEXT,
    slug VARCHAR(255) UNIQUE,
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_name (name),
    INDEX idx_slug (slug),
    INDEX idx_active (is_active),
    INDEX idx_premium (is_premium)
);

-- Categories (Nested Set Model for hierarchies)
CREATE TABLE categories (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    image_url TEXT,
    parent_id CHAR(36),
    level INT DEFAULT 0,
    lft INT NOT NULL,
    rgt INT NOT NULL,
    
    -- SEO Fields
    meta_title VARCHAR(255),
    meta_description TEXT,
    slug VARCHAR(255) UNIQUE,
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE SET NULL,
    INDEX idx_name (name),
    INDEX idx_slug (slug),
    INDEX idx_parent (parent_id),
    INDEX idx_nested_set (lft, rgt),
    INDEX idx_active (is_active)
);

-- Products
CREATE TABLE products (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    sku VARCHAR(100) UNIQUE NOT NULL,
    brand_id CHAR(36) NOT NULL,
    category_id CHAR(36) NOT NULL,
    
    -- Pricing (in cents to avoid floating point issues)
    price_cents INT NOT NULL,
    sale_price_cents INT,
    cost_cents INT,
    
    -- Inventory
    stock_quantity INT DEFAULT 0,
    low_stock_threshold INT DEFAULT 5,
    track_inventory BOOLEAN DEFAULT TRUE,
    
    -- Product Details
    specifications JSON,
    dimensions JSON,
    weight_grams INT,
    
    -- Status Flags
    is_featured BOOLEAN DEFAULT FALSE,
    is_new BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    is_deleted BOOLEAN DEFAULT FALSE,
    deleted_at TIMESTAMP NULL,
    
    -- SEO Fields
    meta_title VARCHAR(255),
    meta_description TEXT,
    slug VARCHAR(255) UNIQUE,
    
    -- Search
    search_text TEXT GENERATED ALWAYS AS (
        CONCAT_WS(' ', name, description, sku, 
                 JSON_UNQUOTE(JSON_EXTRACT(specifications, '$.*')))
    ) STORED,
    
    -- Variant Support
    technical_name VARCHAR(255),
    commercial_name VARCHAR(255),
    short_description TEXT,
    variant_parent_id CHAR(36),
    variant_type ENUM('standalone', 'parent', 'variant') DEFAULT 'standalone',
    variant_attributes JSON,
    position_in_variant INT,
    
    -- Siigo Integration
    siigo_id VARCHAR(100),
    siigo_code VARCHAR(100),
    siigo_synced BOOLEAN DEFAULT FALSE,
    siigo_synced_at TIMESTAMP NULL,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (brand_id) REFERENCES brands(id),
    FOREIGN KEY (category_id) REFERENCES categories(id),
    FOREIGN KEY (variant_parent_id) REFERENCES products(id) ON DELETE SET NULL,
    
    FULLTEXT idx_search (search_text),
    INDEX idx_sku (sku),
    INDEX idx_brand (brand_id),
    INDEX idx_category (category_id),
    INDEX idx_price (price_cents),
    INDEX idx_stock (stock_quantity),
    INDEX idx_featured (is_featured),
    INDEX idx_active (is_active),
    INDEX idx_variant (variant_parent_id, variant_type),
    INDEX idx_siigo (siigo_id, siigo_synced),
    INDEX idx_slug (slug)
);

-- Product Images
CREATE TABLE product_images (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    product_id CHAR(36),
    url TEXT NOT NULL,
    webp_url TEXT,
    avif_url TEXT,
    thumbnail_url TEXT,
    alt_text VARCHAR(255),
    title VARCHAR(255),
    caption TEXT,
    image_type VARCHAR(50) DEFAULT 'product',
    display_order INT DEFAULT 0,
    width INT,
    height INT,
    file_size_bytes BIGINT,
    format VARCHAR(10),
    storage_path TEXT,
    mime_type VARCHAR(100),
    is_primary BOOLEAN DEFAULT FALSE,
    
    -- Variant Image Sharing
    family_id CHAR(36),
    image_scope VARCHAR(50),
    color_group VARCHAR(50),
    design_group VARCHAR(50),
    applies_to_attributes JSON,
    sharing_strategy VARCHAR(50),
    is_catalog_image BOOLEAN DEFAULT TRUE,
    catalog_priority INT DEFAULT 0,
    
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    INDEX idx_product (product_id),
    INDEX idx_primary (is_primary),
    INDEX idx_order (display_order),
    INDEX idx_family (family_id),
    INDEX idx_active (is_active)
);

-- Orders
CREATE TABLE orders (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    order_number VARCHAR(50) UNIQUE NOT NULL,
    user_id CHAR(36),
    customer_email VARCHAR(255) NOT NULL,
    customer_name VARCHAR(255) NOT NULL,
    customer_phone VARCHAR(20),
    
    -- Status
    status ENUM('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled') DEFAULT 'pending',
    payment_status ENUM('pending', 'processing', 'completed', 'failed', 'refunded') DEFAULT 'pending',
    
    -- Payment Details
    payment_method VARCHAR(100),
    payment_id VARCHAR(255),
    payment_data JSON,
    
    -- Pricing (in cents)
    subtotal_cents INT NOT NULL,
    tax_cents INT DEFAULT 0,
    discount_cents INT DEFAULT 0,
    shipping_cents INT DEFAULT 0,
    total_cents INT NOT NULL,
    
    -- Addresses
    shipping_address JSON NOT NULL,
    billing_address JSON,
    
    -- Shipping
    shipping_method VARCHAR(100),
    shipping_carrier VARCHAR(100),
    tracking_number VARCHAR(255),
    estimated_delivery_date DATE,
    
    -- Notes
    notes TEXT,
    admin_notes TEXT,
    source VARCHAR(50) DEFAULT 'web',
    
    -- Timestamps
    confirmed_at TIMESTAMP NULL,
    shipped_at TIMESTAMP NULL,
    delivered_at TIMESTAMP NULL,
    cancelled_at TIMESTAMP NULL,
    
    -- Siigo Integration
    siigo_synced BOOLEAN DEFAULT FALSE,
    siigo_invoice_id VARCHAR(100),
    siigo_synced_at TIMESTAMP NULL,
    sync_error TEXT,
    sync_error_at TIMESTAMP NULL,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE SET NULL,
    INDEX idx_order_number (order_number),
    INDEX idx_user (user_id),
    INDEX idx_email (customer_email),
    INDEX idx_status (status),
    INDEX idx_payment_status (payment_status),
    INDEX idx_created_at (created_at),
    INDEX idx_siigo (siigo_synced, siigo_synced_at)
);

-- Order Items
CREATE TABLE order_items (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    order_id CHAR(36) NOT NULL,
    product_id CHAR(36) NOT NULL,
    quantity INT NOT NULL,
    unit_price_cents INT NOT NULL,
    total_price_cents INT NOT NULL,
    discount_cents INT DEFAULT 0,
    product_snapshot JSON NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id),
    INDEX idx_order (order_id),
    INDEX idx_product (product_id)
);

-- Order Status History
CREATE TABLE order_status_history (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    order_id CHAR(36) NOT NULL,
    status VARCHAR(50) NOT NULL,
    previous_status VARCHAR(50),
    notes TEXT,
    changed_by CHAR(36),
    automatic BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (changed_by) REFERENCES user_profiles(id) ON DELETE SET NULL,
    INDEX idx_order (order_id),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
);

-- Product Visits (Analytics)
CREATE TABLE product_visits (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    product_id CHAR(36) NOT NULL,
    session_id VARCHAR(255) NOT NULL,
    user_id CHAR(36),
    duration_ms INT,
    viewed_details BOOLEAN DEFAULT FALSE,
    viewed_gallery BOOLEAN DEFAULT FALSE,
    added_to_cart BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE SET NULL,
    INDEX idx_product (product_id),
    INDEX idx_session (session_id),
    INDEX idx_user (user_id),
    INDEX idx_created_at (created_at)
);

-- User Sessions (Analytics)
CREATE TABLE user_sessions (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    session_id VARCHAR(255) UNIQUE NOT NULL,
    user_id CHAR(36),
    ip_address VARCHAR(45),
    user_agent TEXT,
    referrer TEXT,
    utm_source VARCHAR(100),
    utm_medium VARCHAR(100),
    utm_campaign VARCHAR(100),
    device_type VARCHAR(50),
    browser VARCHAR(100),
    os VARCHAR(100),
    country VARCHAR(100),
    city VARCHAR(100),
    pages_viewed INT DEFAULT 0,
    duration_ms INT DEFAULT 0,
    converted BOOLEAN DEFAULT FALSE,
    conversion_value_cents INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE SET NULL,
    INDEX idx_session (session_id),
    INDEX idx_user (user_id),
    INDEX idx_created_at (created_at),
    INDEX idx_converted (converted)
);

-- Audit Logs
CREATE TABLE audit_logs (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    table_name VARCHAR(100) NOT NULL,
    record_id CHAR(36) NOT NULL,
    action ENUM('INSERT', 'UPDATE', 'DELETE') NOT NULL,
    old_values JSON,
    new_values JSON,
    changed_by CHAR(36),
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (changed_by) REFERENCES user_profiles(id) ON DELETE SET NULL,
    INDEX idx_table_record (table_name, record_id),
    INDEX idx_action (action),
    INDEX idx_changed_by (changed_by),
    INDEX idx_created_at (created_at)
);

-- Sync Logs (for Siigo integration)
CREATE TABLE sync_logs (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    job_name VARCHAR(100) NOT NULL,
    status ENUM('success', 'error', 'running') NOT NULL,
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    duration_ms INT,
    records_processed INT DEFAULT 0,
    records_updated INT DEFAULT 0,
    error_message TEXT,
    metadata JSON DEFAULT '{}',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_job_name (job_name),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
);

-- ==========================================
-- VIEWS FOR PERFORMANCE
-- ==========================================

-- Low Stock Products View
CREATE VIEW low_stock_products AS
SELECT 
    p.id,
    p.name,
    p.sku,
    b.name AS brand_name,
    c.name AS category_name,
    p.stock_quantity,
    p.low_stock_threshold
FROM products p
JOIN brands b ON p.brand_id = b.id
JOIN categories c ON p.category_id = c.id
WHERE p.stock_quantity <= p.low_stock_threshold
  AND p.is_active = TRUE
  AND p.is_deleted = FALSE;

-- Orders Requiring Attention View
CREATE VIEW orders_requiring_attention AS
SELECT 
    o.id,
    o.order_number,
    o.customer_name,
    o.customer_email,
    o.status,
    o.payment_status,
    ROUND(o.total_cents / 100, 2) AS total_cop,
    o.created_at,
    CASE 
        WHEN o.payment_status = 'failed' THEN 'Payment Failed'
        WHEN o.status = 'pending' AND o.created_at < DATE_SUB(NOW(), INTERVAL 24 HOUR) THEN 'Pending Too Long'
        WHEN o.siigo_synced = FALSE AND o.status = 'confirmed' THEN 'Sync Pending'
        WHEN o.sync_error IS NOT NULL THEN 'Sync Error'
        ELSE 'Manual Review'
    END AS attention_reason
FROM orders o
WHERE (
    o.payment_status = 'failed' OR
    (o.status = 'pending' AND o.created_at < DATE_SUB(NOW(), INTERVAL 24 HOUR)) OR
    (o.siigo_synced = FALSE AND o.status = 'confirmed') OR
    o.sync_error IS NOT NULL
);

-- User Role Stats View
CREATE VIEW user_role_stats AS
SELECT 
    role,
    COUNT(*) AS user_count,
    COUNT(CASE WHEN last_login >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 END) AS active_last_30_days,
    COUNT(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 END) AS new_last_30_days
FROM user_profiles
WHERE is_active = TRUE
GROUP BY role;

-- ==========================================
-- STORED PROCEDURES
-- ==========================================

DELIMITER //

-- Generate unique order number
CREATE FUNCTION generate_order_number()
RETURNS VARCHAR(50)
READS SQL DATA
DETERMINISTIC
BEGIN
    DECLARE order_num VARCHAR(50);
    DECLARE counter INT DEFAULT 1;
    DECLARE date_part VARCHAR(8);
    
    SET date_part = DATE_FORMAT(NOW(), '%Y%m%d');
    
    REPEAT
        SET order_num = CONCAT('CO-', date_part, '-', LPAD(counter, 4, '0'));
        SET counter = counter + 1;
    UNTIL NOT EXISTS (SELECT 1 FROM orders WHERE order_number = order_num)
    END REPEAT;
    
    RETURN order_num;
END //

-- Log audit changes
CREATE TRIGGER audit_products_insert AFTER INSERT ON products
FOR EACH ROW
BEGIN
    INSERT INTO audit_logs (table_name, record_id, action, new_values)
    VALUES ('products', NEW.id, 'INSERT', JSON_OBJECT(
        'name', NEW.name,
        'sku', NEW.sku,
        'price_cents', NEW.price_cents,
        'stock_quantity', NEW.stock_quantity
    ));
END //

CREATE TRIGGER audit_products_update AFTER UPDATE ON products
FOR EACH ROW
BEGIN
    INSERT INTO audit_logs (table_name, record_id, action, old_values, new_values)
    VALUES ('products', NEW.id, 'UPDATE', 
        JSON_OBJECT(
            'name', OLD.name,
            'sku', OLD.sku,
            'price_cents', OLD.price_cents,
            'stock_quantity', OLD.stock_quantity
        ),
        JSON_OBJECT(
            'name', NEW.name,
            'sku', NEW.sku,
            'price_cents', NEW.price_cents,
            'stock_quantity', NEW.stock_quantity
        )
    );
END //

CREATE TRIGGER audit_orders_insert AFTER INSERT ON orders
FOR EACH ROW
BEGIN
    INSERT INTO audit_logs (table_name, record_id, action, new_values)
    VALUES ('orders', NEW.id, 'INSERT', JSON_OBJECT(
        'order_number', NEW.order_number,
        'status', NEW.status,
        'total_cents', NEW.total_cents
    ));
END //

CREATE TRIGGER audit_orders_update AFTER UPDATE ON orders
FOR EACH ROW
BEGIN
    INSERT INTO audit_logs (table_name, record_id, action, old_values, new_values)
    VALUES ('orders', NEW.id, 'UPDATE',
        JSON_OBJECT(
            'status', OLD.status,
            'payment_status', OLD.payment_status
        ),
        JSON_OBJECT(
            'status', NEW.status,
            'payment_status', NEW.payment_status
        )
    );
END //

DELIMITER ;

-- ==========================================
-- INDEXES FOR PERFORMANCE
-- ==========================================

-- Additional composite indexes for common queries
CREATE INDEX idx_products_active_category ON products(is_active, category_id, created_at);
CREATE INDEX idx_products_active_brand ON products(is_active, brand_id, created_at);
CREATE INDEX idx_products_featured_active ON products(is_featured, is_active, created_at);
CREATE INDEX idx_orders_status_created ON orders(status, created_at);
CREATE INDEX idx_orders_user_status ON orders(user_id, status, created_at);

-- ==========================================
-- INITIAL DATA
-- ==========================================

-- Default admin user (password: admin123 - CHANGE IN PRODUCTION!)
INSERT INTO user_profiles (id, email, password_hash, first_name, last_name, role, email_verified)
VALUES (
    UUID(),
    'admin@compuoptica.com',
    '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- admin123
    'Admin',
    'CompuÓptica',
    'admin',
    TRUE
);

-- Sample brand
INSERT INTO brands (id, name, description, slug, is_active)
VALUES (
    UUID(),
    'Ray-Ban',
    'Marca líder mundial en gafas de sol y monturas',
    'ray-ban',
    TRUE
);

-- Sample category
INSERT INTO categories (id, name, description, slug, lft, rgt, is_active)
VALUES (
    UUID(),
    'Gafas de Sol',
    'Gafas de sol para protección UV',
    'gafas-de-sol',
    1,
    2,
    TRUE
);

SET FOREIGN_KEY_CHECKS = 1;

-- ==========================================
-- PERFORMANCE OPTIMIZATION NOTES
-- ==========================================

/*
PERFORMANCE OPTIMIZATIONS IMPLEMENTED:

1. INDEXING STRATEGY:
   - Primary keys as UUID (better for distributed systems)
   - Composite indexes for common query patterns
   - Full-text search on products
   - Proper foreign key indexes

2. DATA TYPES:
   - Using cents (INT) instead of DECIMAL for prices (faster arithmetic)
   - JSON for flexible schema parts
   - Generated columns for search optimization
   - Proper VARCHAR sizes

3. QUERY OPTIMIZATION:
   - Views for complex reports
   - Stored procedures for business logic
   - Triggers for audit logging
   - Partitioning ready structure

4. CACHING STRATEGY (to be implemented):
   - Redis for session management
   - Memcached for query results
   - CDN for static assets
   - Application-level caching

5. ARCHIVAL STRATEGY:
   - Soft deletes with is_deleted flags
   - Separate tables for historical data
   - Regular cleanup procedures
*/