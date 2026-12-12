import { NextRequest } from 'next/server';
import { extractStructuredIntelligence } from '@/lib/ingestion/llm';
import { ClusteredRawItem } from '@/lib/ingestion/types';

export const runtime = 'nodejs';

interface TeardownRequest {
  executive_name: string;
  company_name: string;
  raw_transcript_or_text: string;
  source_url?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: TeardownRequest = await request.json();
    const {
      executive_name = 'Executive Wire',
      company_name = 'Technology Lab',
      raw_transcript_or_text = '',
      source_url = 'https://titanpulse.terminal',
    } = body;

    if (!raw_transcript_or_text.trim()) {
      return Response.json({ error: 'raw_transcript_or_text is required' }, { status: 400 });
    }

    const syntheticCluster: ClusteredRawItem = {
      primary: {
        title: `${executive_name} (${company_name}): ${raw_transcript_or_text.slice(0, 90)}`,
        url: source_url,
        canonicalUrl: source_url,
        sourceName: 'Executive Teardown API',
        sourceType: 'news_api',
        publishedAt: new Date().toISOString(),
        rawSnippet: raw_transcript_or_text,
        scoreHint: 9,
      },
      sources: [{ title: company_name, url: source_url, source: 'Direct Input' }],
      combinedText: raw_transcript_or_text,
      embedding: [],
    };

    const structured = await extractStructuredIntelligence(syntheticCluster, raw_transcript_or_text);

    return Response.json({
      success: true,
      engine: structured.engine || 'TitanPulse Local Intelligence Engine',
      teardown: {
        headline: structured.headline,
        the_breakthrough: structured.breakthrough_summary,
        market_shockwave: structured.market_impact,
        tldr_bullets: structured.tldr_bullets,
        key_specs: structured.key_specs,
        importance_score: structured.importance_score,
        region: structured.region,
        category: structured.category,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Teardown failure';
    return Response.json({ error: message }, { status: 500 });
  }
}
