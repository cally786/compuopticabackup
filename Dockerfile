# Dockerfile para CompuÓptica - Desarrollo
FROM node:22-alpine

# Información del contenedor
LABEL maintainer="CompuÓptica Team"
LABEL description="CompuÓptica Ecommerce - React + Vite + Supabase"

# Instalar dependencias del sistema
RUN apk add --no-cache \
    curl \
    git \
    python3 \
    make \
    g++

# Crear directorio de trabajo
WORKDIR /app

# Copiar archivos de configuración
COPY package*.json ./
COPY tsconfig*.json ./
COPY vite.config.ts ./
COPY .env* ./

# Instalar dependencias
RUN npm ci --only=production=false

# Copiar código fuente
COPY src/ ./src/
COPY public/ ./public/
COPY index.html ./

# Crear directorio para logs
RUN mkdir -p /app/logs

# Exponer puertos
EXPOSE 5173 8080 3000

# Variables de entorno por defecto
ENV NODE_ENV=development
ENV VITE_PORT=5173
ENV DEBUG_PORT=8080

# Script de inicio
COPY docker-entrypoint.sh ./
RUN chmod +x docker-entrypoint.sh

# Usuario no root para seguridad
RUN addgroup -g 1001 -S nodejs
RUN adduser -S react -u 1001
RUN chown -R react:nodejs /app
USER react

# Comando por defecto
CMD ["./docker-entrypoint.sh"]