import { StructuredIntelligence, ClusteredRawItem } from './types';
import { IntelligenceCategory, IntelligenceRegion, ExtractedValuationMetrics } from '@/lib/types';
import { isConfiguredEnv } from '@/lib/env';

/**
 * Stage 4: LLM Filtering & Structured Extraction
 * - Gemini 2.5 Flash (primary)
 * - Groq Llama 3.3 70B (secondary)
 * - Anthropic Claude (tertiary)
 * - Deterministic Executive Heuristic Fallback (always available)
 */

const EXECUTIVE_PATTERNS: Array<{ match: RegExp; exec: string; company: string }> = [
  { match: /nvidia|jensen|blackwell|rubin|cuda/i, exec: 'Jensen Huang', company: 'NVIDIA' },
  { match: /openai|sam altman|chatgpt|gpt-?5|sora|stargate/i, exec: 'Sam Altman', company: 'OpenAI' },
  { match: /anthropic|claude|amodei/i, exec: 'Dario Amodei', company: 'Anthropic' },
  { match: /deepmind|demis|hassabis|alphafold/i, exec: 'Demis Hassabis', company: 'Google DeepMind' },
  { match: /google|sundar|pichai|gemini/i, exec: 'Sundar Pichai', company: 'Google' },
  { match: /elon|musk|tesla|spacex|xai|grok|starlink|optimus/i, exec: 'Elon Musk', company: 'Tesla / xAI' },
  { match: /microsoft|nadella|copilot|azure/i, exec: 'Satya Nadella', company: 'Microsoft' },
  { match: /meta|zuckerberg|llama/i, exec: 'Mark Zuckerberg', company: 'Meta AI' },
  { match: /sarvam|raghavan|bhashini/i, exec: 'Vivek Raghavan', company: 'Sarvam AI' },
  { match: /krutrim|bhavish|ola/i, exec: 'Bhavish Aggarwal', company: 'Krutrim' },
  { match: /perplexity|aravind srinivas/i, exec: 'Aravind Srinivas', company: 'Perplexity AI' },
  { match: /cursor|anysphere/i, exec: 'Michael Truell', company: 'Cursor' },
];

const FLUFF_PATTERNS =
  /\b(hiring|weekly roundup|podcast episode|newsletter|meme|opinion:|why i quit|top 10 tools|market to reach|market worth|market to hit|cagr|marketsandmarkets|maximize market research|globenewswire|pr newswire)\b/i;

function inferExecutiveAndCompany(text: string, fallbackSource: string): { exec: string; company: string } {
  for (const p of EXECUTIVE_PATTERNS) {
    if (p.match.test(text)) {
      return { exec: p.exec, company: p.company };
    }
  }
  return { exec: 'Intelligence Wire', company: fallbackSource };
}

function inferRegion(text: string, sourceName = ''): IntelligenceRegion {
  const isIndiaOutlet = /\b(inc42|yourstory|entrackr|livemint|times of india|hindustan times)\b/i.test(sourceName);
  const hasIndia = isIndiaOutlet || /\b(india|indian|bengaluru|bangalore|mumbai|delhi|gurugram|hyderabad|sarvam|krutrim|upi|dpi|bhashini)\b/i.test(text);
  const hasGlobal = /\b(silicon valley|san francisco|us|openai|nvidia|anthropic|google|microsoft|tesla|europe)\b/i.test(text);
  if (isIndiaOutlet && !hasGlobal) return 'India';
  if (hasIndia && hasGlobal) return isIndiaOutlet ? 'India' : 'Hybrid';
  if (hasIndia) return 'India';
  return 'Global';
}

function inferCategory(text: string): IntelligenceCategory {
  if (/\b(raised|funding|series [a-e]|seed round|valuation|unicorn|arr|ipo|investor|acquires|acquisition)\b/i.test(text)) {
    return 'Funding';
  }
  if (/\b(model|llm|benchmark|weights|token|inference|gpt|claude|gemini|llama|grok|open-?source)\b/i.test(text)) {
    return 'AI Model';
  }
  if (/\b(playbook|teardown|growth loop|wedge|unit economics|architecture|how we built)\b/i.test(text)) {
    return 'Playbook';
  }
  return 'CEO Drop';
}

function normalizeValuationMetrics(raw: unknown): ExtractedValuationMetrics | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  const valUsd = typeof r.valuation_usd === 'number' && r.valuation_usd > 0 ? r.valuation_usd : undefined;
  const raisedUsd = typeof r.amount_raised_usd === 'number' && r.amount_raised_usd > 0 ? r.amount_raised_usd : undefined;
  const startupName = typeof r.startup_name === 'string' && r.startup_name.trim() ? r.startup_name.trim() : undefined;
  if (!startupName || (!valUsd && !raisedUsd)) return undefined;

  return {
    startup_name: startupName,
    valuation_usd: valUsd,
    amount_raised_usd: raisedUsd,
    stage: typeof r.stage === 'string' ? r.stage : 'Funding Round',
    sector: typeof r.sector === 'string' ? r.sector : 'AI & Enterprise',
    lead_investors: Array.isArray(r.lead_investors)
      ? r.lead_investors.map((i) => String(i)).slice(0, 4)
      : [],
    city_hub: typeof r.city_hub === 'string' ? r.city_hub : undefined,
    implied_multiple: typeof r.implied_multiple === 'string' ? r.implied_multiple : undefined,
  };
}

function normalizeResponse(
  raw: Record<string, unknown>,
  cluster: ClusteredRawItem,
  engine?: string
): StructuredIntelligence {
  const text = `${cluster.primary.title} ${cluster.combinedText}`;
  const inferred = inferExecutiveAndCompany(text, cluster.primary.sourceName);
  const score = Math.min(10, Math.max(1, Number(raw.importance_score) || cluster.primary.scoreHint || 7));

  const validCategories: IntelligenceCategory[] = ['CEO Drop', 'AI Model', 'Funding', 'Playbook'];
  const validRegions: IntelligenceRegion[] = ['India', 'Global', 'Hybrid'];

  const category = validCategories.includes(raw.category as IntelligenceCategory)
    ? (raw.category as IntelligenceCategory)
    : inferCategory(text);

  const region = validRegions.includes(raw.region as IntelligenceRegion)
    ? (raw.region as IntelligenceRegion)
    : inferRegion(text, cluster.primary.sourceName);

  const rawTldr = (raw.founder_tldr || raw.tldr_bullets || {}) as Record<string, unknown>;
  const whatHappened =
    (typeof rawTldr.what_happened === 'string' && rawTldr.what_happened) ||
    (typeof raw.breakthrough_summary === 'string' && raw.breakthrough_summary) ||
    cluster.primary.title;
  const whyItMatters =
    (typeof rawTldr.why_it_matters === 'string' && rawTldr.why_it_matters) ||
    'Signals shift in frontier capability, pricing, or capital allocation.';
  const marketShockwave =
    (typeof rawTldr.market_shockwave === 'string' && rawTldr.market_shockwave) ||
    (typeof raw.market_impact === 'string' && raw.market_impact) ||
    'Impacts competitive positioning across AI and enterprise ecosystems.';

  return {
    keep: typeof raw.keep === 'boolean' ? raw.keep && score >= 5 : score >= 5,
    importance_score: score,
    executive_name: (typeof raw.executive_name === 'string' && raw.executive_name) || inferred.exec,
    company_name: (typeof raw.company_name === 'string' && raw.company_name) || inferred.company,
    headline: (typeof raw.headline === 'string' && raw.headline) || cluster.primary.title,
    breakthrough_summary:
      (typeof raw.breakthrough_summary === 'string' && raw.breakthrough_summary) || whatHappened,
    tldr_bullets: {
      what_happened: whatHappened,
      why_it_matters: whyItMatters,
      market_shockwave: marketShockwave,
    },
    key_specs:
      Array.isArray(raw.key_specs) && raw.key_specs.length > 0
        ? (raw.key_specs as Array<{ label: string; value: string }>).slice(0, 4)
        : [
            { label: 'Source', value: cluster.primary.sourceName },
            { label: 'Category', value: category },
            { label: 'Region', value: region },
            { label: 'Signal Score', value: `${score}/10` },
          ],
    market_impact:
      (typeof raw.market_impact === 'string' && raw.market_impact) || marketShockwave,
    region,
    category,
    is_breaking: typeof raw.is_breaking === 'boolean' ? raw.is_breaking : score >= 8,
    valuation_metrics: normalizeValuationMetrics(raw.valuation_metrics),
    engine,
  };
}

const SYSTEM_PROMPT = `You are an institutional Tech, AI, and Startup Intelligence Analyst.
Evaluate the clustered news/social item and return STRICT JSON:
{
  "keep": boolean (false if fluff, generic SEO market-research report like "X Market to Reach $YB by 2035", PR wire spam, clickbait, or unrelated crime/retail news; true ONLY if concrete tech/AI product launch, AI model release, startup funding/valuation deal, M&A, policy shift, or founder playbook),
  "importance_score": integer 1-10,
  "executive_name": string (CEO/Founder or "Intelligence Wire"),
  "company_name": string,
  "headline": string (concise Bloomberg-style title <= 110 chars),
  "breakthrough_summary": string (2 crisp factual sentences),
  "founder_tldr": {
    "what_happened": string,
    "why_it_matters": string,
    "market_shockwave": string
  },
  "key_specs": [{"label": string, "value": string}] (exact 4 concise specs),
  "market_impact": string (1 punchy sentence on competitive disruption),
  "region": "India" | "Global" | "Hybrid",
  "category": "CEO Drop" | "AI Model" | "Funding" | "Playbook",
  "is_breaking": boolean,
  "valuation_metrics": null | {
    "startup_name": string,
    "valuation_usd": number | null,
    "amount_raised_usd": number | null,
    "stage": string,
    "sector": string,
    "lead_investors": string[],
    "city_hub": string
  }
}`;

export async function extractStructuredIntelligence(
  cluster: ClusteredRawItem,
  markdownContext?: string | null
): Promise<StructuredIntelligence> {
  const userContent = `PRIMARY TITLE: ${cluster.primary.title}
PRIMARY SOURCE: ${cluster.primary.sourceName}
URL: ${cluster.primary.url}
CLUSTER SOURCES (${cluster.sources.length}): ${cluster.sources.map((s) => s.source).join(', ')}
CONTENT:
${(markdownContext || cluster.combinedText).slice(0, 3200)}`;

  // 1. Gemini Flash Latest (Primary)
  const geminiKey = process.env.GEMINI_API_KEY;
  if (isConfiguredEnv(geminiKey)) {
    for (const model of ['gemini-flash-latest', 'gemini-2.5-flash-lite']) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 7000);
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey.trim())}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
              contents: [{ role: 'user', parts: [{ text: userContent }] }],
              generationConfig: {
                temperature: 0.15,
                responseMimeType: 'application/json',
              },
            }),
            signal: controller.signal,
          }
        );
        clearTimeout(timer);
        if (res.ok) {
          const json = await res.json();
          const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            return normalizeResponse(JSON.parse(text), cluster, `Gemini (${model})`);
          }
        }
      } catch {
        // try next Gemini model or fall through to Groq
      }
    }
  }

  // 2. Groq Fast Inference (Secondary)
  const groqKey = process.env.GROQ_API_KEY;
  if (isConfiguredEnv(groqKey)) {
    for (const groqModel of ['openai/gpt-oss-120b', 'openai/gpt-oss-20b']) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 6500);
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${groqKey.trim()}`,
          },
          body: JSON.stringify({
            model: groqModel,
            response_format: { type: 'json_object' },
            temperature: 0.15,
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              { role: 'user', content: userContent },
            ],
          }),
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (res.ok) {
          const json = await res.json();
          const content = json?.choices?.[0]?.message?.content;
          if (content) {
            return normalizeResponse(JSON.parse(content), cluster, `Groq (${groqModel})`);
          }
        }
      } catch {
        // try next Groq model or fall through
      }
    }
  }

  // 3. Anthropic Claude (Tertiary)
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  if (isConfiguredEnv(anthropicKey)) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': anthropicKey.trim(),
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-3-5-haiku-latest',
          max_tokens: 700,
          system: SYSTEM_PROMPT,
          messages: [{ role: 'user', content: userContent }],
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const json = await res.json();
        const text = json?.content?.[0]?.text;
        const match = text?.match(/\{[\s\S]*\}/);
        if (match) {
          return normalizeResponse(JSON.parse(match[0]), cluster, 'Anthropic Claude');
        }
      }
    } catch {
      // fall through to deterministic engine
    }
  }

  // 4. Deterministic Heuristic Fallback
  const fullText = `${cluster.primary.title} ${cluster.primary.rawSnippet}`;
  const isFluff = FLUFF_PATTERNS.test(fullText);
  const { exec, company } = inferExecutiveAndCompany(fullText, cluster.primary.sourceName);
  const region = inferRegion(fullText, cluster.primary.sourceName);
  const category = inferCategory(fullText);
  const baseScore = Math.min(10, Math.max(1, (cluster.primary.scoreHint || 7) + (cluster.sources.length > 1 ? 1 : 0)));
  const score = isFluff ? 3 : baseScore;

  const snippet = cluster.primary.rawSnippet.replace(/\s+/g, ' ').trim();
  const cleanSnippet = snippet.length > 20 ? snippet.slice(0, 220) : cluster.primary.title;

  return {
    keep: !isFluff && score >= 5,
    importance_score: score,
    executive_name: exec,
    company_name: company,
    headline: cluster.primary.title.slice(0, 120),
    breakthrough_summary: cleanSnippet,
    tldr_bullets: {
      what_happened: cluster.primary.title,
      why_it_matters: cleanSnippet,
      market_shockwave: `Tracked across ${cluster.sources.length} live ${region} intelligence ${cluster.sources.length === 1 ? 'source' : 'sources'}.`,
    },
    key_specs: [
      { label: 'Origin', value: cluster.primary.sourceName },
      { label: 'Category', value: category },
      { label: 'Region', value: region },
      { label: 'Cluster', value: `${cluster.sources.length} source${cluster.sources.length > 1 ? 's' : ''}` },
    ],
    market_impact: `Active ${category.toLowerCase()} signal surfaced via ${cluster.primary.sourceName}.`,
    region,
    category,
    is_breaking: score >= 8,
    engine: 'TitanPulse Local Intelligence Engine',
  };
}
