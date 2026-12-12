'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { CeoLaunch, StartupValuation } from '@/lib/types';
import {
  Bookmark,
  ExternalLink,
  ArrowUpRight,
  Radio,
  Share2,
  Check,
  Search,
  SearchX,
  X,
  Layers,
} from 'lucide-react';
import { formatCurrency, formatRelativeTime, copyToClipboard } from '@/lib/format';
import { useRelativeNow } from '@/lib/hooks';

export type GridTabType = 'all' | 'launches' | 'ai_models' | 'valuations' | 'playbooks';
export type RegionFilter = 'all' | 'india' | 'global';

interface IntelligenceGridProps {
  launches: CeoLaunch[];
  valuations: StartupValuation[];
  activeTab: GridTabType;
  onTabChange: (tab: GridTabType) => void;
  onBookmarkLaunch: (launch: CeoLaunch) => void;
  onBookmarkValuation: (val: StartupValuation) => void;
  isLaunchBookmarked: (id: string) => boolean;
  isValuationBookmarked: (id: string) => boolean;
  onInspectPlaybook: (val: StartupValuation) => void;
  onInjectSimulatedDrop?: () => void;
  isSimulating?: boolean;
  highlightId?: string | null;
}

export const IntelligenceGrid: React.FC<IntelligenceGridProps> = ({
  launches,
  valuations,
  activeTab,
  onTabChange,
  onBookmarkLaunch,
  onBookmarkValuation,
  isLaunchBookmarked,
  isValuationBookmarked,
  onInspectPlaybook,
  onInjectSimulatedDrop,
  isSimulating = false,
  highlightId = null,
}) => {
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const now = useRelativeNow(30000);

  const matchesRegion = (region?: string) =>
    regionFilter === 'all'
      ? true
      : regionFilter === 'india'
        ? region === 'India' || region === 'Hybrid'
        : region === 'Global' || region === 'Hybrid' || !region;

  const matchesLaunchSearch = (launch: CeoLaunch) => {
    const q = searchQuery.toLowerCase();
    if (!q) return true;
    return (
      launch.headline.toLowerCase().includes(q) ||
      launch.executive_name.toLowerCase().includes(q) ||
      launch.company_name.toLowerCase().includes(q) ||
      launch.breakthrough_summary.toLowerCase().includes(q)
    );
  };

  const matchesValuationSearch = (val: StartupValuation) => {
    const q = searchQuery.toLowerCase();
    if (!q) return true;
    return (
      val.startup_name.toLowerCase().includes(q) ||
      val.sector.toLowerCase().includes(q) ||
      (val.city_hub && val.city_hub.toLowerCase().includes(q)) ||
      val.founder_profile.founder_name.toLowerCase().includes(q)
    );
  };

  const ceoDropsCount = useMemo(
    () => launches.filter((l) => (l.category || 'CEO Drop') === 'CEO Drop' || l.category === 'Funding').length,
    [launches]
  );

  const aiModelsCount = useMemo(
    () => launches.filter((l) => l.category === 'AI Model').length,
    [launches]
  );

  const filteredLaunches = useMemo(() => {
    return launches.filter((launch) => {
      if (!matchesRegion(launch.region)) return false;
      if (activeTab === 'ai_models' && launch.category !== 'AI Model') return false;
      if (
        activeTab === 'launches' &&
        launch.category !== 'CEO Drop' &&
        launch.category !== 'Funding' &&
        launch.category !== undefined
      ) {
        return false;
      }
      return matchesLaunchSearch(launch);
    });
  }, [launches, activeTab, regionFilter, searchQuery]);

  const filteredValuations = useMemo(
    () => valuations.filter((val) => matchesRegion(val.region) && matchesValuationSearch(val)),
    [valuations, regionFilter, searchQuery]
  );

  const filteredPlaybooks = useMemo(
    () =>
      valuations.filter(
        (val) =>
          val.tactical_playbook && matchesRegion(val.region) && matchesValuationSearch(val)
      ),
    [valuations, regionFilter, searchQuery]
  );

  const resetFilters = () => {
    setSearchQuery('');
    setRegionFilter('all');
    onTabChange('all');
  };

  useEffect(() => {
    if (!highlightId) return;
    if (!document.querySelector(`[data-card-id="${highlightId}"]`)) {
      setSearchQuery('');
      setRegionFilter('all');
      onTabChange('all');
    }
    const timer = setTimeout(() => {
      document
        .querySelector(`[data-card-id="${highlightId}"]`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
    return () => clearTimeout(timer);
  }, [highlightId, onTabChange]);

  const handleShare = async (id: string, text: string) => {
    const copiedOk = await copyToClipboard(`${text} — tracked via TitanPulse`);
    if (!copiedOk) return;
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const showLaunchesSection =
    activeTab === 'all' || activeTab === 'launches' || activeTab === 'ai_models';
  const showValuationsSection = activeTab === 'all' || activeTab === 'valuations';
  const showPlaybooksSection = activeTab === 'playbooks';

  const showEmptyState =
    (activeTab === 'all' && filteredLaunches.length === 0 && filteredValuations.length === 0) ||
    ((activeTab === 'launches' || activeTab === 'ai_models') && filteredLaunches.length === 0) ||
    (activeTab === 'valuations' && filteredValuations.length === 0) ||
    (activeTab === 'playbooks' && filteredPlaybooks.length === 0);

  const highlightClasses = (id: string) =>
    highlightId === id ? 'card-highlight ring-2 ring-[#0a0a0a] dark:ring-white' : '';

  const handleCardActivation = (e: React.KeyboardEvent, action: () => void) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      action();
    }
  };

  const tabButtonClass = (active: boolean) =>
    active
      ? 'bg-[#0a0a0a] text-white dark:bg-white dark:text-[#0a0a0a] shadow-sm'
      : 'text-[#52525b] hover:text-[#0a0a0a] hover:bg-[#f4f4f5] dark:text-zinc-400 dark:hover:text-white dark:hover:bg-[#18181b]';

  const tabCountClass = (active: boolean) =>
    active
      ? 'bg-white/20 text-white dark:bg-[#0a0a0a]/15 dark:text-[#0a0a0a]'
      : 'bg-[#f4f4f5] text-[#52525b] dark:bg-[#18181b] dark:text-zinc-400';

  return (
    <section id="intelligence-grid" className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Control Navigation Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#e4e4e7] pb-5 xl:flex-row xl:items-center dark:border-[#27272a]">
        {/* Primary Category Tabs: All | CEO Drops | AI Models | Valuations & Deals | Founder Playbooks */}
        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-xl border border-[#e4e4e7] bg-[#fafafa] p-1 font-mono text-xs dark:border-[#27272a] dark:bg-[#111113]">
          <button
            onClick={() => onTabChange('all')}
            aria-pressed={activeTab === 'all'}
            className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 font-semibold transition-all ${tabButtonClass(activeTab === 'all')}`}
          >
            <span>All</span>
            <span className={`rounded px-1.5 py-0.5 text-[10px] tabular-nums ${tabCountClass(activeTab === 'all')}`}>
              {launches.length + valuations.length}
            </span>
          </button>

          <button
            onClick={() => onTabChange('launches')}
            aria-pressed={activeTab === 'launches'}
            className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 font-semibold transition-all ${tabButtonClass(activeTab === 'launches')}`}
          >
            <span>CEO Drops</span>
            <span className={`rounded px-1.5 py-0.5 text-[10px] tabular-nums ${tabCountClass(activeTab === 'launches')}`}>
              {ceoDropsCount}
            </span>
          </button>

          <button
            onClick={() => onTabChange('ai_models')}
            aria-pressed={activeTab === 'ai_models'}
            className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 font-semibold transition-all ${tabButtonClass(activeTab === 'ai_models')}`}
          >
            <span>AI Models</span>
            <span className={`rounded px-1.5 py-0.5 text-[10px] tabular-nums ${tabCountClass(activeTab === 'ai_models')}`}>
              {aiModelsCount}
            </span>
          </button>

          <button
            onClick={() => onTabChange('valuations')}
            aria-pressed={activeTab === 'valuations'}
            className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 font-semibold transition-all ${tabButtonClass(activeTab === 'valuations')}`}
          >
            <span>Valuations &amp; Deals</span>
            <span className={`rounded px-1.5 py-0.5 text-[10px] tabular-nums ${tabCountClass(activeTab === 'valuations')}`}>
              {valuations.length}
            </span>
          </button>

          <button
            onClick={() => onTabChange('playbooks')}
            aria-pressed={activeTab === 'playbooks'}
            className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 font-semibold transition-all ${tabButtonClass(activeTab === 'playbooks')}`}
          >
            <span>Founder Playbooks</span>
            <span className={`rounded px-1.5 py-0.5 text-[10px] tabular-nums ${tabCountClass(activeTab === 'playbooks')}`}>
              {valuations.filter((v) => v.tactical_playbook).length}
            </span>
          </button>
        </div>

        {/* Search, Dual-Lens Region Toggle & Live Sync */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full max-w-xs flex-1 sm:w-48 sm:flex-none">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717a]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter wire..."
              aria-label="Filter intelligence feed"
              className="w-full rounded-xl border border-[#e4e4e7] bg-white py-2 pl-9 pr-8 font-mono text-xs text-[#0a0a0a] placeholder-[#71717a] transition-colors focus:border-[#0a0a0a] focus:outline-none dark:border-[#27272a] dark:bg-[#111113] dark:text-white dark:placeholder-zinc-500 dark:focus:border-white"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                aria-label="Clear feed filter"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#71717a] hover:text-[#0a0a0a] dark:hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Dual-Lens Region Toggle: All | India Startups | Global Tech & AI */}
          <div className="flex items-center rounded-xl border border-[#e4e4e7] bg-[#fafafa] p-1 font-mono text-xs dark:border-[#27272a] dark:bg-[#111113]">
            <button
              onClick={() => setRegionFilter('all')}
              aria-pressed={regionFilter === 'all'}
              className={`rounded-lg px-2.5 py-1.5 font-medium transition-all ${
                regionFilter === 'all'
                  ? 'bg-[#0a0a0a] text-white dark:bg-white dark:text-[#0a0a0a]'
                  : 'text-[#52525b] hover:text-[#0a0a0a] dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setRegionFilter('india')}
              aria-pressed={regionFilter === 'india'}
              className={`rounded-lg px-2.5 py-1.5 font-medium transition-all ${
                regionFilter === 'india'
                  ? 'bg-[#0a0a0a] text-white dark:bg-white dark:text-[#0a0a0a]'
                  : 'text-[#52525b] hover:text-[#0a0a0a] dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              India Startups
            </button>
            <button
              onClick={() => setRegionFilter('global')}
              aria-pressed={regionFilter === 'global'}
              className={`rounded-lg px-2.5 py-1.5 font-medium transition-all ${
                regionFilter === 'global'
                  ? 'bg-[#0a0a0a] text-white dark:bg-white dark:text-[#0a0a0a]'
                  : 'text-[#52525b] hover:text-[#0a0a0a] dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              Global Tech &amp; AI
            </button>
          </div>

          {onInjectSimulatedDrop && (
            <button
              onClick={onInjectSimulatedDrop}
              disabled={isSimulating}
              className="flex items-center gap-2 rounded-xl border border-[#e4e4e7] bg-white px-3.5 py-2 font-mono text-xs font-semibold text-[#0a0a0a] transition-colors hover:border-[#0a0a0a] hover:bg-[#f4f4f5] disabled:opacity-50 dark:border-[#27272a] dark:bg-[#111113] dark:text-white dark:hover:border-white/50 dark:hover:bg-[#18181b]"
              title="Trigger live multi-source ETL ingestion"
              aria-label="Sync live intelligence now"
            >
              <Radio
                className={`h-3.5 w-3.5 text-emerald-500 ${isSimulating ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isSimulating ? 'Syncing...' : 'Sync Live Now'}</span>
            </button>
          )}
        </div>
      </div>

      {/* High-Contrast Bento Grid */}
      <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {/* Render CEO Drops / AI Models / Ingested Clusters */}
        {showLaunchesSection &&
          filteredLaunches.map((launch, idx) => {
            const bookmarked = isLaunchBookmarked(launch.id);
            const openDispatch = () => window.open(launch.source_url, '_blank', 'noopener,noreferrer');
            // Alternating duo-tone spotlight contrast for breaking / high-impact items
            const isContrastSurface = idx === 0 && launch.is_breaking;

            return (
              <article
                key={launch.id}
                data-card-id={launch.id}
                role="button"
                tabIndex={0}
                aria-label={`${launch.executive_name} / ${launch.company_name} — open source dispatch`}
                onClick={openDispatch}
                onKeyDown={(e) => handleCardActivation(e, openDispatch)}
                style={{ '--enter-delay': `${Math.min(idx, 8) * 40}ms` } as React.CSSProperties}
                className={`card-terminal card-enter group relative flex cursor-pointer flex-col justify-between overflow-hidden p-6 ${
                  isContrastSurface
                    ? '!border-[#0a0a0a] !bg-[#0a0a0a] !text-white dark:!border-white dark:!bg-white dark:!text-[#0a0a0a]'
                    : ''
                } ${highlightClasses(launch.id)}`}
              >
                <div>
                  {/* Top Bar */}
                  <div className="mb-3.5 flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${
                          isContrastSurface
                            ? 'bg-white text-[#0a0a0a] dark:bg-[#0a0a0a] dark:text-white'
                            : launch.is_breaking
                              ? 'bg-[#0a0a0a] text-white dark:bg-white dark:text-[#0a0a0a]'
                              : 'border border-[#e4e4e7] bg-[#fafafa] text-[#0a0a0a] dark:border-[#27272a] dark:bg-[#18181b] dark:text-zinc-200'
                        }`}
                      >
                        {launch.is_breaking && (
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        )}
                        {launch.is_breaking
                          ? `LIVE • ${now === null ? 'NOW' : formatRelativeTime(launch.published_at, now)}`
                          : launch.category || 'CEO DROP'}
                      </span>

                      {launch.region && (
                        <span
                          className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium ${
                            isContrastSurface
                              ? 'border-white/25 text-zinc-200 dark:border-[#0a0a0a]/25 dark:text-zinc-700'
                              : 'border-[#e4e4e7] text-[#71717a] dark:border-[#27272a] dark:text-zinc-400'
                          }`}
                        >
                          {launch.region}
                        </span>
                      )}

                      {launch.cluster_size && launch.cluster_size > 1 && (
                        <span
                          className={`inline-flex items-center gap-1 font-mono text-[10px] ${
                            isContrastSurface
                              ? 'text-zinc-300 dark:text-zinc-600'
                              : 'text-[#71717a] dark:text-zinc-400'
                          }`}
                        >
                          <Layers className="h-3 w-3" /> {launch.cluster_size}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleShare(launch.id, launch.headline);
                        }}
                        className={`rounded-md border p-1.5 transition-colors ${
                          isContrastSurface
                            ? 'border-white/20 bg-white/10 text-white hover:bg-white/20 dark:border-[#0a0a0a]/20 dark:bg-[#0a0a0a]/10 dark:text-[#0a0a0a]'
                            : 'border-[#e4e4e7] bg-white text-[#52525b] hover:border-[#0a0a0a] hover:text-[#0a0a0a] dark:border-[#27272a] dark:bg-[#18181b] dark:text-zinc-400 dark:hover:border-white/50 dark:hover:text-white'
                        }`}
                        title="Share Wire"
                        aria-label="Copy share link for this wire"
                      >
                        {copiedId === launch.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                        ) : (
                          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onBookmarkLaunch(launch);
                        }}
                        className={`rounded-md border p-1.5 transition-colors ${
                          bookmarked
                            ? isContrastSurface
                              ? 'border-white bg-white text-[#0a0a0a] dark:border-[#0a0a0a] dark:bg-[#0a0a0a] dark:text-white'
                              : 'border-[#0a0a0a] bg-[#0a0a0a] text-white dark:border-white dark:bg-white dark:text-[#0a0a0a]'
                            : isContrastSurface
                              ? 'border-white/20 bg-white/10 text-white hover:bg-white/20 dark:border-[#0a0a0a]/20 dark:bg-[#0a0a0a]/10 dark:text-[#0a0a0a]'
                              : 'border-[#e4e4e7] bg-white text-[#52525b] hover:border-[#0a0a0a] hover:text-[#0a0a0a] dark:border-[#27272a] dark:bg-[#18181b] dark:text-zinc-400 dark:hover:border-white/50 dark:hover:text-white'
                        }`}
                        title={bookmarked ? 'Saved in Vault' : 'Save to Vault'}
                        aria-label={bookmarked ? 'Remove from Founder Vault' : 'Save to Founder Vault'}
                      >
                        <Bookmark
                          className={`h-3.5 w-3.5 ${bookmarked ? 'fill-current' : ''}`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>

                  {/* Executive Name & Company */}
                  <div className="mb-1.5 flex items-center justify-between font-mono text-[11px]">
                    <span
                      className={`font-bold uppercase tracking-tight ${
                        isContrastSurface
                          ? 'text-zinc-200 dark:text-zinc-700'
                          : 'text-[#52525b] dark:text-zinc-300'
                      }`}
                    >
                      {launch.executive_name} <span className="opacity-50">/</span> {launch.company_name}
                    </span>
                    {!launch.is_breaking && (
                      <span className="text-[#71717a] tabular-nums dark:text-zinc-400">
                        {now === null ? '—' : formatRelativeTime(launch.published_at, now)}
                      </span>
                    )}
                  </div>

                  {/* Headline */}
                  <h3
                    className={`font-display mb-2.5 text-base font-bold leading-snug group-hover:underline ${
                      isContrastSurface ? 'text-white dark:text-[#0a0a0a]' : 'text-[#0a0a0a] dark:text-white'
                    }`}
                  >
                    {launch.headline}
                  </h3>

                  {/* Summary / TL;DR */}
                  <p
                    className={`mb-4 line-clamp-3 text-xs leading-relaxed ${
                      isContrastSurface
                        ? 'text-zinc-300 dark:text-zinc-700'
                        : 'text-[#52525b] dark:text-zinc-400'
                    }`}
                  >
                    {launch.breakthrough_summary}
                  </p>

                  {/* Tabular Spec Sheet */}
                  <div className="mb-4 grid grid-cols-2 gap-2 font-mono text-[11px]">
                    {launch.key_specs.slice(0, 4).map((spec, sIdx) => (
                      <div
                        key={sIdx}
                        className={`rounded-lg border p-2.5 text-left ${
                          isContrastSurface
                            ? 'border-white/15 bg-white/5 dark:border-[#0a0a0a]/15 dark:bg-[#0a0a0a]/5'
                            : 'border-[#e4e4e7] bg-[#fafafa] dark:border-[#27272a] dark:bg-[#18181b]/70'
                        }`}
                      >
                        <span
                          className={`block text-[9px] font-medium uppercase ${
                            isContrastSurface
                              ? 'text-zinc-400 dark:text-zinc-600'
                              : 'text-[#71717a] dark:text-zinc-400'
                          }`}
                        >
                          {spec.label}
                        </span>
                        <span
                          className={`mt-0.5 block truncate font-bold tabular-nums ${
                            isContrastSurface ? 'text-white dark:text-[#0a0a0a]' : 'text-[#0a0a0a] dark:text-white'
                          }`}
                        >
                          {spec.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Market Shockwave Footer */}
                <div
                  className={`mt-2 flex items-center justify-between border-t pt-3.5 font-mono text-xs ${
                    isContrastSurface
                      ? 'border-white/15 text-zinc-300 dark:border-[#0a0a0a]/15 dark:text-zinc-700'
                      : 'border-[#e4e4e7] text-[#71717a] dark:border-[#27272a] dark:text-zinc-400'
                  }`}
                >
                  <span className="max-w-[205px] truncate" title={launch.market_impact}>
                    {launch.market_impact}
                  </span>
                  <a
                    href={launch.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className={`flex items-center gap-1 font-bold hover:underline ${
                      isContrastSurface ? 'text-white dark:text-[#0a0a0a]' : 'text-[#0a0a0a] dark:text-white'
                    }`}
                  >
                    Wire <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </article>
            );
          })}

        {/* Render Startup Valuations */}
        {showValuationsSection &&
          filteredValuations.map((val, idx) => {
            const bookmarked = isValuationBookmarked(val.id);
            const openTeardown = val.tactical_playbook ? () => onInspectPlaybook(val) : null;
            const enterDelay = (activeTab === 'all' ? filteredLaunches.length : 0) + idx;

            return (
              <article
                key={val.id}
                data-card-id={val.id}
                role={openTeardown ? 'button' : undefined}
                tabIndex={openTeardown ? 0 : undefined}
                aria-label={openTeardown ? `Open growth teardown for ${val.startup_name}` : undefined}
                onClick={openTeardown ?? undefined}
                onKeyDown={
                  openTeardown ? (e) => handleCardActivation(e, openTeardown) : undefined
                }
                style={{ '--enter-delay': `${Math.min(enterDelay, 8) * 40}ms` } as React.CSSProperties}
                className={`card-terminal card-enter group relative flex flex-col justify-between overflow-hidden p-6 ${openTeardown ? 'cursor-pointer' : ''} ${highlightClasses(val.id)}`}
              >
                <div>
                  <div className="mb-3.5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-[#0a0a0a] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white dark:bg-white dark:text-[#0a0a0a]">
                        {val.region} // {val.stage}
                      </span>
                      <span className="font-mono text-[11px] font-medium text-[#71717a] dark:text-zinc-400">
                        {val.city_hub}
                      </span>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onBookmarkValuation(val);
                      }}
                      className={`rounded-md border p-1.5 transition-colors ${
                        bookmarked
                          ? 'border-[#0a0a0a] bg-[#0a0a0a] text-white dark:border-white dark:bg-white dark:text-[#0a0a0a]'
                          : 'border-[#e4e4e7] bg-white text-[#52525b] hover:border-[#0a0a0a] hover:text-[#0a0a0a] dark:border-[#27272a] dark:bg-[#18181b] dark:text-zinc-400 dark:hover:border-white/50 dark:hover:text-white'
                      }`}
                      title="Save Valuation Comp"
                      aria-label={bookmarked ? 'Remove from Founder Vault' : 'Save to Founder Vault'}
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${bookmarked ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <div className="mb-1 flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-bold tracking-tight text-[#0a0a0a] group-hover:underline dark:text-white">
                      {val.startup_name}
                    </h3>
                    <span className="font-mono text-lg font-bold text-[#0a0a0a] tabular-nums dark:text-white">
                      {formatCurrency(val.valuation_usd)}
                    </span>
                  </div>

                  <div className="mb-4 flex flex-wrap items-center gap-2 font-mono text-xs text-[#71717a] dark:text-zinc-400">
                    <span>{val.sector}</span>
                    <span>•</span>
                    <span className="font-semibold text-[#0a0a0a] dark:text-white">
                      {val.implied_multiple || val.stage}
                    </span>
                  </div>

                  <div className="mb-4 rounded-xl border border-[#e4e4e7] bg-[#fafafa] p-3.5 font-mono text-xs dark:border-[#27272a] dark:bg-[#18181b]/70">
                    <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-[#71717a] dark:text-zinc-400">
                      Founder Profile
                    </div>
                    <div className="font-bold text-[#0a0a0a] dark:text-white">
                      {val.founder_profile.founder_name}{' '}
                      <span className="font-normal text-[#71717a]">({val.founder_profile.age_bracket})</span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#52525b] dark:text-zinc-400">
                      {val.founder_profile.background}
                      {val.founder_profile.alma_mater ? ` • ${val.founder_profile.alma_mater}` : ''}
                    </div>
                  </div>

                  <div className="mb-4">
                    <div className="mb-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#71717a] dark:text-zinc-400">
                      Lead Syndicate
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {val.lead_investors.map((inv, iIdx) => (
                        <span
                          key={iIdx}
                          className="rounded-md border border-[#e4e4e7] bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-[#0a0a0a] dark:border-[#27272a] dark:bg-[#0a0a0a] dark:text-zinc-200"
                        >
                          {inv}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between border-t border-[#e4e4e7] pt-3.5 font-mono text-xs text-[#71717a] dark:border-[#27272a] dark:text-zinc-400">
                  <span className="tabular-nums">Raised: {formatCurrency(val.amount_raised_usd)}</span>
                  {val.tactical_playbook ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onInspectPlaybook(val);
                      }}
                      className="flex items-center gap-1 font-bold text-[#0a0a0a] hover:underline dark:text-white"
                    >
                      Growth Teardown <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : val.source_url ? (
                    <a
                      href={val.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-1 font-bold text-[#0a0a0a] hover:underline dark:text-white"
                    >
                      Deal Source <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  ) : null}
                </div>
              </article>
            );
          })}

        {/* Render Founder Playbooks */}
        {showPlaybooksSection &&
          filteredPlaybooks.map((val, idx) => {
            const pb = val.tactical_playbook!;
            const bookmarked = isValuationBookmarked(val.id);
            const openTeardown = () => onInspectPlaybook(val);

            return (
              <article
                key={`pb-${val.id}`}
                data-card-id={val.id}
                role="button"
                tabIndex={0}
                aria-label={`Open growth teardown for ${val.startup_name}`}
                onClick={openTeardown}
                onKeyDown={(e) => handleCardActivation(e, openTeardown)}
                style={{ '--enter-delay': `${Math.min(idx, 8) * 40}ms` } as React.CSSProperties}
                className={`card-terminal card-enter group relative flex cursor-pointer flex-col justify-between overflow-hidden p-6 ${highlightClasses(val.id)}`}
              >
                <div>
                  <div className="mb-3.5 flex items-center justify-between">
                    <span className="rounded-md bg-[#0a0a0a] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white dark:bg-white dark:text-[#0a0a0a]">
                      PLAYBOOK • AGE {val.founder_profile.age_bracket}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onBookmarkValuation(val);
                      }}
                      className={`rounded-md border p-1.5 transition-colors ${
                        bookmarked
                          ? 'border-[#0a0a0a] bg-[#0a0a0a] text-white dark:border-white dark:bg-white dark:text-[#0a0a0a]'
                          : 'border-[#e4e4e7] bg-white text-[#52525b] hover:border-[#0a0a0a] dark:border-[#27272a] dark:bg-[#18181b] dark:text-zinc-400 dark:hover:border-white/50'
                      }`}
                      title={bookmarked ? 'Saved in Vault' : 'Save to Vault'}
                      aria-label={bookmarked ? 'Remove from Founder Vault' : 'Save to Founder Vault'}
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${bookmarked ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <h3 className="font-display mb-1 text-lg font-bold text-[#0a0a0a] group-hover:underline dark:text-white">
                    {val.startup_name}
                  </h3>
                  <p className="mb-4 font-mono text-xs text-[#71717a] dark:text-zinc-400">
                    Founder: {val.founder_profile.founder_name} • {val.city_hub}
                  </p>

                  <div className="mb-4 rounded-r-xl border-l-2 border-[#0a0a0a] bg-[#fafafa] p-3.5 text-xs leading-relaxed text-[#52525b] dark:border-white dark:bg-[#18181b]/70 dark:text-zinc-300">
                    <span className="mb-1 block font-mono text-[10px] font-bold uppercase text-[#0a0a0a] dark:text-white">
                      First 100 Users Wedge
                    </span>
                    &quot;{pb.early_wedge}&quot;
                  </div>

                  <div className="mb-4">
                    <div className="mb-2 font-mono text-[10px] font-medium uppercase tracking-wider text-[#71717a] dark:text-zinc-400">
                      Production Tech Stack
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {pb.tech_stack.map((t, tIdx) => (
                        <span
                          key={tIdx}
                          className="rounded-md border border-[#e4e4e7] bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-[#0a0a0a] dark:border-[#27272a] dark:bg-[#0a0a0a] dark:text-zinc-200"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[#e4e4e7] pt-3.5 font-mono text-xs text-[#71717a] dark:border-[#27272a] dark:text-zinc-400">
                  <span className="font-semibold text-[#0a0a0a] dark:text-white">
                    {pb.burn_rate_runway.split('•')[0]}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onInspectPlaybook(val);
                    }}
                    className="flex items-center gap-1 font-bold text-[#0a0a0a] hover:underline dark:text-white"
                  >
                    Inspect Full Teardown <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}

        {showEmptyState && (
          <div className="col-span-full flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#d4d4d8] bg-[#fafafa] px-6 py-16 text-center dark:border-[#27272a] dark:bg-[#111113]">
            <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#e4e4e7] bg-white dark:border-[#27272a] dark:bg-[#18181b]">
              <SearchX className="h-5 w-5 text-[#71717a]" aria-hidden="true" />
            </span>
            <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-[#0a0a0a] dark:text-white">
              NO SIGNALS MATCH YOUR FILTERS
            </h3>
            <p className="mt-2 max-w-sm text-xs leading-relaxed text-[#71717a] dark:text-zinc-400">
              Try a different query, widen the regional lens, or reset the scope to re-scan the
              full intelligence wire.
            </p>
            <button
              onClick={resetFilters}
              className="mt-6 rounded-xl bg-[#0a0a0a] px-4 py-2 font-mono text-xs font-bold text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-[#0a0a0a]"
            >
              RESET ALL FILTERS
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
