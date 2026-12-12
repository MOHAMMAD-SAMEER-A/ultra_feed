'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { BookmarkCheck, BookmarkX, Radio } from 'lucide-react';
import { CeoLaunch, StartupValuation, IngestionRunStats, VaultFolder } from '@/lib/types';
import { INITIAL_CEO_LAUNCHES, INITIAL_STARTUP_VALUATIONS } from '@/lib/initialData';
import { useVault } from '@/lib/useVault';
import { truncate, parseTacticalPlaybook } from '@/lib/format';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { ExecutiveTopBar } from '@/components/ExecutiveTopBar';
import { HeroLaunchpad } from '@/components/HeroLaunchpad';
import { IntelligenceGrid, GridTabType } from '@/components/IntelligenceGrid';
import { FounderVault } from '@/components/FounderVault';
import { PlaybookModal } from '@/components/PlaybookModal';
import { LiveWireBanner } from '@/components/LiveWireBanner';

type ConnectionState = 'connecting' | 'live' | 'reconnecting' | 'offline';

interface ToastMessage {
  id: number;
  title: string;
  description?: string;
  tone: 'success' | 'neutral';
}

function ScrollProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const element = document.documentElement;
      const max = element.scrollHeight - element.clientHeight;
      setProgress(max > 0 ? Math.min(1, element.scrollTop / max) : 0);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed left-0 top-0 z-[60] h-0.5 w-full print:hidden" aria-hidden="true">
      <div
        className="h-full bg-[#0a0a0a] transition-[width] duration-150 ease-out dark:bg-white"
        style={{ width: `${progress * 100}%` }}
      />
    </div>
  );
}

export default function TitanPulseDashboard() {
  const [launches, setLaunches] = useState<CeoLaunch[]>(INITIAL_CEO_LAUNCHES);
  const [valuations, setValuations] = useState<StartupValuation[]>(INITIAL_STARTUP_VALUATIONS);
  const [featuredLaunchId, setFeaturedLaunchId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<GridTabType>('all');
  const [selectedPlaybook, setSelectedPlaybook] = useState<StartupValuation | null>(null);
  const [incomingLiveDrop, setIncomingLiveDrop] = useState<CeoLaunch | null>(null);
  const [isIngesting, setIsIngesting] = useState(false);
  const [connectionState, setConnectionState] = useState<ConnectionState>('connecting');
  const [transportLabel, setTransportLabel] = useState<string>(isSupabaseConfigured ? 'RT+SSE' : 'SSE');
  const [lastIngestion, setLastIngestion] = useState<IngestionRunStats | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const highlightTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const vault = useVault();

  const pushToast = useCallback(
    (title: string, description?: string, tone: ToastMessage['tone'] = 'success') => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev.slice(-2), { id, title, description, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  // 1. Connect to SSE stream (/api/stream/launches)
  useEffect(() => {
    let eventSource: EventSource | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let attempts = 0;
    let disposed = false;

    const handleMessage = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'INITIAL_STATE') {
          if (Array.isArray(data.launches) && data.launches.length > 0) {
            setLaunches((prev) => {
              const incoming = data.launches as CeoLaunch[];
              const ids = new Set(incoming.map((l) => l.id));
              const remaining = prev.filter((l) => !ids.has(l.id));
              return [...incoming, ...remaining];
            });
          }
          if (Array.isArray(data.valuations) && data.valuations.length > 0) {
            setValuations(data.valuations as StartupValuation[]);
          }
          if (data.lastIngestion) {
            setLastIngestion(data.lastIngestion as IngestionRunStats);
          }
        } else if (data.type === 'BREAKING_DROP' && data.drop) {
          const drop = data.drop as CeoLaunch;
          setLaunches((prev) => (prev.some((l) => l.id === drop.id) ? prev : [drop, ...prev]));
          setIncomingLiveDrop(drop);
        } else if (data.type === 'VALUATION_UPDATE' && data.valuation) {
          const updatedVal = data.valuation as StartupValuation;
          setValuations((prev) => {
            const exists = prev.some(
              (v) =>
                v.id === updatedVal.id ||
                v.startup_name.toLowerCase() === updatedVal.startup_name.toLowerCase()
            );
            if (exists) {
              return prev.map((v) =>
                v.id === updatedVal.id ||
                v.startup_name.toLowerCase() === updatedVal.startup_name.toLowerCase()
                  ? updatedVal
                  : v
              );
            }
            return [updatedVal, ...prev];
          });
        } else if (data.type === 'INGESTION_COMPLETE' && data.stats) {
          setLastIngestion(data.stats as IngestionRunStats);
        }
      } catch {
        // Ignore malformed wire frames
      }
    };

    const connect = () => {
      if (disposed) return;
      setConnectionState(attempts === 0 ? 'connecting' : 'reconnecting');
      try {
        eventSource = new EventSource('/api/stream/launches');
      } catch {
        setConnectionState('offline');
        return;
      }

      eventSource.onopen = () => {
        attempts = 0;
        setConnectionState('live');
      };
      eventSource.onmessage = handleMessage;
      eventSource.onerror = () => {
        eventSource?.close();
        eventSource = null;
        if (disposed) return;
        attempts += 1;
        if (attempts > 5) {
          setConnectionState(isSupabaseConfigured ? 'live' : 'offline');
          return;
        }
        const delay = Math.min(1000 * 2 ** (attempts - 1), 15000);
        retryTimer = setTimeout(connect, delay);
      };
    };

    connect();

    return () => {
      disposed = true;
      if (retryTimer) clearTimeout(retryTimer);
      eventSource?.close();
    };
  }, []);

  // 2. Wire Supabase Realtime WebSockets when Supabase is configured
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    setTransportLabel('REALTIME');

    const channel = supabase
      .channel('titanpulse-live-terminal')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'ceo_launches' },
        (payload) => {
          const drop = payload.new as CeoLaunch;
          if (!drop?.id) return;
          setLaunches((prev) => (prev.some((l) => l.id === drop.id) ? prev : [drop, ...prev]));
          setIncomingLiveDrop(drop);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'startup_valuations' },
        (payload) => {
          const raw = payload.new as Record<string, unknown>;
          if (!raw?.id) return;
          const updatedVal: StartupValuation = {
            ...(raw as unknown as StartupValuation),
            tactical_playbook: parseTacticalPlaybook(raw.tactical_playbook),
            lead_investors: Array.isArray(raw.lead_investors) ? raw.lead_investors.map(String) : [],
          };
          setValuations((prev) => {
            const exists = prev.some((v) => v.id === updatedVal.id);
            if (exists) return prev.map((v) => (v.id === updatedVal.id ? updatedVal : v));
            return [updatedVal, ...prev];
          });
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  }, []);

  const scrollToHero = useCallback(() => {
    document.getElementById('hero')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleSearchSelect = useCallback(
    (item: { kind: 'launch' | 'valuation' | 'playbook'; id: string; label: string }) => {
      if (item.kind === 'launch') {
        setFeaturedLaunchId(item.id);
        scrollToHero();
        return;
      }
      setHighlightId(item.id);
      if (highlightTimer.current) clearTimeout(highlightTimer.current);
      highlightTimer.current = setTimeout(() => setHighlightId(null), 3400);
    },
    [scrollToHero]
  );

  const handleBookmarkLaunch = useCallback(
    (launch: CeoLaunch) => {
      const targetFolder: VaultFolder =
        launch.category === 'AI Model'
          ? 'AI Stack'
          : launch.category === 'Funding'
            ? 'Pitch Deck'
            : 'Competitors';

      const action = vault.toggleBookmark(
        launch.id,
        'launch',
        `${launch.executive_name}: ${launch.headline}`,
        `${launch.company_name} • ${launch.market_impact || ''}`,
        targetFolder,
        {
          executive: launch.executive_name,
          company: launch.company_name,
          category: launch.category,
          region: launch.region,
          source: launch.verified_source || launch.source_url,
        },
        [launch.category || 'CEO Drop', launch.region || 'Global']
      );
      if (action === 'added') {
        pushToast(`Saved to ${targetFolder}`, `${launch.executive_name} • ${launch.company_name}`);
      } else {
        pushToast('Removed from Vault', truncate(launch.headline, 60), 'neutral');
      }
    },
    [vault, pushToast]
  );

  const handleBookmarkValuation = useCallback(
    (val: StartupValuation) => {
      const targetFolder: VaultFolder = val.tactical_playbook ? 'AI Stack' : 'Pitch Deck';
      const action = vault.toggleBookmark(
        val.id,
        val.tactical_playbook ? 'playbook' : 'valuation',
        `${val.startup_name} (${val.stage})`,
        `Valuation: $${((val.valuation_usd || 0) / 1e6).toFixed(0)}M • ${val.city_hub || val.region}`,
        targetFolder,
        {
          region: val.region,
          multiple: val.implied_multiple,
          founder: val.founder_profile.founder_name,
        },
        [val.region, val.stage]
      );
      if (action === 'added') {
        pushToast(`Saved to ${targetFolder}`, `${val.startup_name} • ${val.city_hub ?? val.region}`);
      } else {
        pushToast('Removed from Vault', truncate(`${val.startup_name} (${val.stage})`, 60), 'neutral');
      }
    },
    [vault, pushToast]
  );

  // Trigger Live 5-Stage ETL Pipeline (/api/ingest/cron)
  const handleRunLiveIngestion = useCallback(async () => {
    setIsIngesting(true);
    pushToast('Syncing Multi-Source Wire', 'Pulling Guardian, NewsData, GNews, Tavily, Exa, HN, Reddit & Lab RSS...');

    try {
      const res = await fetch('/api/ingest/cron', { method: 'POST' });
      const data = await res.json();

      if (res.ok && data.success) {
        const published = (data.published || []) as CeoLaunch[];
        if (data.stats) setLastIngestion(data.stats);

        if (published.length > 0) {
          setLaunches((prev) => {
            const ids = new Set(prev.map((l) => l.id));
            const fresh = published.filter((p) => !ids.has(p.id));
            return [...fresh, ...prev];
          });
          setIncomingLiveDrop(published[0]);
          pushToast(
            `Live Wire Synced (${published.length} New)`,
            `Fetched ${data.stats?.fetched_count || 0} signals • ${data.stats?.sources_active?.length || 0} active sources`
          );
          setIsIngesting(false);
          return;
        }

        pushToast(
          'Wire Up to Date',
          `Scanned ${data.stats?.fetched_count || 0} signals across ${data.stats?.sources_active?.length || 0} sources`,
          'neutral'
        );
        setIsIngesting(false);
        return;
      }
    } catch {
      pushToast('Sync Unavailable', 'Could not reach ingestion endpoint right now.', 'neutral');
    }

    setIsIngesting(false);
  }, [pushToast]);

  const featuredLaunch =
    launches.find((l) => l.id === featuredLaunchId) || launches[0] || INITIAL_CEO_LAUNCHES[0];
  const featuredValuation = valuations[0] || INITIAL_STARTUP_VALUATIONS[0];

  const dismissLiveDrop = useCallback(() => setIncomingLiveDrop(null), []);
  const viewLiveDrop = useCallback(
    (drop: CeoLaunch) => {
      setFeaturedLaunchId(drop.id);
      setIncomingLiveDrop(null);
      scrollToHero();
    },
    [scrollToHero]
  );

  const handleInspectValuations = useCallback(() => {
    setActiveTab('valuations');
    document.getElementById('intelligence-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  return (
    <div className="terminal-mesh relative min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <ScrollProgress />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:rounded-lg focus:bg-[#0a0a0a] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white dark:focus:bg-white dark:focus:text-[#0a0a0a]"
      >
        Skip to intelligence feed
      </a>

      <LiveWireBanner latestDrop={incomingLiveDrop} onDismiss={dismissLiveDrop} onView={viewLiveDrop} />

      <ExecutiveTopBar
        launches={launches}
        valuations={valuations}
        connectionStatus={connectionState}
        transportLabel={transportLabel}
        onOpenVault={() => vault.setIsOpen(true)}
        vaultCount={vault.itemCount}
        onSearchSelect={handleSearchSelect}
        onTriggerLiveIngest={handleRunLiveIngestion}
        isIngesting={isIngesting}
      />

      <main id="main-content" className="relative pb-24">
        <HeroLaunchpad
          featuredLaunch={featuredLaunch}
          recentAlerts={launches}
          featuredValuation={featuredValuation}
          onBookmarkLaunch={handleBookmarkLaunch}
          onBookmarkValuation={handleBookmarkValuation}
          isLaunchBookmarked={vault.isBookmarked(featuredLaunch.id)}
          isValuationBookmarked={vault.isBookmarked(featuredValuation.id)}
          onSelectPlaybook={(val) => setSelectedPlaybook(val)}
          onSelectAlert={(alert) => setFeaturedLaunchId(alert.id)}
          onInspectValuations={handleInspectValuations}
        />

        <IntelligenceGrid
          launches={launches}
          valuations={valuations}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onBookmarkLaunch={handleBookmarkLaunch}
          onBookmarkValuation={handleBookmarkValuation}
          isLaunchBookmarked={(id) => vault.isBookmarked(id)}
          isValuationBookmarked={(id) => vault.isBookmarked(id)}
          onInspectPlaybook={(val) => setSelectedPlaybook(val)}
          onInjectSimulatedDrop={handleRunLiveIngestion}
          isSimulating={isIngesting}
          highlightId={highlightId}
        />
      </main>

      <PlaybookModal
        valuation={selectedPlaybook}
        onClose={() => setSelectedPlaybook(null)}
        onBookmark={(val) => handleBookmarkValuation(val)}
        isBookmarked={selectedPlaybook ? vault.isBookmarked(selectedPlaybook.id) : false}
      />

      <FounderVault vault={vault} />

      {/* Toast stack */}
      <div
        className="pointer-events-none fixed bottom-6 left-6 z-[70] flex w-full max-w-sm flex-col gap-2 print:hidden"
        role="status"
        aria-live="polite"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="toast-enter pointer-events-auto flex items-start gap-3 rounded-xl border border-[#e4e4e7] bg-white px-4 py-3 text-[#0a0a0a] shadow-2xl dark:border-[#27272a] dark:bg-[#111113] dark:text-white"
          >
            <span
              className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg bg-[#0a0a0a] text-white dark:bg-white dark:text-[#0a0a0a]"
              aria-hidden="true"
            >
              {toast.tone === 'success' ? (
                <BookmarkCheck className="h-3.5 w-3.5" />
              ) : toast.title.includes('Wire') || toast.title.includes('Sync') ? (
                <Radio className="h-3.5 w-3.5" />
              ) : (
                <BookmarkX className="h-3.5 w-3.5" />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 truncate text-[11px] text-[#71717a] dark:text-zinc-400">
                  {toast.description}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Executive Terminal Footer */}
      <footer className="w-full border-t border-[#e4e4e7] bg-[#fafafa] px-4 py-10 sm:px-6 lg:px-8 dark:border-[#27272a] dark:bg-[#0a0a0a] print:hidden">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
            <div className="max-w-sm">
              <div className="flex items-center gap-2.5">
                <span className="h-2 w-2 rounded-full bg-[#0a0a0a] dark:bg-white" aria-hidden="true" />
                <span className="font-display font-bold tracking-tight text-[#0a0a0a] dark:text-white">
                  TITANPULSE INTELLIGENCE
                </span>
                <span className="font-mono text-xs text-[#71717a]">// TERMINAL v3.0</span>
              </div>
              <p className="mt-3 text-[11px] leading-relaxed text-[#71717a] dark:text-zinc-400">
                Real-time executive intelligence tracking CEO drops, AI model releases, startup
                valuation comps, and founder teardowns across India and Global Tech Labs.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-8 font-mono text-[11px] text-[#52525b] sm:grid-cols-3 dark:text-zinc-400">
              <div>
                <h3 className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#0a0a0a] dark:text-white">
                  5-Stage Pipeline
                </h3>
                <ul className="space-y-1">
                  <li>Multi-Source Connectors</li>
                  <li>Jina Clean Markdown</li>
                  <li>Semantic Clustering</li>
                  <li>SSE + Realtime Sync</li>
                </ul>
              </div>
              <div>
                <h3 className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#0a0a0a] dark:text-white">
                  Coverage
                </h3>
                <ul className="space-y-1">
                  <li>CEO Drops &amp; AI Models</li>
                  <li>Valuations &amp; Deals</li>
                  <li>India Tech Hubs</li>
                  <li>Founder Playbooks</li>
                </ul>
              </div>
              <div>
                <h3 className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#0a0a0a] dark:text-white">
                  Shortcuts
                </h3>
                <ul className="space-y-1">
                  <li>
                    <kbd className="rounded border border-[#e4e4e7] bg-white px-1.5 py-0.5 dark:border-[#27272a] dark:bg-[#18181b]">
                      ⌘K
                    </kbd>{' '}
                    Command Palette
                  </li>
                  <li>
                    <kbd className="rounded border border-[#e4e4e7] bg-white px-1.5 py-0.5 dark:border-[#27272a] dark:bg-[#18181b]">
                      ESC
                    </kbd>{' '}
                    Close Overlays
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-2 border-t border-[#e4e4e7] pt-5 font-mono text-[10px] text-[#71717a] sm:flex-row sm:items-center sm:justify-between dark:border-[#27272a]">
            <span>© {new Date().getFullYear()} TITANPULSE INTELLIGENCE. ALL RIGHTS RESERVED.</span>
            <span className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 beacon-emerald" aria-hidden="true" />
              <span className="font-bold text-[#0a0a0a] dark:text-white">
                {lastIngestion
                  ? `LAST ETL: ${lastIngestion.fetched_count} SIGNALS / ${lastIngestion.clustered_count} CLUSTERS (${lastIngestion.sources_active.length} SOURCES)`
                  : 'WIRE ENGINE OPERATIONAL'}
              </span>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
