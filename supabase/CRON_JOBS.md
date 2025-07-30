# SIIGO Cron Jobs Configuration

Esta documentación explica cómo funcionan los Cron jobs automáticos para la sincronización con SIIGO ERP.

## 📋 Jobs Configurados

### 1. **Inventory Sync** (`siigo-sync-inventory`)
- **Frecuencia**: Cada hora (0 * * * *)
- **Función**: Sincroniza inventario desde SIIGO hacia Supabase
- **Edge Function**: `/functions/v1/sync-inventory`
- **Propósito**: Mantener el cache de productos actualizado

### 2. **Sales Sync** (`siigo-sync-sales`)
- **Frecuencia**: Cada 30 minutos (*/30 * * * *)
- **Función**: Procesa ventas pendientes hacia SIIGO
- **Edge Function**: `/functions/v1/sync-sales`
- **Propósito**: Crear facturas automáticamente para órdenes completadas

### 3. **Cleanup Logs** (`siigo-cleanup-logs`)
- **Frecuencia**: Diariamente a las 2 AM (0 2 * * *)
- **Función**: Limpia logs antiguos y resetea errores
- **Propósito**: Mantener la base de datos limpia

## 🗃️ Tabla de Logs

### `sync_logs`
Almacena el historial de ejecuciones de los jobs:

```sql
CREATE TABLE sync_logs (
    id uuid PRIMARY KEY,
    job_name text NOT NULL,
    status text CHECK (status IN ('success', 'error', 'running')),
    started_at timestamptz DEFAULT now(),
    completed_at timestamptz,
    duration_ms integer,
    records_processed integer DEFAULT 0,
    records_updated integer DEFAULT 0,
    error_message text,
    metadata jsonb DEFAULT '{}',
    created_at timestamptz DEFAULT now()
);
```

## 🔍 Monitoreo

### Ver Estado Actual
```sql
-- Estado de todos los jobs
SELECT * FROM get_latest_sync_status();

-- Historial reciente
SELECT * FROM sync_job_status WHERE rn <= 5;

-- Jobs activos
SELECT jobname, schedule, active 
FROM cron.job 
WHERE jobname LIKE 'siigo-%';
```

### Logs de Errores
```sql
-- Errores recientes
SELECT job_name, error_message, created_at
FROM sync_logs 
WHERE status = 'error' 
AND created_at >= now() - INTERVAL '24 hours'
ORDER BY created_at DESC;
```

## 🛠️ Administración

### Ejecutar Job Manualmente
```sql
-- Trigger inventory sync
SELECT trigger_sync_job('inventory');

-- Trigger sales sync  
SELECT trigger_sync_job('sales');
```

### Pausar/Reanudar Jobs
```sql
-- Pausar job
SELECT cron.unschedule('siigo-sync-inventory');

-- Reanudar job
SELECT cron.schedule(
    'siigo-sync-inventory',
    '0 * * * *',
    $$ [SQL aquí] $$
);
```

### Ver Próximas Ejecuciones
```sql
SELECT 
    jobname,
    schedule,
    active,
    -- Calcular próxima ejecución
    CASE 
        WHEN schedule = '0 * * * *' THEN 
            date_trunc('hour', now()) + INTERVAL '1 hour'
        WHEN schedule = '*/30 * * * *' THEN 
            date_trunc('hour', now()) + 
            CASE 
                WHEN EXTRACT(minute FROM now()) < 30 THEN INTERVAL '30 minutes'
                ELSE INTERVAL '1 hour'
            END
        ELSE NULL
    END as next_run
FROM cron.job 
WHERE jobname LIKE 'siigo-%';
```

## 📊 Panel de Admin

### Funciones para Frontend
```typescript
// Obtener estado de sincronización
const getSyncStatus = async () => {
  const { data, error } = await supabase
    .rpc('get_latest_sync_status');
  return { data, error };
};

// Trigger manual sync
const triggerManualSync = async (jobType: 'inventory' | 'sales') => {
  const { data, error } = await supabase
    .rpc('trigger_sync_job', { job_type: jobType });
  return { data, error };
};

// Obtener logs recientes
const getSyncLogs = async (limit = 20) => {
  const { data, error } = await supabase
    .from('sync_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  return { data, error };
};
```

## 🚨 Alertas y Notificaciones

### Configurar Webhooks para Errores
```sql
-- Función para notificar errores
CREATE OR REPLACE FUNCTION notify_sync_error()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    -- Solo notificar errores críticos
    IF NEW.status = 'error' AND NEW.job_name IN ('siigo-sync-inventory', 'siigo-sync-sales') THEN
        -- Enviar webhook/email de notificación
        PERFORM net.http_post(
            url := 'https://hooks.slack.com/services/YOUR/WEBHOOK/URL',
            headers := jsonb_build_object('Content-Type', 'application/json'),
            body := jsonb_build_object(
                'text', '🚨 SIIGO Sync Error: ' || NEW.job_name,
                'blocks', jsonb_build_array(
                    jsonb_build_object(
                        'type', 'section',
                        'text', jsonb_build_object(
                            'type', 'mrkdwn',
                            'text', '*Error:* ' || COALESCE(NEW.error_message, 'Unknown error')
                        )
                    )
                )
            )
        );
    END IF;
    
    RETURN NEW;
END;
$$;

-- Crear trigger para notificaciones
CREATE TRIGGER sync_error_notification
    AFTER INSERT ON sync_logs
    FOR EACH ROW
    EXECUTE FUNCTION notify_sync_error();
```

## 🔧 Troubleshooting

### Job No Se Ejecuta
1. **Verificar que esté activo**:
   ```sql
   SELECT jobname, active FROM cron.job WHERE jobname = 'siigo-sync-inventory';
   ```

2. **Verificar permisos**:
   ```sql
   SELECT has_table_privilege('postgres', 'cron.job', 'SELECT');
   ```

3. **Revisar logs de PostgreSQL**:
   ```sql
   SELECT * FROM pg_stat_activity WHERE query LIKE '%cron%';
   ```

### Edge Function Falla
1. **Verificar variables de entorno**:
   ```bash
   supabase secrets list
   ```

2. **Test manual de la función**:
   ```bash
   supabase functions invoke sync-inventory --method POST
   ```

3. **Revisar logs de la función**:
   ```bash
   supabase functions logs sync-inventory
   ```

### Jobs Muy Lentos
1. **Revisar duración promedio**:
   ```sql
   SELECT 
       job_name,
       AVG(duration_ms) as avg_duration_ms,
       MAX(duration_ms) as max_duration_ms
   FROM sync_logs 
   WHERE created_at >= now() - INTERVAL '24 hours'
   GROUP BY job_name;
   ```

2. **Optimizar frecuencia si es necesario**:
   ```sql
   -- Cambiar a cada 2 horas en lugar de cada hora
   SELECT cron.schedule(
       'siigo-sync-inventory',
       '0 */2 * * *',
       $$ [SQL aquí] $$
   );
   ```

## 📈 Métricas de Rendimiento

### Dashboard Queries
```sql
-- Métricas de las últimas 24 horas
WITH sync_metrics AS (
    SELECT 
        job_name,
        COUNT(*) as total_runs,
        COUNT(*) FILTER (WHERE status = 'success') as successful_runs,
        COUNT(*) FILTER (WHERE status = 'error') as failed_runs,
        AVG(duration_ms) as avg_duration,
        SUM(records_processed) as total_records_processed
    FROM sync_logs 
    WHERE created_at >= now() - INTERVAL '24 hours'
    GROUP BY job_name
)
SELECT 
    job_name,
    total_runs,
    successful_runs,
    failed_runs,
    ROUND((successful_runs::numeric / total_runs * 100), 2) as success_rate,
    ROUND(avg_duration) as avg_duration_ms,
    total_records_processed
FROM sync_metrics
ORDER BY job_name;
```

## 🔄 Migración y Actualizaciones

### Aplicar Migración
```bash
# Via Supabase CLI
supabase db push

# Via MCP (si configurado)
# La migración se aplicará automáticamente
```

### Rollback si es Necesario
```sql
-- Remover jobs
SELECT cron.unschedule(jobname) 
FROM cron.job 
WHERE jobname LIKE 'siigo-%';

-- Remover tabla de logs
DROP TABLE IF EXISTS sync_logs;
```

## 📋 Checklist de Configuración

- [ ] Migración aplicada exitosamente
- [ ] Jobs creados y activos
- [ ] Variables de entorno configuradas
- [ ] Edge Functions desplegadas
- [ ] Permisos configurados correctamente
- [ ] Logs funcionando
- [ ] Notificaciones configuradas (opcional)
- [ ] Dashboard de monitoreo funcionando
- [ ] Documentación actualizada

---

**Última actualización**: Enero 2025  
**Versión**: 1.0  
**Responsable**: Equipo de Desarrollo CompuÓptica