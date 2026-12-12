import {
  IntelligenceCategory,
  IntelligenceRegion,
  KeySpec,
  TldrBullets,
  VerifiedSourceLink,
  ExtractedValuationMetrics,
} from '@/lib/types';

export interface RawIngestedItem {
  title: string;
  url: string;
  canonicalUrl: string;
  sourceName: string;
  sourceType: 'news_api' | 'ai_search' | 'hacker_news' | 'reddit' | 'x_social' | 'rss_blog' | 'youtube';
  publishedAt: string;
  rawSnippet: string;
  author?: string;
  scoreHint?: number;
}

export interface ClusteredRawItem {
  primary: RawIngestedItem;
  sources: VerifiedSourceLink[];
  combinedText: string;
  embedding: number[];
}

export interface StructuredIntelligence {
  keep: boolean;
  importance_score: number;
  executive_name: string;
  company_name: string;
  headline: string;
  breakthrough_summary: string;
  tldr_bullets: TldrBullets;
  key_specs: KeySpec[];
  market_impact: string;
  region: IntelligenceRegion;
  category: IntelligenceCategory;
  is_breaking: boolean;
  valuation_metrics?: ExtractedValuationMetrics;
  engine?: string;
}
