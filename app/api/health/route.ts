import { isSupabaseConfigured, getSupabaseAdmin, supabase } from '@/lib/supabase';
import { isConfiguredEnv } from '@/lib/env';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Diagnostics endpoint verifying Supabase pgvector migrations, Realtime readiness,
 * X/Twitter connector mode, and configured ingestion providers without exposing secrets.
 */
export async function GET() {
  const admin = getSupabaseAdmin();

  let dbConnected = false;
  let pgvectorReady = false;
  const tables: Record<string, boolean> = {
    ceo_launches: false,
    startup_valuations: false,
    founder_vault: false,
    ingestion_runs: false,
  };

  const clientToUse = admin || supabase;
  if (isSupabaseConfigured && clientToUse) {
    try {
      const checks = await Promise.allSettled([
        clientToUse.from('ceo_launches').select('id').limit(1),
        clientToUse.from('startup_valuations').select('id').limit(1),
        clientToUse.from('founder_vault').select('id').limit(1),
        clientToUse.from('ingestion_runs').select('id').limit(1),
      ]);

      tables.ceo_launches = checks[0].status === 'fulfilled' && !checks[0].value.error;
      tables.startup_valuations = checks[1].status === 'fulfilled' && !checks[1].value.error;
      tables.founder_vault = checks[2].status === 'fulfilled' && !checks[2].value.error;
      tables.ingestion_runs = checks[3].status === 'fulfilled' && !checks[3].value.error;
      dbConnected = tables.ceo_launches && tables.startup_valuations;

      if (admin) {
        const zeroVec = new Array(768).fill(0);
        const { error: rpcErr } = await admin.rpc('match_intelligence_clusters', {
          query_embedding: zeroVec,
          match_threshold: 0.99,
          lookback_hours: 1,
        });
        pgvectorReady = !rpcErr;
      }
    } catch {
      dbConnected = false;
    }
  }

  const xMode = isConfiguredEnv(process.env.X_BEARER_TOKEN)
    ? 'x_api_v2'
    : isConfiguredEnv(process.env.NITTER_BRIDGE_URL)
      ? 'rsshub_or_nitter_bridge'
      : 'not_configured';

  let xBridgeReachable = false;
  if (xMode === 'rsshub_or_nitter_bridge' && process.env.NITTER_BRIDGE_URL) {
    try {
      const base = process.env.NITTER_BRIDGE_URL.trim().replace(/\/$/, '');
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 1800);
      const r = await fetch(base, { signal: controller.signal, cache: 'no-store' });
      clearTimeout(t);
      xBridgeReachable = r.ok;
    } catch {
      xBridgeReachable = false;
    }
  }

  return Response.json({
    ok: true,
    supabase: {
      urlConfigured: isConfiguredEnv(process.env.NEXT_PUBLIC_SUPABASE_URL),
      anonKeyConfigured: isConfiguredEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
      serviceRoleConfigured: isConfiguredEnv(process.env.SUPABASE_SERVICE_ROLE_KEY),
      connected: dbConnected,
      pgvectorReady,
      tables,
    },
    xTwitter: {
      configured: xMode !== 'not_configured',
      mode: xMode,
      bridgeReachable: xBridgeReachable,
    },
    connectorsConfigured: {
      guardian: isConfiguredEnv(process.env.GUARDIAN_API_KEY),
      newsdata: isConfiguredEnv(process.env.NEWSDATA_API_KEY),
      gnews: isConfiguredEnv(process.env.GNEWS_API_KEY),
      newsapi: isConfiguredEnv(process.env.NEWSAPI_KEY),
      tavily: isConfiguredEnv(process.env.TAVILY_API_KEY),
      exa: isConfiguredEnv(process.env.EXA_API_KEY),
      jina: isConfiguredEnv(process.env.JINA_API_KEY),
      gemini: isConfiguredEnv(process.env.GEMINI_API_KEY),
      groq: isConfiguredEnv(process.env.GROQ_API_KEY),
    },
  });
}
