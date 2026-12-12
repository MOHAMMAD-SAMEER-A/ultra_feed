-- =========================================================================
-- TitanPulse: Schema Migration v1.0
-- High-Performance Intelligence Platform for Breaking CEO Drops & Valuations
-- =========================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. CEO Drops & Breaking Product Launches
CREATE TABLE IF NOT EXISTS ceo_launches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    executive_name TEXT NOT NULL,
    company_name TEXT NOT NULL,
    headline TEXT NOT NULL,
    breakthrough_summary TEXT NOT NULL,
    key_specs JSONB DEFAULT '[]'::jsonb,
    market_impact TEXT,
    source_url TEXT NOT NULL,
    is_breaking BOOLEAN DEFAULT false,
    published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Startup Valuations & Deal Flow
CREATE TABLE IF NOT EXISTS startup_valuations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    startup_name TEXT NOT NULL,
    sector TEXT NOT NULL,
    region TEXT NOT NULL CHECK (region IN ('India', 'Global', 'Hybrid')),
    stage TEXT NOT NULL,
    valuation_usd NUMERIC,
    amount_raised_usd NUMERIC,
    lead_investors TEXT[],
    founder_profile JSONB DEFAULT '{}'::jsonb, -- e.g., {"founder_name": "Aarav Sharma", "age_bracket": "<25", "background": "Student"}
    tactical_playbook TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Founder Vault (Saved Intelligence & Executive Dossiers)
CREATE TABLE IF NOT EXISTS founder_vault (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('launch', 'valuation', 'playbook')),
    entity_id UUID NOT NULL,
    folder_name TEXT DEFAULT 'Inbox',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================================================================
-- Indexes for Sub-Millisecond Filtering & Sorting
-- =========================================================================

-- Indexes for ceo_launches
CREATE INDEX IF NOT EXISTS idx_ceo_launches_published_at ON ceo_launches (published_at DESC);
CREATE INDEX IF NOT EXISTS idx_ceo_launches_is_breaking ON ceo_launches (is_breaking) WHERE is_breaking = true;
CREATE INDEX IF NOT EXISTS idx_ceo_launches_executive ON ceo_launches (executive_name);
CREATE INDEX IF NOT EXISTS idx_ceo_launches_company ON ceo_launches (company_name);

-- Indexes for startup_valuations
CREATE INDEX IF NOT EXISTS idx_startup_valuations_region ON startup_valuations (region);
CREATE INDEX IF NOT EXISTS idx_startup_valuations_stage ON startup_valuations (stage);
CREATE INDEX IF NOT EXISTS idx_startup_valuations_sector ON startup_valuations (sector);
CREATE INDEX IF NOT EXISTS idx_startup_valuations_val ON startup_valuations (valuation_usd DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_startup_valuations_updated ON startup_valuations (updated_at DESC);

-- Indexes for founder_vault
CREATE INDEX IF NOT EXISTS idx_founder_vault_user_id ON founder_vault (user_id);
CREATE INDEX IF NOT EXISTS idx_founder_vault_entity ON founder_vault (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_founder_vault_folder ON founder_vault (user_id, folder_name);

-- Row Level Security (RLS) Policies
ALTER TABLE ceo_launches ENABLE ROW LEVEL SECURITY;
ALTER TABLE startup_valuations ENABLE ROW LEVEL SECURITY;
ALTER TABLE founder_vault ENABLE ROW LEVEL SECURITY;

-- Read policies for public intelligence feeds
CREATE POLICY "Public read ceo_launches" ON ceo_launches FOR SELECT USING (true);
CREATE POLICY "Public read startup_valuations" ON startup_valuations FOR SELECT USING (true);

-- Founder Vault: strict user isolation
CREATE POLICY "User vault read" ON founder_vault FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "User vault insert" ON founder_vault FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "User vault update" ON founder_vault FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "User vault delete" ON founder_vault FOR DELETE USING (auth.uid() = user_id);

-- Enable Realtime publication for breaking launches
ALTER PUBLICATION supabase_realtime ADD TABLE ceo_launches;
ALTER PUBLICATION supabase_realtime ADD TABLE startup_valuations;

