import fs from 'node:fs';
import path from 'node:path';
import { CeoLaunch, StartupValuation, IngestionRunStats } from './types';
import { INITIAL_CEO_LAUNCHES, INITIAL_STARTUP_VALUATIONS } from './initialData';
import { supabase, isSupabaseConfigured } from './supabase';
import { parseTacticalPlaybook } from './format';

type WireEvent =
  | { type: 'BREAKING_DROP'; drop: CeoLaunch }
  | { type: 'VALUATION_UPDATE'; valuation: StartupValuation }
  | { type: 'INGESTION_COMPLETE'; stats: IngestionRunStats };

type WireListener = (event: WireEvent) => void;

interface GlobalWireState {
  launches: CeoLaunch[];
  valuations: StartupValuation[];
  listeners: Set<WireListener>;
  lastRunStats: IngestionRunStats | null;
  lastRunAtMs: number;
  pollIntervalStarted: boolean;
  cacheLoaded: boolean;
}

const CACHE_FILE = path.join('/tmp', 'titanpulse-wire-cache.json');
const POLL_INTERVAL_MS = 15 * 60 * 1000; // 15 minutes

const globalForWire = globalThis as unknown as { __titanPulseWire?: GlobalWireState };

function getState(): GlobalWireState {
  if (!globalForWire.__titanPulseWire) {
    globalForWire.__titanPulseWire = {
      launches: [...INITIAL_CEO_LAUNCHES],
      valuations: [...INITIAL_STARTUP_VALUATIONS],
      listeners: new Set(),
      lastRunStats: null,
      lastRunAtMs: 0,
      pollIntervalStarted: false,
      cacheLoaded: false,
    };
  }

  const state = globalForWire.__titanPulseWire;
  if (!state.cacheLoaded) {
    state.cacheLoaded = true;
    try {
      if (fs.existsSync(CACHE_FILE)) {
        const raw = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
        if (Array.isArray(raw.launches) && raw.launches.length > 0) {
          state.launches = raw.launches;
        }
        if (Array.isArray(raw.valuations) && raw.valuations.length > 0) {
          state.valuations = raw.valuations;
        }
        if (raw.lastRunStats) {
          state.lastRunStats = raw.lastRunStats;
        }
        if (typeof raw.lastRunAtMs === 'number') {
          state.lastRunAtMs = raw.lastRunAtMs;
        }
      }
    } catch {
      // Ignore unreadable cache
    }
  }

  return state;
}

function persistCache(state: GlobalWireState): void {
  try {
    fs.writeFileSync(
      CACHE_FILE,
      JSON.stringify({
        launches: state.launches.slice(0, 60),
        valuations: state.valuations.slice(0, 40),
        lastRunStats: state.lastRunStats,
        lastRunAtMs: state.lastRunAtMs,
      })
    );
  } catch {
    // Ignore cache write errors in read-only runtimes
  }
}

export function getWireLaunches(): CeoLaunch[] {
  return getState().launches;
}

export function getWireValuations(): StartupValuation[] {
  return getState().valuations;
}

export function getLastIngestionStats(): IngestionRunStats | null {
  return getState().lastRunStats;
}

export function setLastIngestionStats(stats: IngestionRunStats): void {
  const state = getState();
  state.lastRunStats = stats;
  state.lastRunAtMs = Date.now();
  persistCache(state);
  broadcastWireEvent({ type: 'INGESTION_COMPLETE', stats });
}

export function pushLaunchToWire(launch: CeoLaunch): boolean {
  const state = getState();
  const exists = state.launches.some(
    (l) =>
      l.id === launch.id ||
      (l.canonical_url && launch.canonical_url && l.canonical_url === launch.canonical_url)
  );
  if (exists) return false;

  state.launches.unshift(launch);
  if (state.launches.length > 60) state.launches.length = 60;
  persistCache(state);

  broadcastWireEvent({ type: 'BREAKING_DROP', drop: launch });
  return true;
}

export function pushValuationToWire(valuation: StartupValuation): boolean {
  const state = getState();
  const idx = state.valuations.findIndex(
    (v) => v.id === valuation.id || v.startup_name.toLowerCase() === valuation.startup_name.toLowerCase()
  );

  if (idx >= 0) {
    state.valuations[idx] = { ...state.valuations[idx], ...valuation };
  } else {
    state.valuations.unshift(valuation);
    if (state.valuations.length > 40) state.valuations.length = 40;
  }

  persistCache(state);
  broadcastWireEvent({ type: 'VALUATION_UPDATE', valuation });
  return true;
}

export function subscribeWire(listener: WireListener): () => void {
  const state = getState();
  state.listeners.add(listener);
  return () => {
    state.listeners.delete(listener);
  };
}

export function broadcastWireEvent(event: WireEvent): void {
  const state = getState();
  for (const listener of state.listeners) {
    try {
      listener(event);
    } catch {
      // Ignore closed subscriber streams
    }
  }
}

/**
 * Ensures the background 15-minute scheduler is active and runs an immediate
 * background warm-up if no ETL run has completed within the last 15 minutes.
 */
export function ensureWarmWireAndPolling(runPipelineFn: () => Promise<unknown>): void {
  const state = getState();

  if (!state.pollIntervalStarted) {
    state.pollIntervalStarted = true;
    const timer = setInterval(() => {
      void runPipelineFn();
    }, POLL_INTERVAL_MS);
    if (typeof timer.unref === 'function') {
      timer.unref();
    }
  }

  const isStale = Date.now() - state.lastRunAtMs > POLL_INTERVAL_MS;
  if (isStale) {
    state.lastRunAtMs = Date.now();
    void runPipelineFn();
  }
}

function normalizeValuationRow(row: Record<string, unknown>): StartupValuation {
  const playbook = parseTacticalPlaybook(row.tactical_playbook);

  const fp = (row.founder_profile && typeof row.founder_profile === 'object'
    ? row.founder_profile
    : {}) as StartupValuation['founder_profile'];

  return {
    id: String(row.id),
    startup_name: String(row.startup_name || 'Startup'),
    sector: String(row.sector || 'Technology'),
    region: (row.region as StartupValuation['region']) || 'Global',
    city_hub: row.city_hub ? String(row.city_hub) : undefined,
    stage: String(row.stage || 'Seed'),
    valuation_usd: Number(row.valuation_usd || 0),
    amount_raised_usd: Number(row.amount_raised_usd || 0),
    implied_multiple: row.implied_multiple ? String(row.implied_multiple) : undefined,
    lead_investors: Array.isArray(row.lead_investors) ? row.lead_investors.map(String) : [],
    founder_profile: {
      founder_name: fp.founder_name || 'Founder',
      age_bracket: fp.age_bracket || 'Active',
      background: fp.background || '',
      alma_mater: fp.alma_mater,
      prior_role: fp.prior_role,
    },
    tactical_playbook: playbook,
    source_url: row.source_url ? String(row.source_url) : undefined,
    updated_at: String(row.updated_at || new Date().toISOString()),
  };
}

export async function hydrateWireFromDatabase(): Promise<{
  launches: CeoLaunch[];
  valuations: StartupValuation[];
}> {
  const state = getState();

  if (isSupabaseConfigured && supabase) {
    try {
      const [{ data: dbLaunches }, { data: dbValuations }] = await Promise.all([
        supabase
          .from('ceo_launches')
          .select(
            'id, executive_name, company_name, headline, breakthrough_summary, key_specs, market_impact, source_url, is_breaking, published_at, created_at, category, region, importance_score, tldr_bullets, source_urls, cluster_size, canonical_url, verified_source, read_time_seconds, valuation_metrics'
          )
          .order('published_at', { ascending: false })
          .limit(30),
        supabase
          .from('startup_valuations')
          .select('*')
          .order('updated_at', { ascending: false })
          .limit(30),
      ]);

      if (Array.isArray(dbLaunches) && dbLaunches.length > 0) {
        const merged = [...(dbLaunches as CeoLaunch[])];
        const ids = new Set(merged.map((l) => l.id));
        for (const item of state.launches) {
          if (!ids.has(item.id)) merged.push(item);
        }
        state.launches = merged.slice(0, 60);
      }

      if (Array.isArray(dbValuations) && dbValuations.length > 0) {
        const mergedVals = dbValuations.map((r) => normalizeValuationRow(r as Record<string, unknown>));
        const ids = new Set(mergedVals.map((v) => v.id));
        for (const item of state.valuations) {
          if (!ids.has(item.id)) mergedVals.push(item);
        }
        state.valuations = mergedVals.slice(0, 40);
      }
    } catch {
      // Fall back silently to wire cache
    }
  }

  return {
    launches: state.launches,
    valuations: state.valuations,
  };
}
