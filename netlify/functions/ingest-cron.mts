/**
 * Netlify Scheduled Function: Automated 15-Minute Intelligence Ingestion
 * Triggers the Next.js /api/ingest/cron endpoint on the live deployment URL.
 */
export default async function handler() {
  const siteUrl = process.env.URL || process.env.DEPLOY_PRIME_URL || process.env.NEXT_PUBLIC_APP_URL;
  if (!siteUrl) {
    console.warn('Netlify scheduled ingest skipped: no deployment URL available');
    return new Response('Missing site URL', { status: 200 });
  }

  const target = `${siteUrl.replace(/\/$/, '')}/api/ingest/cron`;
  const headers: Record<string, string> = {};
  if (process.env.CRON_SECRET) {
    headers.Authorization = `Bearer ${process.env.CRON_SECRET}`;
  }

  try {
    const res = await fetch(target, { method: 'GET', headers });
    const text = await res.text();
    console.log(`Netlify scheduled ingest (${res.status}):`, text.slice(0, 300));
    return new Response(text, { status: res.status });
  } catch (err) {
    console.error('Netlify scheduled ingest failed:', err);
    return new Response('Ingest error', { status: 500 });
  }
}

export const config = {
  schedule: '*/15 * * * *',
};
