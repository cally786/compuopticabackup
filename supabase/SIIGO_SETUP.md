# SIIGO Integration Setup Guide

Esta guía explica cómo configurar las variables de entorno necesarias para la integración SIIGO en Supabase Edge Functions.

## 🔑 Variables de Entorno Requeridas

### Para Edge Functions (Supabase)
Las siguientes variables deben configurarse en Supabase para que las Edge Functions funcionen correctamente:

```bash
SIIGO_API_URL=https://api.siigo.com
SIIGO_USERNAME=tu_usuario_siigo
SIIGO_ACCESS_KEY=tu_access_key_siigo
SUPABASE_URL=https://vwcnljszwldodinycxvc.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Para Frontend (React)
Las siguientes variables deben configurarse en el archivo `.env.local` del frontend:

```bash
VITE_SIIGO_API_URL=https://api.siigo.com
VITE_SIIGO_USERNAME=tu_usuario_siigo
VITE_SIIGO_ACCESS_KEY=tu_access_key_siigo
VITE_SUPABASE_URL=https://vwcnljszwldodinycxvc.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## 🚀 Configuración en Producción

### 1. Configurar Variables en Supabase

#### Opción A: Via CLI (Recomendado)
```bash
# Instalar Supabase CLI
npm install -g @supabase/cli

# Login
supabase login

# Configurar variables para Edge Functions
supabase secrets set SIIGO_API_URL=https://api.siigo.com
supabase secrets set SIIGO_USERNAME=tu_usuario_siigo
supabase secrets set SIIGO_ACCESS_KEY=tu_access_key_siigo
supabase secrets set SUPABASE_URL=https://vwcnljszwldodinycxvc.supabase.co
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Verificar configuración
supabase secrets list
```

#### Opción B: Via Dashboard
1. Ir a [Supabase Dashboard](https://supabase.com/dashboard/project/vwcnljszwldodinycxvc)
2. Ir a Settings → Edge Functions
3. En la sección "Environment Variables", agregar:
   - `SIIGO_API_URL`: `https://api.siigo.com`
   - `SIIGO_USERNAME`: `tu_usuario_siigo`
   - `SIIGO_ACCESS_KEY`: `tu_access_key_siigo`
   - `SUPABASE_URL`: `https://vwcnljszwldodinycxvc.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY`: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`

### 2. Desplegar Edge Functions

```bash
# Desplegar función de sincronización de inventario
supabase functions deploy sync-inventory

# Desplegar función de sincronización de ventas
supabase functions deploy sync-sales

# Verificar que las funciones están funcionando
supabase functions invoke sync-inventory --method GET --data '{"health":"true"}'
supabase functions invoke sync-sales --method GET --data '{"health":"true"}'
```

## 🧪 Configuración en Desarrollo Local

### 1. Archivo .env.local (Frontend)

Crear archivo `.env.local` en la raíz del proyecto:

```bash
# SIIGO Configuration
VITE_SIIGO_API_URL=https://api.siigo.com
VITE_SIIGO_USERNAME=tu_usuario_siigo
VITE_SIIGO_ACCESS_KEY=tu_access_key_siigo

# Supabase Configuration
VITE_SUPABASE_URL=https://vwcnljszwldodinycxvc.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ3Y25sanN6d2xkb2RpbnljeHZjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTM0NzA1MjIsImV4cCI6MjA2OTA0NjUyMn0.yAJm0NTJYmp60K7d6ZYtfiHeN1s4O4olIpdkdu91RB8
```

### 2. Configuración Local de Supabase

```bash
# Inicializar proyecto local
supabase init

# Vincular con proyecto remoto
supabase link --project-ref vwcnljszwldodinycxvc

# Configurar variables locales para Edge Functions
supabase secrets set SIIGO_API_URL=https://api.siigo.com --local
supabase secrets set SIIGO_USERNAME=tu_usuario_siigo --local
supabase secrets set SIIGO_ACCESS_KEY=tu_access_key_siigo --local

# Ejecutar Supabase localmente
supabase start

# Servir Edge Functions localmente
supabase functions serve
```

## 🔧 Testing de la Configuración

### 1. Test Frontend SIIGO Service

```bash
# En el navegador, abrir consola y ejecutar:
import { siigoDirectService } from './src/services/siigoDirectService'

// Test de conexión
siigoDirectService.healthCheck().then(console.log)

// Test de verificación de stock
siigoDirectService.verifyStock('PRODUCTO_TEST').then(console.log)
```

### 2. Test Edge Functions

```bash
# Test sync-inventory
curl -X POST 'https://vwcnljszwldodinycxvc.supabase.co/functions/v1/sync-inventory' \
  -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' \
  -H 'Content-Type: application/json'

# Test sync-sales
curl -X POST 'https://vwcnljszwldodinycxvc.supabase.co/functions/v1/sync-sales' \
  -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' \
  -H 'Content-Type: application/json'
```

## 🔒 Consideraciones de Seguridad

### ✅ Buenas Prácticas

1. **Nunca commitear credenciales** al repositorio
2. **Usar variables de entorno** para todas las configuraciones sensibles
3. **Rotar credenciales** regularmente (cada 90 días)
4. **Monitorear logs** de Edge Functions para detectar errores
5. **Configurar alertas** para errores de sincronización

### ⚠️ Variables Sensibles

- `SIIGO_ACCESS_KEY`: Clave de acceso a la API SIIGO (muy sensible)
- `SUPABASE_SERVICE_ROLE_KEY`: Clave de servicio de Supabase (muy sensible)
- `SIIGO_USERNAME`: Usuario SIIGO (sensible)

### 🔍 Monitoreo

```sql
-- Query para monitorear sincronizaciones
SELECT 
  created_at,
  siigo_synced,
  siigo_invoice_id,
  sync_error
FROM orders 
WHERE created_at >= NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- Query para productos sin sincronizar
SELECT 
  name,
  sku,
  siigo_id,
  last_synced_at
FROM products 
WHERE siigo_synced = false OR last_synced_at < NOW() - INTERVAL '1 hour';
```

## 📋 Checklist de Configuración

- [ ] Variables de entorno configuradas en Supabase
- [ ] Variables de entorno configuradas en frontend (.env.local)
- [ ] Edge Functions desplegadas exitosamente
- [ ] Health checks pasando
- [ ] Test de creación de producto funcionando
- [ ] Test de verificación de stock funcionando
- [ ] Test de creación de factura funcionando
- [ ] Cron jobs configurados (siguiente paso)
- [ ] Monitoreo configurado
- [ ] Documentación actualizada

## 🆘 Troubleshooting

### Error: "Failed to authenticate with SIIGO"
- Verificar que `SIIGO_USERNAME` y `SIIGO_ACCESS_KEY` sean correctos
- Verificar que la cuenta SIIGO tenga permisos de API
- Verificar que `SIIGO_API_URL` sea `https://api.siigo.com`

### Error: "Edge Function timeout"
- Aumentar timeout en configuración de Supabase
- Verificar que las variables de entorno estén configuradas
- Revisar logs de Edge Functions

### Error: "Database connection failed"  
- Verificar que `SUPABASE_SERVICE_ROLE_KEY` sea correcta
- Verificar que `SUPABASE_URL` sea correcta
- Verificar que RLS policies permitan acceso

---

**Última actualización**: Enero 2025  
**Versión**: 1.0  
**Responsable**: Equipo de Desarrollo CompuÓptica