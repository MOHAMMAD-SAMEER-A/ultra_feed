export interface KeySpec {
  label: string;
  value: string;
}

export type IntelligenceCategory = 'CEO Drop' | 'AI Model' | 'Funding' | 'Playbook';
export type IntelligenceRegion = 'India' | 'Global' | 'Hybrid';

export interface TldrBullets {
  what_happened: string;
  why_it_matters: string;
  market_shockwave: string;
}

export interface VerifiedSourceLink {
  title: string;
  url: string;
  source: string;
}

export interface ExtractedValuationMetrics {
  startup_name?: string;
  valuation_usd?: number;
  amount_raised_usd?: number;
  stage?: string;
  sector?: string;
  lead_investors?: string[];
  city_hub?: string;
  implied_multiple?: string;
}

export interface CeoLaunch {
  id: string;
  executive_name: string;
  company_name: string;
  headline: string;
  breakthrough_summary: string;
  key_specs: KeySpec[];
  market_impact: string;
  source_url: string;
  is_breaking: boolean;
  published_at: string;
  created_at: string;
  avatar_url?: string;
  verified_source?: string;
  read_time_seconds?: number;
  category?: IntelligenceCategory;
  region?: IntelligenceRegion;
  importance_score?: number;
  tldr_bullets?: TldrBullets;
  source_urls?: VerifiedSourceLink[];
  cluster_size?: number;
  canonical_url?: string;
  valuation_metrics?: ExtractedValuationMetrics;
}

export interface FounderProfile {
  founder_name: string;
  age_bracket: string;
  background: string;
  alma_mater?: string;
  prior_role?: string;
}

export interface TacticalPlaybook {
  early_wedge: string;
  tech_stack: string[];
  burn_rate_runway: string;
  unit_economics: string;
  growth_loop: string;
}

export interface StartupValuation {
  id: string;
  startup_name: string;
  sector: string;
  region: IntelligenceRegion;
  city_hub?: string;
  stage: string;
  valuation_usd: number;
  amount_raised_usd: number;
  implied_multiple?: string;
  lead_investors: string[];
  founder_profile: FounderProfile;
  tactical_playbook?: TacticalPlaybook;
  source_url?: string;
  updated_at: string;
}

export type VaultFolder =
  | 'Pitch Deck'
  | 'AI Stack'
  | 'Competitors'
  | 'Executive Briefings'
  | 'General'
  | (string & {});

export interface VaultItem {
  id: string;
  user_id: string;
  entity_type: 'launch' | 'valuation' | 'playbook';
  entity_id: string;
  folder_name: VaultFolder;
  tags?: string[];
  title: string;
  subtitle: string;
  notes?: string;
  metadata?: Record<string, string | number | boolean | undefined>;
  created_at: string;
}

export interface ExecutiveTickerItem {
  id: string;
  type: 'token_cost' | 'india_deal' | 'ceo_status' | 'macro_alert' | 'ai_model';
  label: string;
  value: string;
  delta?: string;
  is_positive?: boolean;
  url?: string;
}

export interface IngestionRunStats {
  run_id: string;
  started_at: string;
  completed_at: string;
  fetched_count: number;
  deduped_count: number;
  clustered_count: number;
  published_count: number;
  sources_active: string[];
}
