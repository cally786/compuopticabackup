import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SessionMetrics {
  totalSessions: number;
  uniqueUsers: number;
  averageSessionDuration: number;
  bounceRate: number;
  topPages: Array<{
    path: string;
    visits: number;
    averageDuration: number;
  }>;
  deviceBreakdown: {
    desktop: number;
    mobile: number;
    tablet: number;
  };
  browserBreakdown: Array<{
    browser: string;
    count: number;
    percentage: number;
  }>;
  timeRange: string;
  generatedAt: string;
}

interface DeviceInfo {
  type?: string;
  browser?: string;
  os?: string;
  screen_resolution?: string;
}

Deno.serve(async (req: Request) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Parse request parameters
    const url = new URL(req.url);
    const timeRange = url.searchParams.get('timeRange') || '7d';
    const limit = parseInt(url.searchParams.get('limit') || '1000');
    
    // Calculate date range
    const getDateRange = (range: string) => {
      const endDate = new Date();
      const startDate = new Date();
      
      switch (range) {
        case '24h':
          startDate.setHours(endDate.getHours() - 24);
          break;
        case '7d':
          startDate.setDate(endDate.getDate() - 7);
          break;
        case '30d':
          startDate.setDate(endDate.getDate() - 30);
          break;
        default:
          startDate.setDate(endDate.getDate() - 7);
      }
      
      return {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString()
      };
    };

    const { startDate, endDate } = getDateRange(timeRange);

    // 1. Get session data with minimal fields
    const { data: sessionData, error: sessionError } = await supabase
      .from('user_sessions')
      .select(`
        id,
        session_id,
        user_id,
        device_info,
        created_at,
        last_activity,
        page_views,
        session_duration
      `)
      .gte('created_at', startDate)
      .lte('created_at', endDate)
      .limit(limit)
      .order('created_at', { ascending: false });

    if (sessionError) throw sessionError;

    // 2. Get page visit data for top pages analysis
    const { data: pageVisits, error: pageError } = await supabase
      .from('product_visits')
      .select(`
        page_path,
        visit_duration,
        created_at
      `)
      .gte('created_at', startDate)
      .lte('created_at', endDate)
      .limit(limit);

    if (pageError) throw pageError;

    // Process session metrics on server-side
    let totalSessions = sessionData?.length || 0;
    let uniqueUsers = new Set();
    let totalSessionDuration = 0;
    let bounceCount = 0;
    
    const deviceBreakdown = {
      desktop: 0,
      mobile: 0,
      tablet: 0
    };
    
    const browserMap = new Map<string, number>();

    // Process each session
    sessionData?.forEach(session => {
      // Count unique users
      if (session.user_id) {
        uniqueUsers.add(session.user_id);
      } else {
        uniqueUsers.add(session.session_id);
      }

      // Calculate session duration
      if (session.session_duration) {
        totalSessionDuration += session.session_duration;
      } else if (session.last_activity && session.created_at) {
        const duration = new Date(session.last_activity).getTime() - new Date(session.created_at).getTime();
        totalSessionDuration += duration / 1000; // Convert to seconds
      }

      // Count bounces (single page view or duration < 30 seconds)
      const sessionDurationSec = session.session_duration || 0;
      if (session.page_views <= 1 || sessionDurationSec < 30) {
        bounceCount++;
      }

      // Process device info
      if (session.device_info) {
        try {
          const deviceInfo: DeviceInfo = typeof session.device_info === 'string' 
            ? JSON.parse(session.device_info) 
            : session.device_info;

          // Device type breakdown
          const deviceType = deviceInfo.type?.toLowerCase() || 'desktop';
          if (deviceType.includes('mobile')) {
            deviceBreakdown.mobile++;
          } else if (deviceType.includes('tablet')) {
            deviceBreakdown.tablet++;
          } else {
            deviceBreakdown.desktop++;
          }

          // Browser breakdown
          if (deviceInfo.browser) {
            const browser = deviceInfo.browser;
            browserMap.set(browser, (browserMap.get(browser) || 0) + 1);
          }
        } catch (e) {
          // Invalid device info JSON, default to desktop
          deviceBreakdown.desktop++;
        }
      } else {
        deviceBreakdown.desktop++;
      }
    });

    // Calculate metrics
    const averageSessionDuration = totalSessions > 0 ? totalSessionDuration / totalSessions : 0;
    const bounceRate = totalSessions > 0 ? (bounceCount / totalSessions) * 100 : 0;

    // Process top pages from page visits
    const pageMap = new Map<string, { visits: number; totalDuration: number }>();
    
    pageVisits?.forEach(visit => {
      const path = visit.page_path || '/';
      const duration = visit.visit_duration || 0;
      
      if (!pageMap.has(path)) {
        pageMap.set(path, { visits: 0, totalDuration: 0 });
      }
      
      const page = pageMap.get(path)!;
      page.visits++;
      page.totalDuration += duration;
    });

    const topPages = Array.from(pageMap.entries())
      .map(([path, data]) => ({
        path,
        visits: data.visits,
        averageDuration: data.visits > 0 ? data.totalDuration / data.visits : 0
      }))
      .sort((a, b) => b.visits - a.visits)
      .slice(0, 10);

    // Process browser breakdown
    const totalBrowserSessions = Array.from(browserMap.values()).reduce((sum, count) => sum + count, 0);
    const browserBreakdown = Array.from(browserMap.entries())
      .map(([browser, count]) => ({
        browser,
        count,
        percentage: totalBrowserSessions > 0 ? (count / totalBrowserSessions) * 100 : 0
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Construct response with processed metrics
    const metricsResponse: SessionMetrics = {
      totalSessions,
      uniqueUsers: uniqueUsers.size,
      averageSessionDuration: Math.round(averageSessionDuration),
      bounceRate: Math.round(bounceRate * 100) / 100,
      topPages,
      deviceBreakdown,
      browserBreakdown,
      timeRange,
      generatedAt: new Date().toISOString()
    };

    return new Response(
      JSON.stringify(metricsResponse),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );

  } catch (error) {
    console.error('Session Analytics Error:', error);
    
    return new Response(
      JSON.stringify({ 
        error: 'Failed to generate session analytics',
        details: error.message 
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  }
});