import { collectMultiSourceSignals } from './connectors';
import { deduplicateAndCluster } from './dedupe';
import { fetchCleanMarkdownViaJina } from './extractor';
import { extractStructuredIntelligence } from './llm';
import { CeoLaunch, StartupValuation, IngestionRunStats, VerifiedSourceLink } from '@/lib/types';
import { getSupabaseAdmin } from '@/lib/supabase';
import {
  pushLaunchToWire,
  pushValuationToWire,
  setLastIngestionStats,
  getLastIngestionStats,
} from '@/lib/wireStore';

let activePipelinePromise: Promise<{ stats: IngestionRunStats; published: CeoLaunch[] }> | null = null;

/**
 * 5-Stage Automated Intelligence ETL Pipeline:
 * 1. Multi-Source & Social Media Collection
 * 2. Clean Extraction (RSS/Atom + Jina Reader Markdown)
 * 3. Deduplication & Semantic Clustering (Canonical URL + >85% Cosine Similarity)
 * 4. LLM Filtering & Strict JSON Extraction (Gemini 2.5 Flash / Groq / Claude)
 * 5. Persistence (Supabase + Local Cache) & Real-Time Broadcast (SSE + Realtime)
 */
export async function runIngestionPipeline(maxItemsToPublish = 8): Promise<{
  stats: IngestionRunStats;
  published: CeoLaunch[];
}> {
  if (activePipelinePromise) {
    return activePipelinePromise;
  }

  activePipelinePromise = executePipeline(maxItemsToPublish).finally(() => {
    activePipelinePromise = null;
  });

  return activePipelinePromise;
}

async function executePipeline(maxItemsToPublish: number): Promise<{
  stats: IngestionRunStats;
  published: CeoLaunch[];
}> {
  const runId = `run-${Date.now()}`;
  const startedAt = new Date().toISOString();

  // Stage 1: Multi-source fetch
  const { items: rawItems, activeSources } = await collectMultiSourceSignals();

  // Stage 2 & 3: URL Dedupe + Vector Similarity Clustering (>0.85 within 24h)
  const { clusters, dedupedCount } = await deduplicateAndCluster(rawItems);

  const supabaseAdmin = getSupabaseAdmin();
  const published: CeoLaunch[] = [];

  const rankedClusters = [...clusters]
    .sort((a, b) => {
      const boost = (t: string) =>
        t === 'rss_blog' || t === 'ai_search' ? 3 : t === 'hacker_news' || t === 'x_social' ? 2 : 0;
      const scoreA = (a.primary.scoreHint || 6) + a.sources.length * 1.5 + boost(a.primary.sourceType);
      const scoreB = (b.primary.scoreHint || 6) + b.sources.length * 1.5 + boost(b.primary.sourceType);
      return scoreB - scoreA;
    })
    .slice(0, Math.min(clusters.length, Math.max(maxItemsToPublish + 3, 8)));

  // Stage 4: Jina Reader clean Markdown (when snippet is short) + LLM Extraction
  const extractedResults = await Promise.allSettled(
    rankedClusters.map(async (cluster) => {
      const needsFullMarkdown = cluster.primary.rawSnippet.trim().length < 180;
      const markdown = needsFullMarkdown
        ? await fetchCleanMarkdownViaJina(cluster.primary.url, 1800)
        : null;
      const structured = await extractStructuredIntelligence(cluster, markdown);
      return { cluster, structured };
    })
  );

  // Stage 5: Persistence & Live Wire Broadcast
  for (const res of extractedResults) {
    if (res.status !== 'fulfilled') continue;
    const { cluster, structured } = res.value;
    if (!structured.keep || structured.importance_score < 5) continue;

    let mergedIntoExisting = false;

    if (supabaseAdmin) {
      try {
        const { data: matches } = await supabaseAdmin.rpc('match_intelligence_clusters', {
          query_embedding: cluster.embedding,
          match_threshold: 0.85,
          lookback_hours: 24,
        });

        if (Array.isArray(matches) && matches.length > 0) {
          const match = matches[0];
          const prevSources = Array.isArray(match.source_urls)
            ? (match.source_urls as VerifiedSourceLink[])
            : [];
          const mergedSources = [...prevSources];
          for (const s of cluster.sources) {
            if (!mergedSources.some((ps) => ps.url === s.url)) {
              mergedSources.push(s);
            }
          }

          await supabaseAdmin
            .from('ceo_launches')
            .update({
              source_urls: mergedSources,
              cluster_size: mergedSources.length,
            })
            .eq('id', match.id);

          mergedIntoExisting = true;
        }
      } catch {
        // Continue to insert
      }
    }

    if (mergedIntoExisting) continue;

    const launchRecord: CeoLaunch = {
      id: `live-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      executive_name: structured.executive_name,
      company_name: structured.company_name,
      headline: structured.headline,
      breakthrough_summary: structured.breakthrough_summary,
      key_specs: structured.key_specs,
      market_impact: structured.market_impact,
      source_url: cluster.primary.url,
      canonical_url: cluster.primary.canonicalUrl,
      is_breaking: structured.is_breaking,
      published_at: cluster.primary.publishedAt || new Date().toISOString(),
      created_at: new Date().toISOString(),
      verified_source: `${cluster.primary.sourceName} • Verified ETL Wire`,
      read_time_seconds: 40,
      category: structured.category,
      region: structured.region,
      importance_score: structured.importance_score,
      tldr_bullets: structured.tldr_bullets,
      source_urls: cluster.sources,
      cluster_size: cluster.sources.length,
      valuation_metrics: structured.valuation_metrics,
    };

    if (supabaseAdmin) {
      try {
        const dbPayload = {
          executive_name: launchRecord.executive_name,
          company_name: launchRecord.company_name,
          headline: launchRecord.headline,
          breakthrough_summary: launchRecord.breakthrough_summary,
          key_specs: launchRecord.key_specs,
          market_impact: launchRecord.market_impact,
          source_url: launchRecord.source_url,
          canonical_url: launchRecord.canonical_url,
          is_breaking: launchRecord.is_breaking,
          published_at: launchRecord.published_at,
          verified_source: launchRecord.verified_source,
          read_time_seconds: launchRecord.read_time_seconds,
          category: launchRecord.category,
          region: launchRecord.region,
          importance_score: launchRecord.importance_score,
          tldr_bullets: launchRecord.tldr_bullets,
          source_urls: launchRecord.source_urls,
          cluster_size: launchRecord.cluster_size,
          valuation_metrics: launchRecord.valuation_metrics ?? null,
          embedding: cluster.embedding.length === 768 ? JSON.stringify(cluster.embedding) : null,
        };

        const { data: existingLaunch } = launchRecord.canonical_url
          ? await supabaseAdmin
              .from('ceo_launches')
              .select('id')
              .eq('canonical_url', launchRecord.canonical_url)
              .maybeSingle()
          : { data: null };

        if (existingLaunch?.id) {
          await supabaseAdmin
            .from('ceo_launches')
            .update({
              source_urls: launchRecord.source_urls,
              cluster_size: launchRecord.cluster_size,
              tldr_bullets: launchRecord.tldr_bullets,
            })
            .eq('id', existingLaunch.id);
          launchRecord.id = existingLaunch.id;
        } else {
          const { data: inserted, error: insertErr } = await supabaseAdmin
            .from('ceo_launches')
            .insert(dbPayload)
            .select('id')
            .single();

          if (insertErr) {
            console.warn('Supabase ceo_launches insert warning:', insertErr.message);
          } else if (inserted?.id) {
            launchRecord.id = inserted.id;
          }
        }
      } catch (e) {
        console.warn('Supabase persistence skipped:', e);
      }
    }

    const pushed = pushLaunchToWire(launchRecord);
    if (pushed) {
      published.push(launchRecord);
    }

    // If valuation/funding data was extracted, stream a live StartupValuation entry too
    if (structured.valuation_metrics?.startup_name) {
      const vm = structured.valuation_metrics;
      const valRecord: StartupValuation = {
        id: `val-live-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        startup_name: vm.startup_name!,
        sector: vm.sector || 'AI & Frontier Tech',
        region: structured.region,
        city_hub: vm.city_hub || (structured.region === 'India' ? 'Bengaluru' : 'San Francisco'),
        stage: vm.stage || 'Venture Round',
        valuation_usd: vm.valuation_usd || (vm.amount_raised_usd ? vm.amount_raised_usd * 5 : 0),
        amount_raised_usd: vm.amount_raised_usd || 0,
        implied_multiple: vm.implied_multiple || 'Live Wire Deal',
        lead_investors:
          vm.lead_investors && vm.lead_investors.length > 0
            ? vm.lead_investors
            : [cluster.primary.sourceName],
        founder_profile: {
          founder_name: structured.executive_name,
          age_bracket: 'Active',
          background: structured.tldr_bullets.what_happened,
        },
        source_url: cluster.primary.url,
        updated_at: new Date().toISOString(),
      };

      if (supabaseAdmin) {
        try {
          const { data: existingVal } = await supabaseAdmin
            .from('startup_valuations')
            .select('id')
            .ilike('startup_name', valRecord.startup_name)
            .maybeSingle();

          if (existingVal?.id) {
            await supabaseAdmin
              .from('startup_valuations')
              .update({
                sector: valRecord.sector,
                region: valRecord.region,
                city_hub: valRecord.city_hub,
                stage: valRecord.stage,
                valuation_usd: valRecord.valuation_usd,
                amount_raised_usd: valRecord.amount_raised_usd,
                implied_multiple: valRecord.implied_multiple,
                lead_investors: valRecord.lead_investors,
                founder_profile: valRecord.founder_profile,
                source_url: valRecord.source_url,
                updated_at: valRecord.updated_at,
              })
              .eq('id', existingVal.id);
          } else {
            await supabaseAdmin.from('startup_valuations').insert({
              startup_name: valRecord.startup_name,
              sector: valRecord.sector,
              region: valRecord.region,
              city_hub: valRecord.city_hub,
              stage: valRecord.stage,
              valuation_usd: valRecord.valuation_usd,
              amount_raised_usd: valRecord.amount_raised_usd,
              implied_multiple: valRecord.implied_multiple,
              lead_investors: valRecord.lead_investors,
              founder_profile: valRecord.founder_profile,
              source_url: valRecord.source_url,
            });
          }
        } catch {
          // Continue live push
        }
      }

      pushValuationToWire(valRecord);
    }
  }

  const stats: IngestionRunStats = {
    run_id: runId,
    started_at: startedAt,
    completed_at: new Date().toISOString(),
    fetched_count: rawItems.length,
    deduped_count: dedupedCount,
    clustered_count: clusters.length,
    published_count: published.length,
    sources_active: activeSources,
  };

  setLastIngestionStats(stats);

  if (supabaseAdmin) {
    try {
      await supabaseAdmin.from('ingestion_runs').insert({
        started_at: stats.started_at,
        completed_at: stats.completed_at,
        fetched_count: stats.fetched_count,
        deduped_count: stats.deduped_count,
        clustered_count: stats.clustered_count,
        published_count: stats.published_count,
        sources_active: stats.sources_active,
        status: 'completed',
      });
    } catch {
      // Optional telemetry table
    }
  }

  return { stats: getLastIngestionStats() || stats, published };
}
