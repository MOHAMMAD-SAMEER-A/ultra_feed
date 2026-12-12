import { NextRequest } from 'next/server';
import { runIngestionPipeline } from '@/lib/ingestion/pipeline';
import { getLastIngestionStats } from '@/lib/wireStore';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60;

function isAuthorizedCron(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true;
  const authHeader = request.headers.get('authorization');
  return authHeader === `Bearer ${secret}`;
}

/**
 * Automated Cron Worker endpoint (triggered every 15m by Vercel Cron or external scheduler).
 */
export async function GET(request: NextRequest) {
  if (!isAuthorizedCron(request)) {
    return Response.json({ error: 'Unauthorized cron invocation' }, { status: 401 });
  }

  try {
    const result = await runIngestionPipeline(8);
    return Response.json({
      success: true,
      ...result,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Ingestion failure';
    return Response.json({ success: false, error: message, lastStats: getLastIngestionStats() }, { status: 500 });
  }
}

/**
 * Interactive UI / Webhook Trigger for immediate multi-source wire sync.
 */
export async function POST() {
  try {
    const result = await runIngestionPipeline(6);
    return Response.json({
      success: true,
      ...result,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Manual ingestion failure';
    return Response.json({ success: false, error: message }, { status: 500 });
  }
}
