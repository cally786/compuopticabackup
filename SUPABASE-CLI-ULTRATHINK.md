# 🚀 SUPABASE CLI + MCP - GUÍA ULTRATHINK

Documentación completa para desarrollo con Supabase CLI y MCP basada en experiencia práctica del proyecto CompuÓptica.

## 📋 TABLA DE CONTENIDOS

1. [Configuración Inicial](#configuración-inicial)
2. [Autenticación](#autenticación)
3. [Gestión de Proyectos](#gestión-de-proyectos)
4. [Desarrollo Local](#desarrollo-local)
5. [Edge Functions](#edge-functions)
6. [Base de Datos](#base-de-datos)
7. [MCP Integration](#mcp-integration)
8. [Diagnóstico y Logs](#diagnóstico-y-logs)
9. [Troubleshooting](#troubleshooting)
10. [Mejores Prácticas ULTRATHINK](#mejores-prácticas-ultrathink)

---

## 🔧 CONFIGURACIÓN INICIAL

### **Instalación**
```bash
# Instalar Supabase CLI
npm install -g @supabase/supabase

# Verificar instalación
npx supabase --version
```

### **Estructura de Proyecto**
```
proyecto/
├── supabase/
│   ├── config.toml          # Configuración principal
│   ├── functions/           # Edge Functions
│   │   └── sync-inventory/
│   │       ├── index.ts
│   │       └── deno.json
│   ├── migrations/          # Migraciones de DB
│   └── seed.sql            # Data inicial
├── .mcp.json               # Configuración MCP
└── CLAUDE.md               # Documentación del proyecto
```

---

## 🔐 AUTENTICACIÓN

### **Tokens de Acceso**

#### **1. Personal Access Token**
```bash
# Login con token personal
npx supabase login --token sbp_cd39089e5a664efd8c2bbd8623ba65e8ad052633

# Verificar autenticación
npx supabase projects list
```

#### **2. Tipos de Tokens**
- **Personal Access Token**: Para CLI y deployment (`sbp_xxxxx`)
- **Anon Key**: Para frontend (`eyJhbGciOiJIUzI1NiI...`)
- **Service Role Key**: Para backend/Edge Functions (`eyJhbGciOiJIUzI1NiI...`)

#### **3. Obtener Tokens**
```bash
# Listar todos los tokens del proyecto
npx supabase projects api-keys --project-ref vwcnljszwldodinycxvc
```

### **Problemas Comunes de Autenticación**

#### **❌ Error 403: "Your account does not have the necessary privileges"**
**Causa**: Token sin permisos suficientes para Edge Functions
**Solución**: 
1. Generar nuevo token con permisos completos
2. Verificar rol en la organización (debe ser Owner/Administrator)

#### **❌ Proyecto no aparece en `projects list`**
**Causa**: Token de diferente organización
**Solución**:
```bash
# Login con token correcto
npx supabase login --token [TOKEN_CORRECTO]
npx supabase projects list
```

---

## 🏗️ GESTIÓN DE PROYECTOS

### **Comandos Básicos**
```bash
# Listar proyectos disponibles
npx supabase projects list

# Listar organizaciones
npx supabase orgs list

# Crear nuevo proyecto
npx supabase projects create "Mi Proyecto"

# Linkear proyecto local a remoto
npx supabase link --project-ref vwcnljszwldodinycxvc
```

### **Información del Proyecto**
```bash
# Ver detalles del proyecto
npx supabase status

# Ver URL del proyecto
npx supabase projects api-keys --project-ref PROJECT_REF
```

---

## 💻 DESARROLLO LOCAL

### **Stack Local Completo**
```bash
# Inicializar proyecto local
npx supabase init

# Iniciar stack local (PostgreSQL, API, Auth, Storage, etc.)
npx supabase start

# Parar stack local
npx supabase stop

# Reset completo de la base de datos local
npx supabase db reset
```

### **URLs Locales (cuando stack está activo)**
- **API**: http://localhost:54321
- **Database**: postgresql://postgres:postgres@localhost:54322/postgres
- **Studio**: http://localhost:54323
- **Inbucket (Email testing)**: http://localhost:54324

### **Configuración (config.toml)**
```toml
# Configuración básica funcional
project_id = "nombre-proyecto"

[api]
enabled = true
port = 54321

[db]
port = 54322
major_version = 15  # Importante: usar versión correcta

[edge_runtime]
enabled = true
policy = "oneshot"
deno_version = 1
```

---

## ⚡ EDGE FUNCTIONS

### **Gestión de Functions**

#### **Crear nueva función**
```bash
# Crear function
npx supabase functions new mi-funcion

# Estructura creada
supabase/functions/mi-funcion/
├── index.ts
└── deno.json
```

#### **Deploy de Functions**
```bash
# Deploy función específica
npx supabase functions deploy sync-inventory --project-ref vwcnljszwldodinycxvc

# Deploy todas las funciones
npx supabase functions deploy --project-ref vwcnljszwldodinycxvc

# Listar funciones deployadas
npx supabase functions list
```

#### **Testing Local**
```bash
# Servir funciones localmente
npx supabase functions serve

# Probar función específica
curl -X POST "http://localhost:54321/functions/v1/mi-funcion" \
  -H "Content-Type: application/json" \
  -d '{}'
```

### **Estructura de Edge Function**
```typescript
// index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// CORS headers para testing
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    // Inicializar cliente Supabase
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Lógica de la función aquí
    
    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json', ...corsHeaders }
    })

  } catch (error) {
    return new Response(JSON.stringify({
      success: false,
      error: error.message
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...corsHeaders }
    })
  }
})
```

#### **deno.json**
```json
{
  "imports": {
    "supabase": "https://esm.sh/@supabase/supabase-js@2"
  }
}
```

### **Variables de Entorno en Functions**
```bash
# Configurar secrets
npx supabase secrets set SIIGO_USERNAME=usuario --project-ref PROJECT_REF
npx supabase secrets set SIIGO_ACCESS_KEY=key --project-ref PROJECT_REF

# Listar secrets
npx supabase secrets list --project-ref PROJECT_REF
```

### **Testing de Functions**

#### **Desde CLI (con timeout extendido)**
```bash
curl -X POST "https://PROJECT_REF.supabase.co/functions/v1/mi-funcion" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer SERVICE_ROLE_KEY" \
  -d '{}' \
  --max-time 300
```

#### **Desde Dashboard (Recomendado para functions largas)**
1. Ir a: `https://supabase.com/dashboard/project/PROJECT_REF/functions`
2. Seleccionar función
3. Click "Invoke" o "Test"
4. Usar método POST con body `{}`

---

## 🗄️ BASE DE DATOS

### **Migraciones**
```bash
# Crear nueva migración
npx supabase migration new agregar_tabla_productos

# Aplicar migraciones a local
npx supabase db reset

# Push cambios locales a remoto
npx supabase db push --project-ref PROJECT_REF

# Pull cambios remotos a local
npx supabase db pull --project-ref PROJECT_REF
```

### **Generación de Tipos TypeScript**
```bash
# Generar tipos desde esquema local
npx supabase gen types typescript --local > src/types/supabase.ts

# Generar tipos desde esquema remoto
npx supabase gen types typescript --project-id PROJECT_REF > src/types/supabase.ts
```

### **Backup y Restauración**
```bash
# Dump de la base de datos
npx supabase db dump --project-ref PROJECT_REF > backup.sql

# Restaurar desde dump
npx supabase db reset
psql -h localhost -p 54322 -U postgres -d postgres < backup.sql
```

---

## 🔌 MCP INTEGRATION

### **Configuración MCP (.mcp.json)**
```json
{
  "mcpServers": {
    "supabase": {
      "command": "node",
      "args": ["/path/to/supabase-mcp-server"],
      "env": {
        "SUPABASE_URL": "https://vwcnljszwldodinycxvc.supabase.co",
        "SUPABASE_SERVICE_ROLE_KEY": "eyJhbGciOiJIUzI1NiI...",
        "SUPABASE_PROJECT_REF": "vwcnljszwldodinycxvc"
      }
    }
  }
}
```

### **Funciones MCP Disponibles**

#### **Gestión de Proyectos**
- `mcp__supabase__get_project_url()`: Obtener URL del proyecto
- `mcp__supabase__get_anon_key()`: Obtener anon key
- `mcp__supabase__generate_typescript_types()`: Generar tipos TS

#### **Base de Datos**
- `mcp__supabase__execute_sql(query)`: Ejecutar SQL directamente
- `mcp__supabase__apply_migration(name, query)`: Aplicar migración
- `mcp__supabase__list_tables(schemas)`: Listar tablas
- `mcp__supabase__list_migrations()`: Listar migraciones

#### **Edge Functions**
- `mcp__supabase__list_edge_functions()`: Listar functions
- `mcp__supabase__deploy_edge_function(name, files)`: Deploy function

#### **Logs y Diagnóstico**
- `mcp__supabase__get_logs(service)`: Obtener logs (último minuto)
- `mcp__supabase__get_advisors(type)`: Advisores de seguridad/performance

### **Ventajas del MCP sobre CLI**
1. **Acceso Programático**: Integración directa en workflows
2. **Sin Problemas de Autenticación**: Usa service role keys
3. **Logs en Tiempo Real**: Acceso a logs de API/functions
4. **Deployment Confiable**: No depende de tokens CLI
5. **Advisores Automáticos**: Alertas de seguridad/performance

---

## 📊 DIAGNÓSTICO Y LOGS

### **Logs de Edge Functions**

#### **Via Dashboard (Más Completo)**
```
https://supabase.com/dashboard/project/PROJECT_REF/functions/FUNCTION_NAME/logs
```

#### **Via MCP (Último Minuto)**
```typescript
// Logs de diferentes servicios
mcp__supabase__get_logs("edge-function")  // Edge Functions
mcp__supabase__get_logs("api")           // API requests
mcp__supabase__get_logs("postgres")      // Database
mcp__supabase__get_logs("auth")          // Authentication
```

### **Análisis de Logs API**
Los logs de API muestran:
- **Status 200**: Éxito
- **Status 400**: Bad Request (datos incorrectos)
- **Status 406**: Not Acceptable (headers/content-type)
- **Status 500**: Server Error (error en función)

#### **Ejemplo de Análisis de Error**
```json
{
  "event_message": "POST | 400 | IP | ID | /rest/v1/products | Deno/1.45.2",
  "method": "POST",
  "path": "/rest/v1/products",
  "status_code": 400
}
```
**Interpretación**: Error 400 al insertar producto → Campos requeridos faltantes o tipos incorrectos

### **Advisores de Seguridad**
```typescript
// Verificar issues de seguridad
mcp__supabase__get_advisors("security")

// Verificar issues de performance  
mcp__supabase__get_advisors("performance")
```

---

## 🛠️ TROUBLESHOOTING

### **Errores Comunes y Soluciones**

#### **1. "failed to parse config" - config.toml inválido**
**Síntomas**:
```bash
failed to parse config: 3 error(s) decoding:
* 'auth' has invalid keys: web3
* 'db.migrations' has invalid keys: enabled
```

**Solución**:
```bash
# Comentar o remover secciones problemáticas
# [auth.web3.solana]
# enabled = false

# [db.migrations]  
# enabled = true
```

#### **2. "Invalid db.major_version: 17"**
**Causa**: Versión de PostgreSQL incorrecta
**Solución**:
```toml
[db]
major_version = 15  # Cambiar a versión compatible
```

#### **3. Function timeout en curl**
**Causa**: Función procesa muchos datos (normal)
**Solución**: Usar Dashboard para testing o aumentar timeout
```bash
curl --max-time 300  # 5 minutos timeout
```

#### **4. Error 400 en inserts a base de datos**
**Diagnóstico**: Verificar schema
```sql
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'productos' 
ORDER BY ordinal_position;
```

**Solución**: Ajustar datos a match con schema exacto

#### **5. JWT Verification Error**
**Causa**: Function con `verify_jwt: true` pero sin JWT válido
**Solución Temporal**:
```typescript
// En la función, deshabilitar verificación temporalmente
const url = new URL(req.url)
const isTest = url.searchParams.get('test') === 'true'
// Skip JWT check for testing
```

### **Comandos de Diagnóstico**
```bash
# Ver estado general
npx supabase status

# Verificar configuración
npx supabase --help

# Test de conectividad
curl -I https://PROJECT_REF.supabase.co/rest/v1/

# Verificar functions deployadas
npx supabase functions list
```

---

## 🎯 MEJORES PRÁCTICAS ULTRATHINK

### **1. Autenticación Robusta**
```bash
# Siempre verificar que el proyecto esté linkeado
npx supabase projects list | grep "●"

# Usar tokens con permisos específicos para cada tarea
# Personal Access Token: Deployment
# Service Role Key: Functions/Backend
# Anon Key: Frontend
```

### **2. Edge Functions Optimizadas**

#### **Estructura Recomendada**
```typescript
// ✅ BUENA PRÁCTICA
interface SyncResult {
  success: boolean
  processed: number
  created: number
  updated: number
  errors: string[]
  duration: number
  timestamp: string
}

class ServiceClass {
  private baseUrl: string
  private credentials: any
  
  async authenticate(): Promise<boolean> { /* */ }
  async processData(): Promise<ResultType[]> { /* */ }
}

serve(async (req: Request) => {
  const startTime = Date.now()
  
  try {
    // Lógica principal
    const result: SyncResult = {
      success: true,
      // ... otros campos
      duration: Date.now() - startTime
    }
    
    return new Response(JSON.stringify(result), {
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (error) {
    // Error handling completo
  }
})
```

#### **Paginación en APIs Externas**
```typescript
async getAllData(): Promise<any[]> {
  let allItems: any[] = []
  let page = 1
  let hasMore = true
  
  while (hasMore && page <= 50) { // Safety limit
    const response = await this.makeRequest(`/api/data?page=${page}&page_size=100`)
    const items = response.results || response.data || []
    
    if (items.length === 0) {
      hasMore = false
    } else {
      allItems = [...allItems, ...items]
      hasMore = !!(response._links?.next)
      page++
    }
  }
  
  return allItems
}
```

### **3. Gestión de Errores ULTRATHINK**
```typescript
// Errores específicos con context
try {
  await operation()
} catch (error) {
  const errorMsg = `Failed to ${operation_name} for ${context}: ${error.message}`
  console.error(errorMsg)
  errors.push(errorMsg)
  // Continuar con siguiente item, no fallar todo
}
```

### **4. Testing Estratégico**

#### **Desarrollo**
```bash
# 1. Testing local primero
npx supabase functions serve
curl -X POST "http://localhost:54321/functions/v1/mi-funcion"

# 2. Deploy y test simple
npx supabase functions deploy mi-funcion --project-ref PROJECT_REF
curl -X POST "https://PROJECT_REF.supabase.co/functions/v1/mi-funcion" --max-time 300

# 3. Testing completo desde Dashboard
```

#### **Monitoring**
```typescript
// Incluir métricas detalladas en responses
const result = {
  success: true,
  total_processed: items.length,
  created: newItems,
  updated: updatedItems,
  errors: errors.length,
  duration: Date.now() - startTime,
  timestamp: new Date().toISOString(),
  // Debug info para development
  sample_items: items.slice(0, 3),
  error_details: errors
}
```

### **5. Config Management**
```toml
# config.toml - Solo configuraciones necesarias
project_id = "mi-proyecto"

[api]
enabled = true
port = 54321

[db]
port = 54322
major_version = 15  # Usar versión exacta del proyecto remoto

[edge_runtime]
enabled = true
policy = "oneshot"    # Hot reload para desarrollo
deno_version = 1

# Comentar secciones no utilizadas para evitar errores
# [auth.web3.solana]
# [db.migrations]
```

### **6. Schema Consistency**
```sql
-- Siempre verificar schema antes de deployar functions
\d+ tabla_nombre

-- Usar tipos exactos
ALTER TABLE products 
ADD COLUMN price_cents INTEGER,  -- No "price"
ADD COLUMN siigo_id TEXT;

-- Campos NOT NULL requieren valores
ALTER TABLE products 
ALTER COLUMN category_id SET NOT NULL,
ALTER COLUMN brand_id SET NOT NULL;
```

### **7. Deployment Pipeline**
```bash
# Pipeline recomendado
1. npx supabase db pull --project-ref PROJECT_REF  # Sync schema
2. npx supabase gen types typescript --project-id PROJECT_REF > types.ts
3. # Desarrollar función localmente
4. npx supabase functions serve  # Test local
5. npx supabase functions deploy FUNCTION --project-ref PROJECT_REF
6. # Test desde Dashboard con datos reales
7. mcp__supabase__get_advisors("security")  # Verificar seguridad
```

---

## 📚 RECURSOS ADICIONALES

### **Documentación Oficial**
- [Supabase CLI Reference](https://supabase.com/docs/reference/cli)
- [Edge Functions Guide](https://supabase.com/docs/guides/functions)
- [Local Development](https://supabase.com/docs/guides/local-development)

### **Configuración del Proyecto**
```bash
# URLs importantes
Dashboard: https://supabase.com/dashboard/project/vwcnljszwldodinycxvc
Functions: https://supabase.com/dashboard/project/vwcnljszwldodinycxvc/functions
Database: https://supabase.com/dashboard/project/vwcnljszwldodinycxvc/editor

# Credentials
Project REF: vwcnljszwldodinycxvc
Access Token: sbp_cd39089e5a664efd8c2bbd8623ba65e8ad052633
Anon Key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## 🏁 CONCLUSIÓN

Esta documentación cubre el **flujo completo ULTRATHINK** para desarrollo con Supabase CLI + MCP basado en experiencia práctica. La combinación de ambas herramientas proporciona:

- **CLI**: Para desarrollo local y deployment
- **MCP**: Para operaciones programáticas y diagnóstico avanzado
- **Dashboard**: Para testing y monitoreo visual

**Principio ULTRATHINK**: *Siempre tener múltiples formas de hacer la misma tarea y diagnosticar problemas desde diferentes ángulos.*

---

**Última actualización**: Julio 2025  
**Proyecto**: CompuÓptica Ecommerce  
**Autor**: Claude Code ULTRATHINK