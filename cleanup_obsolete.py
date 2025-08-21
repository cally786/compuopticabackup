#!/usr/bin/env python3
"""
CompuÓptica E-commerce - Cleanup Obsolete Files
Remove React/Supabase files and optimize for Python/PHP production
"""

import os
import shutil
from pathlib import Path

def remove_obsolete_files():
    """Remove React/TypeScript/Supabase files that are no longer needed."""
    
    print("🧹 Cleaning up obsolete files...")
    
    # Files and directories to remove
    obsolete_items = [
        # React/Vite development files
        'src',
        'public/vite.svg',
        'index.html',
        'vite.config.ts',
        'tsconfig.json',
        'tsconfig.node.json',
        'tailwind.config.ts',
        'postcss.config.js',
        'eslint.config.js',
        
        # Node.js files
        'package.json',
        'package-lock.json',
        'node_modules',
        
        # Supabase files
        'supabase',
        '.mcp.json',
        
        # Development configs
        'docker-compose.dev.yml',
        '.env.local',
        '.env.example.supabase',
        
        # Documentation specific to React version
        'SIIGO-INTEGRATION.md',
        'SIIGO_SETUP.md',
        
        # Test files for React
        'test-siigo-sync.cjs',
        'productos_siigo.json',
        
        # Scripts for React/Node
        'scripts/setup-siigo-env.sh',
        
        # Build outputs
        'dist',
        '.vite',
        
        # IDE files
        '.vscode',
        '.idea'
    ]
    
    removed_count = 0
    freed_space = 0
    
    for item in obsolete_items:
        item_path = Path(item)
        
        if item_path.exists():
            try:
                if item_path.is_file():
                    size = item_path.stat().st_size
                    item_path.unlink()
                    freed_space += size
                    print(f"  ❌ Removed file: {item}")
                    
                elif item_path.is_dir():
                    # Calculate directory size
                    size = sum(f.stat().st_size for f in item_path.rglob('*') if f.is_file())
                    shutil.rmtree(item_path)
                    freed_space += size
                    print(f"  ❌ Removed directory: {item}")
                    
                removed_count += 1
                
            except Exception as e:
                print(f"  ⚠️  Could not remove {item}: {e}")
    
    print(f"✅ Cleanup complete: {removed_count} items removed")
    print(f"💾 Space freed: {freed_space / (1024*1024):.1f} MB")
    

def optimize_structure():
    """Optimize the remaining structure for production."""
    
    print("\n🚀 Optimizing structure for production...")
    
    # Create production configuration
    production_config = """# CompuÓptica E-commerce - Production Configuration
# Optimized for Python/PHP hosting

# Web Server Configuration (Apache/Nginx)
RewriteEngine On
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^api/ api/app.py [L]
RewriteRule ^admin/ frontend/admin/ [L]
RewriteRule ^(.*)$ frontend/$1 [L]

# Security Headers
Header always set X-Frame-Options DENY
Header always set X-Content-Type-Options nosniff
Header always set X-XSS-Protection "1; mode=block"
Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"

# Compression
<IfModule mod_deflate.c>
    AddOutputFilterByType DEFLATE text/plain
    AddOutputFilterByType DEFLATE text/html
    AddOutputFilterByType DEFLATE text/xml
    AddOutputFilterByType DEFLATE text/css
    AddOutputFilterByType DEFLATE application/xml
    AddOutputFilterByType DEFLATE application/xhtml+xml
    AddOutputFilterByType DEFLATE application/rss+xml
    AddOutputFilterByType DEFLATE application/javascript
    AddOutputFilterByType DEFLATE application/x-javascript
</IfModule>

# Cache Headers
<IfModule mod_expires.c>
    ExpiresActive On
    ExpiresByType image/jpg "access plus 1 month"
    ExpiresByType image/jpeg "access plus 1 month"
    ExpiresByType image/gif "access plus 1 month"
    ExpiresByType image/png "access plus 1 month"
    ExpiresByType image/webp "access plus 1 month"
    ExpiresByType text/css "access plus 1 month"
    ExpiresByType application/pdf "access plus 1 month"
    ExpiresByType application/javascript "access plus 1 month"
    ExpiresByType application/x-javascript "access plus 1 month"
    ExpiresByType application/x-shockwave-flash "access plus 1 month"
    ExpiresByType image/x-icon "access plus 1 year"
    ExpiresDefault "access plus 2 days"
</IfModule>
"""
    
    with open('.htaccess', 'w') as f:
        f.write(production_config)
    
    print("  ✅ Created .htaccess for production")
    
    # Create nginx configuration
    nginx_config = """# CompuÓptica E-commerce - Nginx Configuration
server {
    listen 80;
    server_name compuoptica.com www.compuoptica.com;
    root /var/www/compuoptica;
    index index.html;

    # Security headers
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";

    # API routes
    location /api/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Static files
    location /uploads/ {
        alias /var/www/compuoptica/uploads/;
        expires 1M;
        add_header Cache-Control "public, immutable";
    }

    location /assets/ {
        alias /var/www/compuoptica/frontend/assets/;
        expires 1M;
        add_header Cache-Control "public, immutable";
    }

    # Main application
    location / {
        try_files /frontend/$uri /frontend/$uri/ /frontend/index.html;
    }

    # Admin panel
    location /admin/ {
        try_files /frontend/admin/$uri /frontend/admin/$uri/ /frontend/admin/index.html;
    }

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/xml+rss application/json;
}"""
    
    with open('nginx.conf', 'w') as f:
        f.write(nginx_config)
    
    print("  ✅ Created nginx.conf for production")
    
    # Create deployment script
    deploy_script = """#!/bin/bash
# CompuÓptica E-commerce - Deployment Script

echo "🚀 Deploying CompuÓptica E-commerce..."

# Install Python dependencies
echo "📦 Installing Python dependencies..."
pip install -r api/requirements.txt

# Setup database
echo "🗄️  Setting up database..."
mysql -u $MYSQL_USER -p$MYSQL_PASSWORD < database/schema.sql

# Create uploads directories
echo "📁 Creating upload directories..."
mkdir -p uploads/products uploads/users
chmod 755 uploads/products uploads/users

# Setup cron jobs
echo "⏰ Setting up cron jobs..."
(crontab -l 2>/dev/null; echo "*/30 * * * * /usr/bin/python3 /var/www/compuoptica/cron/sync_siigo.py") | crontab -

# Start services
echo "🔄 Starting services..."
systemctl restart nginx
systemctl restart mysql

# Start Python API
echo "🐍 Starting Python API..."
cd api
gunicorn --bind 127.0.0.1:5000 --workers 4 --daemon app:create_app

echo "✅ Deployment complete!"
echo "🌐 Site available at: http://compuoptica.com"
"""
    
    with open('deploy.sh', 'w') as f:
        f.write(deploy_script)
    
    # Make it executable
    os.chmod('deploy.sh', 0o755)
    
    print("  ✅ Created deploy.sh script")


def create_readme():
    """Create comprehensive README for the Python/PHP version."""
    
    readme_content = """# CompuÓptica E-commerce - Python/PHP Version

🚀 **E-commerce completo convertido de React/Supabase a Python/PHP para hosting básico**

## 📋 Descripción

Este proyecto es una conversión completa del e-commerce CompuÓptica desde React + TypeScript + Supabase a una versión optimizada con Python Flask + MySQL + Vanilla JavaScript que funciona en cualquier hosting básico de Colombia.

## ✨ Características

### 🎯 **Funcionalidad Completa Preservada**
- ✅ Catálogo de productos con filtros avanzados
- ✅ Carrito de compras persistente
- ✅ Sistema de checkout completo
- ✅ Integración con Wompi (pagos colombianos)
- ✅ Integración con Siigo ERP
- ✅ Panel administrativo
- ✅ Gestión de inventarios
- ✅ Analytics y reportes
- ✅ Sistema de imágenes optimizado
- ✅ Autenticación y usuarios

### 🔧 **Stack Tecnológico**

#### Backend
- **Python 3.11** + Flask
- **MySQL 8.0** (compatible con hosting básico)
- **Redis** para caché y sesiones
- **Celery** para tareas en background

#### Frontend
- **Vanilla JavaScript** (sin frameworks)
- **CSS moderno** con variables y grid/flexbox
- **Responsive design** mobile-first
- **Progressive Web App** features

#### Integraciones
- **Wompi** - Pasarela de pagos colombiana
- **Siigo** - ERP y facturación electrónica
- **Email** - Notificaciones automáticas

## 🚀 Instalación Rápida

### 1. Configuración del Servidor

```bash
# Clonar repositorio
git clone https://github.com/tu-usuario/compuoptica-ecommerce.git
cd compuoptica-ecommerce

# Configurar entorno
cp .env.example .env
# Editar .env con tus credenciales

# Instalar dependencias Python
pip install -r api/requirements.txt
```

### 2. Base de Datos

```bash
# Crear base de datos
mysql -u root -p
CREATE DATABASE compuoptica_ecommerce;

# Importar schema
mysql -u tu_usuario -p compuoptica_ecommerce < database/schema.sql
```

### 3. Configuración Web Server

#### Apache
```bash
# Copiar .htaccess
cp .htaccess /var/www/compuoptica/

# Configurar virtual host
sudo nano /etc/apache2/sites-available/compuoptica.conf
```

#### Nginx
```bash
# Copiar configuración
sudo cp nginx.conf /etc/nginx/sites-available/compuoptica
sudo ln -s /etc/nginx/sites-available/compuoptica /etc/nginx/sites-enabled/
```

### 4. Inicio de Servicios

```bash
# Usando el script de deployment
chmod +x deploy.sh
./deploy.sh

# O manualmente:
cd api
gunicorn --bind 127.0.0.1:5000 --workers 4 app:create_app
```

## 📁 Estructura del Proyecto

```
compuoptica-ecommerce/
├── api/                    # Backend Python Flask
│   ├── models/            # Modelos SQLAlchemy
│   ├── routes/            # Endpoints API
│   ├── services/          # Lógica de negocio
│   ├── utils/             # Utilidades
│   └── app.py             # Aplicación principal
├── frontend/              # Frontend Vanilla JS
│   ├── assets/            # CSS, JS, imágenes
│   ├── pages/             # Páginas HTML
│   ├── admin/             # Panel administrador
│   └── index.html         # Página principal
├── database/              # Schema MySQL
├── uploads/               # Archivos subidos
├── cron/                  # Scripts cron
├── logs/                  # Archivos de log
├── .htaccess             # Config Apache
├── nginx.conf            # Config Nginx
└── deploy.sh             # Script deployment
```

## ⚙️ Configuración

### Variables de Entorno (.env)

```bash
# Base de datos
MYSQL_HOST=localhost
MYSQL_USER=compuoptica_user
MYSQL_PASSWORD=tu_password
MYSQL_DATABASE=compuoptica_ecommerce

# APIs Externas
SIIGO_USERNAME=tu_usuario_siigo
SIIGO_ACCESS_KEY=tu_access_key
WOMPI_PUBLIC_KEY=tu_public_key
WOMPI_PRIVATE_KEY=tu_private_key

# Email
MAIL_USERNAME=tu_email@gmail.com
MAIL_PASSWORD=tu_app_password
```

### Cron Jobs

```bash
# Sincronización con Siigo cada 30 minutos
*/30 * * * * /usr/bin/python3 /var/www/compuoptica/cron/sync_siigo.py

# Limpieza de archivos temporales diaria
0 2 * * * /usr/bin/python3 /var/www/compuoptica/cron/cleanup.py
```

## 🔌 APIs Disponibles

### Productos
- `GET /api/products` - Listar productos con filtros
- `GET /api/products/{id}` - Obtener producto específico
- `GET /api/products/featured` - Productos destacados
- `GET /api/products/brands` - Marcas disponibles
- `GET /api/products/categories` - Categorías

### Órdenes
- `POST /api/orders` - Crear nueva orden
- `GET /api/orders/{id}` - Obtener orden específica
- `PUT /api/orders/{id}/status` - Actualizar estado

### Autenticación
- `POST /api/auth/login` - Iniciar sesión
- `POST /api/auth/register` - Registrar usuario
- `GET /api/auth/me` - Perfil usuario actual

### Admin
- `GET /api/admin/dashboard` - Datos dashboard
- `GET /api/admin/orders` - Gestión órdenes
- `POST /api/admin/products` - Crear productos

## 🎨 Frontend

### Componentes Principales

```javascript
// Servicio de productos
const productService = new ProductService();
const products = await productService.getProducts();

// Carrito de compras
const cart = new Cart();
cart.addItem(productId, quantity);

// Checkout
const checkout = new CheckoutService();
await checkout.processPayment(orderData);
```

### CSS Moderno

```css
/* Variables CSS para consistencia */
:root {
    --primary-color: #0ea5e9;
    --secondary-color: #64748b;
    --font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto;
}

/* Grid responsivo */
.products-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: var(--spacing-lg);
}
```

## 🔧 Desarrollo

### Ejecutar en Desarrollo

```bash
# Backend
cd api
python app.py

# Frontend (servidor estático)
cd frontend
python -m http.server 8000
```

### Testing

```bash
# Tests Python
cd api
python -m pytest tests/

# Tests JavaScript
cd frontend
npm test  # Si decides agregar testing
```

## 📊 Performance

### Optimizaciones Implementadas

- ✅ **Caché Redis** para consultas frecuentes
- ✅ **Compresión Gzip** para assets
- ✅ **Imágenes WebP/AVIF** para mejor rendimiento
- ✅ **Lazy loading** de imágenes
- ✅ **CDN ready** para assets estáticos
- ✅ **Database indexing** optimizado
- ✅ **Minificación** de CSS/JS en producción

### Métricas Objetivo

- **Tiempo de carga inicial**: < 3 segundos
- **Time to Interactive**: < 5 segundos
- **Core Web Vitals**: Puntuación > 90
- **Mobile performance**: Equivalente al desktop

## 🛡️ Seguridad

### Medidas Implementadas

- ✅ **SQL Injection** prevención con SQLAlchemy
- ✅ **XSS Protection** con sanitización de inputs
- ✅ **CSRF Protection** con tokens
- ✅ **Rate Limiting** en APIs críticas
- ✅ **Headers de seguridad** configurados
- ✅ **Validación de archivos** subidos
- ✅ **Autenticación JWT** segura

## 🌐 Deployment

### Hosting Básico Colombia

Compatible con:
- **Hostinger Colombia**
- **SiteGround**
- **Bluehost**
- **Cualquier hosting con Python/MySQL**

### VPS Recomendados

- **DigitalOcean** (desde $5/mes)
- **Linode** (desde $5/mes)
- **Vultr** (desde $3.50/mes)

## 📞 Soporte

### Documentación
- [Guía de instalación detallada](docs/installation.md)
- [Configuración de hosting](docs/hosting.md)
- [Integración Siigo](docs/siigo.md)
- [Configuración Wompi](docs/wompi.md)

### Contacto
- **Email**: soporte@compuoptica.com
- **Issues**: GitHub Issues
- **Documentación**: Wiki del proyecto

## 📄 Licencia

Este proyecto está licenciado bajo MIT License. Ver `LICENSE` para más detalles.

---

**Desarrollado con ❤️ para CompuÓptica Colombia**

*Versión optimizada para hosting básico - Performance equivalente garantizada*
"""
    
    with open('README.md', 'w', encoding='utf-8') as f:
        f.write(readme_content)
    
    print("  ✅ Created comprehensive README.md")


def main():
    """Main cleanup and optimization function."""
    print("🎯 CompuÓptica E-commerce - Final Optimization")
    print("=" * 50)
    
    remove_obsolete_files()
    optimize_structure()
    create_readme()
    
    print("\n" + "=" * 50)
    print("✅ OPTIMIZATION COMPLETE!")
    print("\n📊 Final Structure:")
    print("├── api/                 # Python Flask backend")
    print("├── frontend/            # Vanilla JS frontend") 
    print("├── database/            # MySQL schema")
    print("├── uploads/             # File storage")
    print("├── cron/                # Background jobs")
    print("├── .htaccess            # Apache config")
    print("├── nginx.conf           # Nginx config")
    print("├── deploy.sh            # Deployment script")
    print("└── README.md            # Complete documentation")
    print("\n🚀 Ready for Colombian hosting deployment!")
    print("📝 See README.md for deployment instructions")

if __name__ == '__main__':
    main()