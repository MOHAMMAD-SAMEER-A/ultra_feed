import { NextRequest } from 'next/server';
import { CeoLaunch } from '@/lib/types';
import {
  hydrateWireFromDatabase,
  pushLaunchToWire,
  subscribeWire,
  getLastIngestionStats,
  ensureWarmWireAndPolling,
} from '@/lib/wireStore';
import { runIngestionPipeline } from '@/lib/ingestion/pipeline';
import { canonicalizeUrl } from '@/lib/ingestion/extractor';
import { getSupabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const encoder = new TextEncoder();
  const { launches, valuations } = await hydrateWireFromDatabase();

  // Start automatic 15m polling & warm up live wire if stale
  ensureWarmWireAndPolling(() => runIngestionPipeline(8));

  let unsubscribe: (() => void) | null = null;
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream({
    start(controller) {
      const sendFrame = (payload: unknown) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        } catch {
          // Stream closed
        }
      };

      sendFrame({
        type: 'INITIAL_STATE',
        timestamp: new Date().toISOString(),
        launches,
        valuations,
        lastIngestion: getLastIngestionStats(),
      });

      unsubscribe = subscribeWire((event) => {
        sendFrame({
          ...event,
          timestamp: new Date().toISOString(),
        });
      });

      heartbeatTimer = setInterval(() => {
        sendFrame({
          type: 'HEARTBEAT',
          timestamp: new Date().toISOString(),
        });
      }, 15000);

      request.signal.addEventListener('abort', () => {
        if (heartbeatTimer) clearInterval(heartbeatTimer);
        if (unsubscribe) unsubscribe();
        try {
          controller.close();
        } catch {
          // Already closed
        }
      });
    },
    cancel() {
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      if (unsubscribe) unsubscribe();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const sourceUrl = String(body.source_url || 'https://titanpulse.terminal/breaking');
    const newLaunch: CeoLaunch = {
      id: body.id || `wire-${Date.now()}`,
      executive_name: body.executive_name || 'Executive Drop',
      company_name: body.company_name || 'Tech Titan Corp',
      headline: body.headline || 'Breaking Executive Announcement',
      breakthrough_summary:
        body.breakthrough_summary || 'Accelerated frontier infrastructure announced.',
      key_specs: Array.isArray(body.key_specs)
        ? body.key_specs
        : [
            { label: 'Status', value: 'Breaking' },
            { label: 'Impact', value: 'High' },
          ],
      market_impact:
        body.market_impact || 'Broad market implications across ecosystem competitors.',
      source_url: sourceUrl,
      canonical_url: canonicalizeUrl(sourceUrl),
      is_breaking: true,
      published_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      verified_source: body.verified_source || 'TitanPulse Terminal Wire',
      read_time_seconds: 40,
      category: body.category || 'CEO Drop',
      region: body.region || 'Global',
      importance_score: body.importance_score || 9,
      tldr_bullets: body.tldr_bullets,
      source_urls: body.source_urls || [
        { title: body.headline || 'Wire Dispatch', url: sourceUrl, source: 'Live Wire' },
      ],
      cluster_size: body.cluster_size || 1,
    };

    const admin = getSupabaseAdmin();
    if (admin) {
      try {
        await admin.from('ceo_launches').insert({
          executive_name: newLaunch.executive_name,
          company_name: newLaunch.company_name,
          headline: newLaunch.headline,
          breakthrough_summary: newLaunch.breakthrough_summary,
          key_specs: newLaunch.key_specs,
          market_impact: newLaunch.market_impact,
          source_url: newLaunch.source_url,
          is_breaking: newLaunch.is_breaking,
          published_at: newLaunch.published_at,
        });
      } catch {
        // Continue broadcasting over SSE
      }
    }

    pushLaunchToWire(newLaunch);

    return Response.json({ success: true, launch: newLaunch });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Invalid payload';
    return Response.json({ error: message }, { status: 400 });
  }
}
