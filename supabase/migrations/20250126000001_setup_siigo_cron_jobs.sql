-- Setup SIIGO Cron Jobs for Automatic Synchronization
-- This migration creates cron jobs to automatically sync inventory and sales with SIIGO

-- Enable the pg_cron extension if not already enabled
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;

-- Grant necessary permissions to the postgres role for cron jobs
GRANT USAGE ON SCHEMA cron TO postgres;

-- Remove any existing SIIGO cron jobs to avoid duplicates
SELECT cron.unschedule(jobname) 
FROM cron.job 
WHERE jobname IN ('siigo-sync-inventory', 'siigo-sync-sales', 'siigo-cleanup-logs');

-- SIIGO Inventory Sync Job
-- Runs every 60 minutes to sync product inventory from SIIGO
SELECT cron.schedule(
    'siigo-sync-inventory',
    '0 * * * *', -- Every hour at minute 0
    $$
    SELECT
      net.http_post(
        url := 'https://vwcnljszwldodinycxvc.supabase.co/functions/v1/sync-inventory',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
        ),
        body := jsonb_build_object(
          'source', 'cron',
          'timestamp', now()
        )
      ) as request_id;
    $$
);

-- SIIGO Sales Sync Job  
-- Runs every 30 minutes to sync pending sales to SIIGO
SELECT cron.schedule(
    'siigo-sync-sales',
    '*/30 * * * *', -- Every 30 minutes
    $$
    SELECT
      net.http_post(
        url := 'https://vwcnljszwldodinycxvc.supabase.co/functions/v1/sync-sales',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
        ),
        body := jsonb_build_object(
          'source', 'cron',
          'timestamp', now()
        )
      ) as request_id;
    $$
);

-- Cleanup old logs job (runs daily at 2 AM)
SELECT cron.schedule(
    'siigo-cleanup-logs',
    '0 2 * * *', -- Daily at 2 AM
    $$
    -- Clean up old sync logs (keep last 30 days)
    DELETE FROM sync_logs 
    WHERE created_at < NOW() - INTERVAL '30 days';
    
    -- Clean up old failed orders (keep last 7 days for retry)
    UPDATE orders 
    SET sync_error = NULL, sync_error_at = NULL
    WHERE sync_error_at < NOW() - INTERVAL '7 days' 
    AND siigo_synced = false;
    $$
);

-- Create a table to track sync job executions and results
CREATE TABLE IF NOT EXISTS sync_logs (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    job_name text NOT NULL,
    status text NOT NULL CHECK (status IN ('success', 'error', 'running')),
    started_at timestamptz DEFAULT now(),
    completed_at timestamptz,
    duration_ms integer,
    records_processed integer DEFAULT 0,
    records_updated integer DEFAULT 0,
    error_message text,
    metadata jsonb DEFAULT '{}',
    created_at timestamptz DEFAULT now()
);

-- Create index for efficient querying
CREATE INDEX IF NOT EXISTS idx_sync_logs_job_name ON sync_logs(job_name);
CREATE INDEX IF NOT EXISTS idx_sync_logs_created_at ON sync_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_sync_logs_status ON sync_logs(status);

-- Add RLS policies for sync_logs table
ALTER TABLE sync_logs ENABLE ROW LEVEL SECURITY;

-- Allow service role to manage sync logs
CREATE POLICY "Service role can manage sync logs" ON sync_logs
    FOR ALL USING (auth.role() = 'service_role');

-- Allow authenticated users to read sync logs (for admin dashboard)
CREATE POLICY "Authenticated users can read sync logs" ON sync_logs
    FOR SELECT USING (auth.role() = 'authenticated');

-- Create a function to log sync job executions
CREATE OR REPLACE FUNCTION log_sync_job(
    p_job_name text,
    p_status text,
    p_records_processed integer DEFAULT 0,
    p_records_updated integer DEFAULT 0,
    p_error_message text DEFAULT NULL,
    p_duration_ms integer DEFAULT NULL,
    p_metadata jsonb DEFAULT '{}'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    log_id uuid;
BEGIN
    INSERT INTO sync_logs (
        job_name,
        status,
        completed_at,
        duration_ms,
        records_processed,
        records_updated,
        error_message,
        metadata
    )
    VALUES (
        p_job_name,
        p_status,
        CASE WHEN p_status IN ('success', 'error') THEN now() ELSE NULL END,
        p_duration_ms,
        p_records_processed,
        p_records_updated,
        p_error_message,
        p_metadata
    )
    RETURNING id INTO log_id;
    
    RETURN log_id;
END;
$$;

-- Create a view for easy monitoring of sync jobs
CREATE OR REPLACE VIEW sync_job_status AS
SELECT 
    job_name,
    status,
    started_at,
    completed_at,
    duration_ms,
    records_processed,
    records_updated,
    error_message,
    ROW_NUMBER() OVER (PARTITION BY job_name ORDER BY created_at DESC) as rn
FROM sync_logs
WHERE created_at >= now() - INTERVAL '24 hours';

-- Create a function to get the latest sync status
CREATE OR REPLACE FUNCTION get_latest_sync_status()
RETURNS TABLE (
    job_name text,
    last_run timestamptz,
    status text,
    records_processed integer,
    error_message text,
    next_scheduled timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT DISTINCT ON (sl.job_name)
        sl.job_name,
        sl.completed_at as last_run,
        sl.status,
        sl.records_processed,
        sl.error_message,
        -- Calculate next scheduled time based on cron pattern
        CASE 
            WHEN sl.job_name = 'siigo-sync-inventory' THEN 
                date_trunc('hour', now()) + INTERVAL '1 hour'
            WHEN sl.job_name = 'siigo-sync-sales' THEN 
                date_trunc('hour', now()) + 
                CASE 
                    WHEN EXTRACT(minute FROM now()) < 30 THEN INTERVAL '30 minutes'
                    ELSE INTERVAL '1 hour'
                END
            WHEN sl.job_name = 'siigo-cleanup-logs' THEN 
                date_trunc('day', now()) + INTERVAL '1 day' + INTERVAL '2 hours'
            ELSE NULL
        END as next_scheduled
    FROM sync_logs sl
    WHERE sl.created_at >= now() - INTERVAL '7 days'
    ORDER BY sl.job_name, sl.created_at DESC;
END;
$$;

-- Add helpful comments
COMMENT ON TABLE sync_logs IS 'Logs for SIIGO synchronization jobs executed via cron';
COMMENT ON FUNCTION log_sync_job IS 'Function to log sync job execution results';
COMMENT ON VIEW sync_job_status IS 'View showing recent sync job executions';
COMMENT ON FUNCTION get_latest_sync_status IS 'Function to get latest status of all sync jobs';

-- Create a function to manually trigger sync jobs (for admin use)
CREATE OR REPLACE FUNCTION trigger_sync_job(job_type text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    result jsonb;
    function_url text;
BEGIN
    -- Validate job type
    IF job_type NOT IN ('inventory', 'sales') THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Invalid job type. Use "inventory" or "sales".'
        );
    END IF;
    
    -- Set function URL based on job type
    function_url := 'https://vwcnljszwldodinycxvc.supabase.co/functions/v1/sync-' || job_type;
    
    -- Log the manual trigger
    PERFORM log_sync_job(
        'siigo-sync-' || job_type || '-manual',
        'running',
        0, 0, NULL, NULL,
        jsonb_build_object('triggered_by', 'manual', 'user', auth.uid())
    );
    
    -- Trigger the Edge Function
    SELECT content::jsonb INTO result
    FROM http_post(
        function_url,
        jsonb_build_object(
            'source', 'manual',
            'timestamp', now(),
            'triggered_by', auth.uid()
        ),
        'application/json',
        ARRAY[
            ('Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true))
        ]
    );
    
    RETURN COALESCE(result, jsonb_build_object('success', true, 'message', 'Job triggered'));
    
EXCEPTION WHEN OTHERS THEN
    -- Log the error
    PERFORM log_sync_job(
        'siigo-sync-' || job_type || '-manual',
        'error',
        0, 0, SQLERRM, NULL,
        jsonb_build_object('triggered_by', 'manual', 'user', auth.uid())
    );
    
    RETURN jsonb_build_object(
        'success', false,
        'error', SQLERRM
    );
END;
$$;

-- Grant execute permissions to authenticated users for manual triggers
GRANT EXECUTE ON FUNCTION trigger_sync_job TO authenticated;
GRANT EXECUTE ON FUNCTION get_latest_sync_status TO authenticated;

-- Insert initial log entries to indicate cron jobs are set up
INSERT INTO sync_logs (job_name, status, error_message, metadata)
VALUES 
    ('siigo-sync-inventory', 'success', NULL, jsonb_build_object('message', 'Cron job configured')),
    ('siigo-sync-sales', 'success', NULL, jsonb_build_object('message', 'Cron job configured')),
    ('siigo-cleanup-logs', 'success', NULL, jsonb_build_object('message', 'Cron job configured'));

-- Show configured cron jobs
SELECT 
    jobname as "Job Name",
    schedule as "Cron Schedule", 
    active as "Active",
    jobid as "Job ID"
FROM cron.job 
WHERE jobname LIKE 'siigo-%'
ORDER BY jobname;