import { RawIngestedItem, ClusteredRawItem } from './types';
import { VerifiedSourceLink } from '@/lib/types';
import { isConfiguredEnv } from '@/lib/env';

/**
 * Stage 3: Deduplication & Semantic Clustering
 * - Exact deduplication by canonical URL
 * - 768-dimension embedding via Gemini text-embedding-004 (or deterministic local hash embedding fallback)
 * - Cosine similarity clustering (>0.85 threshold within 24h window)
 */

const EMBEDDING_DIM = 768;
const SIMILARITY_THRESHOLD = 0.85;
const WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * Deterministic 768-dim L2-normalized semantic projection using token + bigram hashing.
 * Ensures vector clustering (>85% cosine similarity) works reliably even when offline or
 * before embedding API keys are configured.
 */
export function computeLocalEmbedding(text: string): number[] {
  const vec = new Float64Array(EMBEDDING_DIM);
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2);

  const features: string[] = [...tokens];
  for (let i = 0; i < tokens.length - 1; i++) {
    features.push(`${tokens[i]}_${tokens[i + 1]}`);
  }

  for (const feat of features) {
    let h1 = 2166136261;
    let h2 = 0x811c9dc5;
    for (let i = 0; i < feat.length; i++) {
      const code = feat.charCodeAt(i);
      h1 ^= code;
      h1 = Math.imul(h1, 16777619);
      h2 ^= code + i;
      h2 = Math.imul(h2, 16777619);
    }
    const idx = Math.abs(h1) % EMBEDDING_DIM;
    const sign = (h2 & 1) === 0 ? 1 : -1;
    vec[idx] += sign;
  }

  let norm = 0;
  for (let i = 0; i < EMBEDDING_DIM; i++) {
    norm += vec[i] * vec[i];
  }
  norm = Math.sqrt(norm) || 1;

  const normalized = new Array<number>(EMBEDDING_DIM);
  for (let i = 0; i < EMBEDDING_DIM; i++) {
    normalized[i] = Number((vec[i] / norm).toFixed(6));
  }
  return normalized;
}

/**
 * Generates a 768-dim embedding via Gemini text-embedding-004 when GEMINI_API_KEY
 * is configured, falling back cleanly to local projection.
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  const geminiKey = process.env.GEMINI_API_KEY;
  if (isConfiguredEnv(geminiKey)) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: 'models/text-embedding-004',
            content: { parts: [{ text: text.slice(0, 1500) }] },
          }),
          signal: controller.signal,
        }
      );
      clearTimeout(timer);
      if (res.ok) {
        const json = await res.json();
        const values = json?.embedding?.values;
        if (Array.isArray(values) && values.length === EMBEDDING_DIM) {
          return values;
        }
      }
    } catch {
      // fall through to local embedding
    }
  }
  return computeLocalEmbedding(text);
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

export async function deduplicateAndCluster(
  rawItems: RawIngestedItem[]
): Promise<{ clusters: ClusteredRawItem[]; dedupedCount: number }> {
  // 1. Canonical URL deduplication
  const byUrl = new Map<string, RawIngestedItem>();
  for (const item of rawItems) {
    if (!item.canonicalUrl) continue;
    const existing = byUrl.get(item.canonicalUrl);
    if (!existing || (item.scoreHint || 0) > (existing.scoreHint || 0)) {
      byUrl.set(item.canonicalUrl, item);
    }
  }

  const uniqueItems = Array.from(byUrl.values()).sort((a, b) => {
    const authScore = (item: RawIngestedItem) => {
      if (item.sourceType === 'rss_blog' || item.sourceType === 'ai_search') return 3;
      if (item.sourceType === 'hacker_news' || item.sourceType === 'x_social') return 2;
      return 1;
    };
    const diff = authScore(b) - authScore(a);
    if (diff !== 0) return diff;
    return (new Date(b.publishedAt).getTime() || 0) - (new Date(a.publishedAt).getTime() || 0);
  });
  const urlDeduped = rawItems.length - uniqueItems.length;

  // 2. Compute headline embeddings (prioritized batch)
  const candidates = uniqueItems.slice(0, 36);
  const embeddings = await Promise.all(
    candidates.map((item) => generateEmbedding(`${item.title} ${item.rawSnippet.slice(0, 160)}`))
  );

  // 3. Cosine similarity clustering (>0.85 within 24h window)
  const clusters: ClusteredRawItem[] = [];
  let semanticMerged = 0;

  for (let i = 0; i < candidates.length; i++) {
    const item = candidates[i];
    const emb = embeddings[i];
    const itemTime = new Date(item.publishedAt).getTime() || Date.now();

    let matchedCluster: ClusteredRawItem | null = null;
    for (const cluster of clusters) {
      const clusterTime = new Date(cluster.primary.publishedAt).getTime() || Date.now();
      if (Math.abs(itemTime - clusterTime) > WINDOW_MS) continue;

      const sim = cosineSimilarity(emb, cluster.embedding);
      if (sim >= SIMILARITY_THRESHOLD) {
        matchedCluster = cluster;
        break;
      }
    }

    const sourceLink: VerifiedSourceLink = {
      title: item.title,
      url: item.url,
      source: item.sourceName,
    };

    if (matchedCluster) {
      semanticMerged += 1;
      if (!matchedCluster.sources.some((s) => s.url === sourceLink.url)) {
        matchedCluster.sources.push(sourceLink);
      }
      matchedCluster.combinedText = `${matchedCluster.combinedText}\n\n[${item.sourceName}] ${item.title}: ${item.rawSnippet}`;
    } else {
      clusters.push({
        primary: item,
        sources: [sourceLink],
        combinedText: `[${item.sourceName}] ${item.title}\n${item.rawSnippet}`,
        embedding: emb,
      });
    }
  }

  return {
    clusters,
    dedupedCount: urlDeduped + semanticMerged,
  };
}
