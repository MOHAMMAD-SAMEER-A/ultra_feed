import { isConfiguredEnv } from '@/lib/env';

/**
 * Stage 2: Clean Content Extraction
 * - Canonical URL normalizer
 * - Zero-dependency RSS / Atom XML parser (handles RSS 2.0, Atom, YouTube feeds)
 * - Jina Reader (https://r.jina.ai/<url>) Markdown converter
 */

export function canonicalizeUrl(rawUrl: string): string {
  try {
    const u = new URL(rawUrl.trim());
    u.hash = '';
    const dropParams = [
      'utm_source',
      'utm_medium',
      'utm_campaign',
      'utm_term',
      'utm_content',
      'ref',
      'fbclid',
      'gclid',
      'mc_cid',
      'mc_eid',
    ];
    for (const p of dropParams) u.searchParams.delete(p);
    u.hostname = u.hostname.replace(/^www\./, '').toLowerCase();
    const cleaned = u.toString();
    return cleaned.endsWith('/') ? cleaned.slice(0, -1) : cleaned;
  } catch {
    return rawUrl.trim();
  }
}

export interface ParsedFeedEntry {
  title: string;
  link: string;
  publishedAt: string;
  summary: string;
  author?: string;
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block: string, tag: string): string {
  const regex = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = block.match(regex);
  return match ? decodeXmlEntities(match[1]) : '';
}

function extractAtomLink(block: string): string {
  const hrefMatch = block.match(/<link[^>]*href=["']([^"']+)["'][^>]*>/i);
  if (hrefMatch?.[1]) return hrefMatch[1].trim();
  return extractTag(block, 'link');
}

export function parseRssOrAtom(xml: string, maxItems = 10): ParsedFeedEntry[] {
  const entries: ParsedFeedEntry[] = [];
  if (!xml) return entries;

  const isAtom = /<entry[\s>]/i.test(xml);
  const blocks = isAtom
    ? xml.match(/<entry[\s\S]*?<\/entry>/gi) || []
    : xml.match(/<item[\s\S]*?<\/item>/gi) || [];

  for (const block of blocks.slice(0, maxItems)) {
    const title = extractTag(block, 'title');
    const link = isAtom ? extractAtomLink(block) : extractTag(block, 'link') || extractAtomLink(block);
    const pubRaw =
      extractTag(block, 'pubDate') ||
      extractTag(block, 'published') ||
      extractTag(block, 'updated') ||
      extractTag(block, 'dc:date');
    const summary =
      extractTag(block, 'description') ||
      extractTag(block, 'summary') ||
      extractTag(block, 'media:description') ||
      extractTag(block, 'content');
    const author = extractTag(block, 'author') || extractTag(block, 'dc:creator');

    if (!title || !link) continue;

    const parsedDate = pubRaw ? new Date(pubRaw) : new Date();
    const publishedAt = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    entries.push({
      title,
      link,
      publishedAt,
      summary: summary.slice(0, 1200),
      author: author || undefined,
    });
  }

  return entries;
}

/**
 * Fetches clean, LLM-ready Markdown for a target URL via Jina Reader.
 * Gracefully falls back to null on timeout or network restriction.
 */
export async function fetchCleanMarkdownViaJina(
  url: string,
  timeoutMs = 4500
): Promise<string | null> {
  if (!url || !url.startsWith('http')) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const headers: Record<string, string> = {
      Accept: 'text/markdown',
      'X-Return-Format': 'markdown',
    };
    if (isConfiguredEnv(process.env.JINA_API_KEY)) {
      headers.Authorization = `Bearer ${process.env.JINA_API_KEY.trim()}`;
    }

    const res = await fetch(`https://r.jina.ai/${url}`, {
      headers,
      signal: controller.signal,
      cache: 'no-store',
    });

    if (!res.ok) return null;
    const text = await res.text();
    return text.slice(0, 4000).trim() || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
