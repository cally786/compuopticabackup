# Multi-stage Docker build para aplicación React + Vite optimizada

# =====================================
# Stage 1: Build Dependencies
# =====================================
FROM node:20-alpine AS dependencies

WORKDIR /app

# Instalar dependencias del sistema necesarias
RUN apk add --no-cache \
    python3 \
    make \
    g++ \
    && ln -sf python3 /usr/bin/python

# Copiar archivos de dependencias
COPY package*.json ./

# Instalar dependencias con optimizaciones
RUN npm ci --only=production --no-audit --prefer-offline --progress=false

# =====================================
# Stage 2: Build Application  
# =====================================
FROM node:20-alpine AS builder

WORKDIR /app

# Copiar dependencias instaladas
COPY --from=dependencies /app/node_modules ./node_modules

# Copiar código fuente
COPY . .

# Variables de entorno para build
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ARG NODE_ENV=production

ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY
ENV NODE_ENV=$NODE_ENV

# Build de la aplicación
RUN npm run build

# =====================================
# Stage 3: Production Server
# =====================================
FROM nginx:1.25-alpine AS production

# Instalar herramientas para debugging
RUN apk add --no-cache \
    curl \
    jq \
    htop \
    nano

# Copiar configuración personalizada de Nginx
COPY <<EOF /etc/nginx/conf.d/default.conf
# Configuración optimizada para aplicación React SPA
server {
    listen 80;
    server_name localhost;
    
    # Logs detallados
    access_log /var/log/nginx/access.log combined;
    error_log /var/log/nginx/error.log debug;
    
    # Directorio de archivos estáticos
    root /usr/share/nginx/html;
    index index.html;
    
    # Compresión gzip
    gzip on;
    gzip_types
        text/plain
        text/css
        application/json
        application/javascript
        text/xml
        application/xml
        application/xml+rss
        text/javascript;
    
    # Headers de seguridad
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    
    # Cache para assets estáticos
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|otf)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
    
    # Configuración SPA - todas las rutas van a index.html
    location / {
        try_files \$uri \$uri/ /index.html;
        
        # Headers para desarrollo
        add_header X-Served-By "CompuOptica-Docker" always;
        add_header X-Timestamp "\$date_gmt" always;
    }
    
    # Health check endpoint
    location /health {
        access_log off;
        return 200 "healthy\n";
        add_header Content-Type text/plain;
    }
    
    # API proxy (si necesitas proxy a backend)
    location /api/ {
        # Configurar aquí si tienes backend
        return 404;
    }
}
EOF

# Copiar archivos construidos
COPY --from=builder /app/dist /usr/share/nginx/html

# Crear script de inicio con logging mejorado
COPY <<EOF /docker-entrypoint.sh
#!/bin/sh
set -e

echo "🚀 Iniciando CompuÓptica Ecommerce..."
echo "📅 Fecha: \$(date)"
echo "🐳 Container ID: \$(hostname)"
echo "📱 Entorno: \$NODE_ENV"

# Verificar archivos críticos
if [ ! -f "/usr/share/nginx/html/index.html" ]; then
    echo "❌ ERROR: index.html no encontrado"
    exit 1
fi

echo "✅ Archivos estáticos verificados"

# Mostrar configuración de Nginx
echo "📋 Configuración de Nginx:"
nginx -t

# Iniciar Nginx con logging detallado
echo "🎯 Iniciando servidor en puerto 80..."
exec nginx -g 'daemon off;'
EOF

RUN chmod +x /docker-entrypoint.sh

# Metadata del contenedor
LABEL \
    maintainer="CompuOptica Dev Team" \
    version="1.0.0" \
    description="CompuOptica Ecommerce React Application" \
    org.opencontainers.image.source="https://github.com/compuoptica/ecommerce"

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD curl -f http://localhost/health || exit 1

# Exponer puerto
EXPOSE 80

# Usuario no root para seguridad
USER nginx

# Punto de entrada
ENTRYPOINT ["/docker-entrypoint.sh"]

# =====================================
# Stage 4: Development (opcional)
# =====================================
FROM node:20-alpine AS development

WORKDIR /app

# Instalar dependencias de desarrollo
RUN apk add --no-cache git curl

# Copiar package.json
COPY package*.json ./

# Instalar todas las dependencias (incluyendo dev)
RUN npm install

# Copiar código fuente
COPY . .

# Exponer puerto de desarrollo
EXPOSE 5173

# Variables de entorno para desarrollo
ENV NODE_ENV=development
ENV VITE_HOST=0.0.0.0
ENV VITE_PORT=5173

# Script de desarrollo con logging
COPY <<EOF /start-dev.sh
#!/bin/sh
echo "🔧 Iniciando modo desarrollo..."
echo "📅 Fecha: \$(date)"
echo "🐳 Container ID: \$(hostname)"
echo "🌐 Servidor disponible en: http://localhost:5173"
echo "🔄 Hot reload activado"

exec npm run dev -- --host 0.0.0.0 --port 5173
EOF

RUN chmod +x /start-dev.sh

CMD ["/start-dev.sh"]