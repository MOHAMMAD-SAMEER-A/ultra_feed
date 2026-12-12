import { RawIngestedItem } from './types';
import { canonicalizeUrl, parseRssOrAtom } from './extractor';
import { isConfiguredEnv } from '@/lib/env';

/**
 * Stage 1: Multi-Source & Social Media Connectors
 * Queries targeted CEOs (Elon Musk, Sam Altman, Jensen Huang, Demis Hassabis,
 * Dario Amodei, Satya Nadella, Sundar Pichai, Mark Zuckerberg) & startup actions
 * (launch, acquisition, funding, valuation, model release, policy).
 */

const SIGNAL_KEYWORDS = [
  'openai',
  'anthropic',
  'claude',
  'gemini',
  'deepmind',
  'nvidia',
  'meta ai',
  'llama',
  'jensen',
  'elon',
  'musk',
  'tesla',
  'spacex',
  'altman',
  'nadella',
  'hassabis',
  'amodei',
  'pichai',
  'zuckerberg',
  'llm',
  'ai ',
  'agent',
  'startup',
  'funding',
  'acquisition',
  'acquire',
  'series a',
  'series b',
  'series c',
  'valuation',
  'unicorn',
  'india',
  'bengaluru',
  'sarvam',
  'krutrim',
  'cursor',
  'perplexity',
  'gpu',
  'model release',
  'policy',
];

const SPAM_NOISE_PATTERNS =
  /\b(market to reach|market worth|market to hit|market size|cagr|forecast \d{4}|marketsandmarkets|maximize market research|grand view research|mordor intelligence|researchandmarkets|pr newswire|globenewswire|market beat|supermarkets, banks)\b/i;

function isRelevantSignal(text: string): boolean {
  if (SPAM_NOISE_PATTERNS.test(text)) return false;
  const lower = text.toLowerCase();
  return SIGNAL_KEYWORDS.some((kw) => lower.includes(kw));
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 5500
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal, cache: 'no-store' });
  } finally {
    clearTimeout(timer);
  }
}

/** 1. Hacker News Firebase API */
async function fetchHackerNews(): Promise<RawIngestedItem[]> {
  try {
    const res = await fetchWithTimeout('https://hacker-news.firebaseio.com/v0/topstories.json');
    if (!res.ok) return [];
    const ids = (await res.json()) as number[];
    const topIds = ids.slice(0, 30);

    const stories = await Promise.allSettled(
      topIds.map(async (id) => {
        const r = await fetchWithTimeout(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, {}, 3500);
        if (!r.ok) return null;
        return r.json();
      })
    );

    const items: RawIngestedItem[] = [];
    for (const s of stories) {
      if (s.status !== 'fulfilled' || !s.value) continue;
      const story = s.value;
      if (!story.title || !story.url) continue;
      if (!isRelevantSignal(story.title)) continue;

      items.push({
        title: story.title,
        url: story.url,
        canonicalUrl: canonicalizeUrl(story.url),
        sourceName: 'Hacker News',
        sourceType: 'hacker_news',
        publishedAt: new Date((story.time || Date.now() / 1000) * 1000).toISOString(),
        rawSnippet: story.text
          ? String(story.text).replace(/<[^>]+>/g, ' ').slice(0, 600)
          : `Hacker News score: ${story.score || 0}, comments: ${story.descendants || 0}`,
        author: story.by,
        scoreHint: Math.min(10, Math.max(5, Math.round((story.score || 50) / 60) + 5)),
      });
    }
    return items.slice(0, 8);
  } catch {
    return [];
  }
}

/** 2. Reddit Developer & Startup Communities */
async function fetchRedditCommunities(): Promise<RawIngestedItem[]> {
  const subreddits = ['MachineLearning', 'startups', 'LocalLLaMA'];
  const results = await Promise.allSettled(
    subreddits.map(async (sub) => {
      const res = await fetchWithTimeout(`https://www.reddit.com/r/${sub}/hot.json?limit=12`, {
        headers: { 'User-Agent': 'TitanPulse-Intelligence-Terminal/3.0' },
      });
      if (!res.ok) return [];
      const json = await res.json();
      const children = json?.data?.children || [];
      const mapped: RawIngestedItem[] = [];

      for (const child of children) {
        const p = child?.data;
        if (!p || p.stickied || !p.title) continue;
        const link = p.url_overridden_by_dest || `https://www.reddit.com${p.permalink}`;
        if (!isRelevantSignal(`${p.title} ${p.selftext || ''}`)) continue;

        mapped.push({
          title: p.title,
          url: link,
          canonicalUrl: canonicalizeUrl(link),
          sourceName: `Reddit r/${sub}`,
          sourceType: 'reddit',
          publishedAt: new Date((p.created_utc || Date.now() / 1000) * 1000).toISOString(),
          rawSnippet: (p.selftext || `Reddit r/${sub} upvotes: ${p.ups || 0}`).slice(0, 700),
          author: p.author,
          scoreHint: p.ups > 300 ? 8 : 6,
        });
      }
      return mapped.slice(0, 4);
    })
  );

  return results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
}

/** 3. Official AI Lab Blogs + Indian & Global Tech RSS Feeds */
async function fetchOfficialFeeds(): Promise<RawIngestedItem[]> {
  const feeds = [
    // Official AI Labs
    { name: 'OpenAI News', url: 'https://openai.com/news/rss.xml', filter: false },
    { name: 'Google DeepMind', url: 'https://deepmind.google/blog/rss.xml', filter: false },
    { name: 'Anthropic News', url: 'https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_anthropic_news.xml', filter: false },
    { name: 'Meta AI / Engineering', url: 'https://engineering.fb.com/category/ai-research/feed/', filter: false },
    { name: 'NVIDIA Newsroom', url: 'https://nvidianews.nvidia.com/releases.xml', filter: false },
    // Indian & Global Tech Outlets
    { name: 'Inc42 India', url: 'https://inc42.com/feed/', filter: true },
    { name: 'YourStory', url: 'https://yourstory.com/feed', filter: true },
    { name: 'TechCrunch AI', url: 'https://techcrunch.com/category/artificial-intelligence/feed/', filter: false },
    { name: 'The Verge AI', url: 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml', filter: false },
    { name: 'Reuters Tech', url: 'https://www.reutersagency.com/feed/?best-topics=tech&post_type=best', filter: true },
  ];

  const results = await Promise.allSettled(
    feeds.map(async (feed) => {
      const res = await fetchWithTimeout(feed.url, {
        headers: { 'User-Agent': 'TitanPulse-Terminal/3.0' },
      });
      if (!res.ok) return [];
      const xml = await res.text();
      const parsed = parseRssOrAtom(xml, 5);
      return parsed
        .filter((entry) => !feed.filter || isRelevantSignal(`${entry.title} ${entry.summary}`))
        .map<RawIngestedItem>((entry) => ({
          title: entry.title,
          url: entry.link,
          canonicalUrl: canonicalizeUrl(entry.link),
          sourceName: feed.name,
          sourceType: 'rss_blog',
          publishedAt: entry.publishedAt,
          rawSnippet: entry.summary,
          author: entry.author,
          scoreHint: 8,
        }));
    })
  );

  return results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
}

/** 4. YouTube Official Keynote Channel Feeds */
async function fetchYouTubeKeynotes(): Promise<RawIngestedItem[]> {
  const channels = [
    { name: 'NVIDIA YouTube', id: 'UCHuiy8bXnmK5nisYHUd1J5g' },
    { name: 'OpenAI YouTube', id: 'UCXZCJLdBC09xxGZ6gcdrc6A' },
    { name: 'Google DeepMind YouTube', id: 'UCP7jMXSY2xbc3KCAE0MHQ-A' },
  ];

  const results = await Promise.allSettled(
    channels.map(async (ch) => {
      const res = await fetchWithTimeout(
        `https://www.youtube.com/feeds/videos.xml?channel_id=${ch.id}`
      );
      if (!res.ok) return [];
      const xml = await res.text();
      const parsed = parseRssOrAtom(xml, 3);
      return parsed.map<RawIngestedItem>((entry) => ({
        title: entry.title,
        url: entry.link,
        canonicalUrl: canonicalizeUrl(entry.link),
        sourceName: ch.name,
        sourceType: 'youtube',
        publishedAt: entry.publishedAt,
        rawSnippet: entry.summary || `Official keynote video from ${ch.name}`,
        author: ch.name,
        scoreHint: 7,
      }));
    })
  );

  return results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
}

/** 5. X / Twitter Executive Signals (X v2 API or configurable Nitter/RSS bridge) */
async function fetchXExecutiveSignals(): Promise<RawIngestedItem[]> {
  const handles = ['elonmusk', 'sama', 'demishassabis', 'AnthropicAI', 'OpenAI', 'satyanadella', 'sundarpichai'];
  const bearer = process.env.X_BEARER_TOKEN;

  if (isConfiguredEnv(bearer)) {
    try {
      const query = encodeURIComponent(
        `(${handles.map((h) => `from:${h}`).join(' OR ')}) -is:retweet`
      );
      const res = await fetchWithTimeout(
        `https://api.twitter.com/2/tweets/search/recent?query=${query}&max_results=10&tweet.fields=created_at,author_id&expansions=author_id&user.fields=username`,
        { headers: { Authorization: `Bearer ${bearer.trim()}` } }
      );
      if (res.ok) {
        const json = await res.json();
        const tweets = json?.data || [];
        const users = new Map<string, string>(
          (json?.includes?.users || []).map((u: { id: string; username: string }) => [u.id, u.username])
        );
        return tweets.map((t: { id: string; text: string; created_at?: string; author_id?: string }) => {
          const username = t.author_id ? users.get(t.author_id) : undefined;
          const url = username
            ? `https://x.com/${username}/status/${t.id}`
            : `https://x.com/i/web/status/${t.id}`;
          return {
            title: username
              ? `@${username}: ${t.text.split('\n')[0].slice(0, 110)}`
              : t.text.split('\n')[0].slice(0, 120),
            url,
            canonicalUrl: canonicalizeUrl(url),
            sourceName: username ? `X @${username}` : 'X / Twitter Wire',
            sourceType: 'x_social',
            publishedAt: t.created_at || new Date().toISOString(),
            rawSnippet: t.text,
            author: username ? `@${username}` : undefined,
            scoreHint: 9,
          } satisfies RawIngestedItem;
        });
      }
    } catch {
      // fall through
    }
  }

  const nitterBase = process.env.NITTER_BRIDGE_URL;
  if (!isConfiguredEnv(nitterBase)) return [];

  const cleanBase = nitterBase.trim().replace(/\/$/, '');
  const results = await Promise.allSettled(
    handles.slice(0, 6).map(async (handle) => {
      // Support both RSSHub (/twitter/user/:handle) and Nitter (/:handle/rss)
      let res = await fetchWithTimeout(`${cleanBase}/twitter/user/${handle}`);
      if (!res.ok) {
        res = await fetchWithTimeout(`${cleanBase}/${handle}/rss`);
      }
      if (!res.ok) return [];
      const xml = await res.text();
      return parseRssOrAtom(xml, 5)
        .filter((entry) => {
          const text = `${entry.title} ${entry.summary}`;
          return isRelevantSignal(text) || entry.title.trim().length >= 55;
        })
        .map<RawIngestedItem>((entry) => ({
          title: `@${handle}: ${entry.title}`,
          url: entry.link,
          canonicalUrl: canonicalizeUrl(entry.link),
          sourceName: `X @${handle}`,
          sourceType: 'x_social',
          publishedAt: entry.publishedAt,
          rawSnippet: entry.summary || entry.title,
          author: `@${handle}`,
          scoreHint: 9,
        }));
    })
  );

  return results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
}

/**
 * 6. Connected News & AI Search APIs with targeted CEO + startup action boolean queries
 */
async function fetchNewsAndSearchApis(): Promise<RawIngestedItem[]> {
  const tasks: Promise<RawIngestedItem[]>[] = [];

  // The Guardian Open Platform
  if (isConfiguredEnv(process.env.GUARDIAN_API_KEY)) {
    const guardianKey = process.env.GUARDIAN_API_KEY.trim();
    tasks.push(
      (async () => {
        const q = encodeURIComponent(
          '("Elon Musk" OR "Sam Altman" OR "Jensen Huang" OR "Demis Hassabis" OR "Dario Amodei" OR "Satya Nadella" OR "Sundar Pichai" OR "Mark Zuckerberg" OR OpenAI OR Anthropic OR NVIDIA) AND (launch OR acquisition OR funding OR valuation OR model OR policy)'
        );
        const res = await fetchWithTimeout(
          `https://content.guardianapis.com/search?section=technology|business&q=${q}&show-fields=trailText,headline,byline&order-by=newest&page-size=10&api-key=${encodeURIComponent(guardianKey)}`
        );
        if (!res.ok) return [];
        const json = await res.json();
        const results = json?.response?.results || [];
        return results
          .filter((a: { webTitle: string; fields?: { trailText?: string; headline?: string } }) =>
            isRelevantSignal(`${a.fields?.headline || a.webTitle} ${a.fields?.trailText || ''}`)
          )
          .map(
          (a: {
            webTitle: string;
            webUrl: string;
            webPublicationDate?: string;
            fields?: { trailText?: string; headline?: string; byline?: string };
          }) => ({
            title: a.fields?.headline || a.webTitle,
            url: a.webUrl,
            canonicalUrl: canonicalizeUrl(a.webUrl),
            sourceName: 'The Guardian',
            sourceType: 'news_api' as const,
            publishedAt: a.webPublicationDate || new Date().toISOString(),
            rawSnippet: (a.fields?.trailText || a.webTitle)
              .replace(/<[^>]+>/g, ' ')
              .slice(0, 700),
            author: a.fields?.byline,
            scoreHint: 8,
          })
        );
      })().catch(() => [])
    );
  }

  // New York Times Developer Portal
  if (isConfiguredEnv(process.env.NYT_API_KEY)) {
    const nytKey = process.env.NYT_API_KEY.trim();
    tasks.push(
      (async () => {
        const q = encodeURIComponent('AI OR OpenAI OR Nvidia OR startup OR valuation OR acquisition');
        const fq = encodeURIComponent('section_name:("Technology" "Business")');
        const res = await fetchWithTimeout(
          `https://api.nytimes.com/svc/search/v2/articlesearch.json?q=${q}&fq=${fq}&sort=newest&api-key=${encodeURIComponent(nytKey)}`
        );
        if (!res.ok) return [];
        const json = await res.json();
        const docs = json?.response?.docs || [];
        return docs.slice(0, 10).map(
          (doc: {
            web_url: string;
            pub_date?: string;
            abstract?: string;
            lead_paragraph?: string;
            headline?: { main?: string };
            byline?: { original?: string };
          }) => ({
            title: doc.headline?.main || 'New York Times Tech Dispatch',
            url: doc.web_url,
            canonicalUrl: canonicalizeUrl(doc.web_url),
            sourceName: 'New York Times',
            sourceType: 'news_api' as const,
            publishedAt: doc.pub_date || new Date().toISOString(),
            rawSnippet: (doc.abstract || doc.lead_paragraph || doc.headline?.main || '').slice(0, 700),
            author: doc.byline?.original,
            scoreHint: 9,
          })
        );
      })().catch(() => [])
    );
  }

  // NewsData.io
  if (isConfiguredEnv(process.env.NEWSDATA_API_KEY)) {
    const newsdataKey = process.env.NEWSDATA_API_KEY.trim();
    tasks.push(
      (async () => {
        const q = encodeURIComponent('(OpenAI OR Anthropic OR NVIDIA OR AI OR startup) AND (launch OR funding OR valuation OR model)');
        const res = await fetchWithTimeout(
          `https://newsdata.io/api/1/latest?apikey=${encodeURIComponent(newsdataKey)}&q=${q}&category=technology,business&language=en`
        );
        if (!res.ok) return [];
        const json = await res.json();
        const articles = json?.results || [];
        return articles
          .filter((a: { title: string; description?: string; source_name?: string }) => {
            const text = `${a.title} ${a.description || ''} ${a.source_name || ''}`;
            return isRelevantSignal(text);
          })
          .slice(0, 10)
          .map(
          (a: {
            title: string;
            link: string;
            pubDate?: string;
            description?: string;
            source_name?: string;
            creator?: string[];
          }) => ({
            title: a.title,
            url: a.link,
            canonicalUrl: canonicalizeUrl(a.link),
            sourceName: a.source_name || 'NewsData.io',
            sourceType: 'news_api' as const,
            publishedAt: a.pubDate ? new Date(a.pubDate).toISOString() : new Date().toISOString(),
            rawSnippet: (a.description || a.title).slice(0, 700),
            author: Array.isArray(a.creator) ? a.creator[0] : undefined,
            scoreHint: 8,
          })
        );
      })().catch(() => [])
    );
  }

  // GNews
  if (isConfiguredEnv(process.env.GNEWS_API_KEY)) {
    const gnewsKey = process.env.GNEWS_API_KEY.trim();
    tasks.push(
      (async () => {
        const q = encodeURIComponent('(OpenAI OR NVIDIA OR Anthropic OR "Sam Altman" OR "Elon Musk" OR "India startup") AND (launch OR funding OR valuation OR model)');
        const res = await fetchWithTimeout(
          `https://gnews.io/api/v4/search?q=${q}&lang=en&max=8&apikey=${encodeURIComponent(gnewsKey)}`
        );
        if (!res.ok) return [];
        const json = await res.json();
        return (json.articles || [])
          .filter((a: { title: string; description?: string }) =>
            isRelevantSignal(`${a.title} ${a.description || ''}`)
          )
          .map(
          (a: {
            title: string;
            url: string;
            publishedAt?: string;
            description?: string;
            source?: { name?: string };
          }) => ({
            title: a.title,
            url: a.url,
            canonicalUrl: canonicalizeUrl(a.url),
            sourceName: a.source?.name || 'GNews',
            sourceType: 'news_api' as const,
            publishedAt: a.publishedAt || new Date().toISOString(),
            rawSnippet: a.description || a.title,
            scoreHint: 8,
          })
        );
      })().catch(() => [])
    );
  }

  // NewsAPI
  if (isConfiguredEnv(process.env.NEWSAPI_KEY)) {
    const newsApiKey = process.env.NEWSAPI_KEY.trim();
    tasks.push(
      (async () => {
        const q = encodeURIComponent(
          '("Elon Musk" OR "Sam Altman" OR "Jensen Huang" OR "Demis Hassabis" OR "Dario Amodei" OR "Satya Nadella" OR "Sundar Pichai" OR "Mark Zuckerberg" OR OpenAI OR Anthropic OR NVIDIA) AND (launch OR acquisition OR funding OR valuation OR "model release" OR policy)'
        );
        const res = await fetchWithTimeout(
          `https://newsapi.org/v2/everything?q=${q}&language=en&sortBy=publishedAt&pageSize=10&apiKey=${encodeURIComponent(newsApiKey)}`
        );
        if (!res.ok) return [];
        const json = await res.json();
        return (json.articles || [])
          .filter((a: { title: string; description?: string }) =>
            isRelevantSignal(`${a.title} ${a.description || ''}`)
          )
          .map(
          (a: {
            title: string;
            url: string;
            publishedAt?: string;
            description?: string;
            source?: { name?: string };
          }) => ({
            title: a.title,
            url: a.url,
            canonicalUrl: canonicalizeUrl(a.url),
            sourceName: a.source?.name || 'NewsAPI',
            sourceType: 'news_api' as const,
            publishedAt: a.publishedAt || new Date().toISOString(),
            rawSnippet: a.description || a.title,
            scoreHint: 8,
          })
        );
      })().catch(() => [])
    );
  }

  // Tavily AI Search
  if (isConfiguredEnv(process.env.TAVILY_API_KEY)) {
    const tavilyKey = process.env.TAVILY_API_KEY.trim();
    tasks.push(
      (async () => {
        const res = await fetchWithTimeout('https://api.tavily.com/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            api_key: tavilyKey,
            query: 'latest AI model release CEO product launch startup funding valuation India Silicon Valley OpenAI Anthropic Nvidia',
            search_depth: 'basic',
            topic: 'news',
            max_results: 8,
          }),
        });
        if (!res.ok) return [];
        const json = await res.json();
        return (json.results || [])
          .filter((r: { title?: string }) => (r.title || '').trim().split(/\s+/).length >= 3)
          .map(
          (r: { title: string; url: string; content?: string; published_date?: string }) => ({
            title: r.title,
            url: r.url,
            canonicalUrl: canonicalizeUrl(r.url),
            sourceName: 'Tavily AI Wire',
            sourceType: 'ai_search' as const,
            publishedAt: r.published_date || new Date().toISOString(),
            rawSnippet: (r.content || r.title).slice(0, 800),
            scoreHint: 9,
          })
        );
      })().catch(() => [])
    );
  }

  // Exa.ai Neural Search
  if (isConfiguredEnv(process.env.EXA_API_KEY)) {
    const exaKey = process.env.EXA_API_KEY.trim();
    tasks.push(
      (async () => {
        const res = await fetchWithTimeout('https://api.exa.ai/search', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': exaKey,
          },
          body: JSON.stringify({
            query: 'breaking AI model launch startup Series A B funding valuation India Silicon Valley CEO announcement',
            numResults: 8,
            useAutoprompt: true,
            contents: { text: { maxCharacters: 700 } },
          }),
        });
        if (!res.ok) return [];
        const json = await res.json();
        return (json.results || [])
          .filter((r: { title?: string }) => (r.title || '').trim().split(/\s+/).length >= 3)
          .map(
          (r: { title: string; url: string; text?: string; publishedDate?: string }) => ({
            title: r.title || 'Exa Dispatch',
            url: r.url,
            canonicalUrl: canonicalizeUrl(r.url),
            sourceName: 'Exa.ai Neural Search',
            sourceType: 'ai_search' as const,
            publishedAt: r.publishedDate || new Date().toISOString(),
            rawSnippet: (r.text || r.title || '').slice(0, 800),
            scoreHint: 9,
          })
        );
      })().catch(() => [])
    );
  }

  if (tasks.length === 0) return [];
  const settled = await Promise.allSettled(tasks);
  return settled.flatMap((s) => (s.status === 'fulfilled' ? s.value : []));
}

export async function collectMultiSourceSignals(): Promise<{
  items: RawIngestedItem[];
  activeSources: string[];
}> {
  const [hn, reddit, rss, yt, xSocial, apis] = await Promise.all([
    fetchHackerNews(),
    fetchRedditCommunities(),
    fetchOfficialFeeds(),
    fetchYouTubeKeynotes(),
    fetchXExecutiveSignals(),
    fetchNewsAndSearchApis(),
  ]);

  const all = [...apis, ...xSocial, ...rss, ...hn, ...reddit, ...yt];
  const activeSources = Array.from(new Set(all.map((i) => i.sourceName)));

  return {
    items: all,
    activeSources,
  };
}
