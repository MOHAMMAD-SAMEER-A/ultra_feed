-- =========================================================================
-- TitanPulse: Schema Migration v2.0
-- Adds pgvector semantic clustering, 3-bullet TL;DR fields, Vault guest/auth
-- sync compatibility, startup_valuations extensions, & ETL telemetry
-- =========================================================================

CREATE EXTENSION IF NOT EXISTS vector;

-- 1. Upgrade ceo_launches with structured intelligence & pgvector embeddings
ALTER TABLE ceo_launches
  ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'CEO Drop' CHECK (category IN ('CEO Drop', 'AI Model', 'Funding', 'Playbook')),
  ADD COLUMN IF NOT EXISTS region TEXT DEFAULT 'Global' CHECK (region IN ('India', 'Global', 'Hybrid')),
  ADD COLUMN IF NOT EXISTS importance_score INTEGER DEFAULT 8 CHECK (importance_score BETWEEN 1 AND 10),
  ADD COLUMN IF NOT EXISTS tldr_bullets JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS source_urls JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS cluster_size INTEGER DEFAULT 1,
  ADD COLUMN IF NOT EXISTS canonical_url TEXT,
  ADD COLUMN IF NOT EXISTS verified_source TEXT,
  ADD COLUMN IF NOT EXISTS read_time_seconds INTEGER DEFAULT 45,
  ADD COLUMN IF NOT EXISTS valuation_metrics JSONB,
  ADD COLUMN IF NOT EXISTS embedding vector(768);

CREATE UNIQUE INDEX IF NOT EXISTS idx_ceo_launches_canonical_url
  ON ceo_launches (canonical_url)
  WHERE canonical_url IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_ceo_launches_category ON ceo_launches (category);
CREATE INDEX IF NOT EXISTS idx_ceo_launches_region ON ceo_launches (region);
CREATE INDEX IF NOT EXISTS idx_ceo_launches_importance ON ceo_launches (importance_score DESC);

-- HNSW index for fast cosine similarity deduplication across 24h window
CREATE INDEX IF NOT EXISTS idx_ceo_launches_embedding_cosine
  ON ceo_launches USING hnsw (embedding vector_cosine_ops);

-- 2. Upgrade startup_valuations to match live extracted deal flow & UI schema
ALTER TABLE startup_valuations
  ADD COLUMN IF NOT EXISTS city_hub TEXT,
  ADD COLUMN IF NOT EXISTS implied_multiple TEXT,
  ADD COLUMN IF NOT EXISTS source_url TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_startup_valuations_name_unique
  ON startup_valuations (lower(startup_name));

-- 3. Semantic Clustering RPC (>85% cosine similarity within lookback window)
CREATE OR REPLACE FUNCTION match_intelligence_clusters(
  query_embedding vector(768),
  match_threshold float DEFAULT 0.85,
  lookback_hours int DEFAULT 24
)
RETURNS TABLE (
  id uuid,
  headline text,
  source_urls jsonb,
  cluster_size integer,
  similarity float
)
LANGUAGE sql STABLE
AS $$
  SELECT
    cl.id,
    cl.headline,
    cl.source_urls,
    cl.cluster_size,
    1 - (cl.embedding <=> query_embedding) AS similarity
  FROM ceo_launches cl
  WHERE cl.embedding IS NOT NULL
    AND cl.published_at >= (now() - make_interval(hours => lookback_hours))
    AND 1 - (cl.embedding <=> query_embedding) >= match_threshold
  ORDER BY similarity DESC
  LIMIT 1;
$$;

-- 4. Upgrade founder_vault for text entity_ids, tagged folders, & guest session sync
ALTER TABLE founder_vault
  ALTER COLUMN user_id DROP NOT NULL,
  ALTER COLUMN entity_id TYPE TEXT USING entity_id::text,
  ADD COLUMN IF NOT EXISTS session_key TEXT,
  ADD COLUMN IF NOT EXISTS title TEXT,
  ADD COLUMN IF NOT EXISTS subtitle TEXT,
  ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_founder_vault_session_key
  ON founder_vault (session_key)
  WHERE session_key IS NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'founder_vault' AND policyname = 'Guest session vault access'
  ) THEN
    CREATE POLICY "Guest session vault access" ON founder_vault
      FOR ALL
      USING (user_id IS NULL AND session_key IS NOT NULL)
      WITH CHECK (user_id IS NULL AND session_key IS NOT NULL);
  END IF;
END $$;

-- 5. ETL Ingestion Telemetry Log
CREATE TABLE IF NOT EXISTS ingestion_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  fetched_count INTEGER DEFAULT 0,
  deduped_count INTEGER DEFAULT 0,
  clustered_count INTEGER DEFAULT 0,
  published_count INTEGER DEFAULT 0,
  sources_active TEXT[] DEFAULT '{}'::text[],
  status TEXT DEFAULT 'completed'
);

ALTER TABLE ingestion_runs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'ingestion_runs' AND policyname = 'Public read ingestion_runs'
  ) THEN
    CREATE POLICY "Public read ingestion_runs" ON ingestion_runs FOR SELECT USING (true);
  END IF;
END $$;
