'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Search, Command, Bookmark, ChevronRight, Sun, Moon, RefreshCw } from 'lucide-react';
import { CeoLaunch, StartupValuation, ExecutiveTickerItem } from '@/lib/types';
import { EXECUTIVE_TICKER_DATA } from '@/lib/initialData';
import { formatCurrency } from '@/lib/format';
import { useLockBodyScroll } from '@/lib/hooks';
import { useTheme } from '@/components/ThemeProvider';

type ConnectionState = 'connecting' | 'live' | 'reconnecting' | 'offline';

interface PaletteItem {
  id: string;
  kind: 'launch' | 'valuation' | 'playbook';
  label: string;
  category: string;
  tag: string;
}

interface ExecutiveTopBarProps {
  launches?: CeoLaunch[];
  valuations?: StartupValuation[];
  connectionStatus?: ConnectionState;
  transportLabel?: string;
  onSearchSelect?: (item: { kind: PaletteItem['kind']; id: string; label: string }) => void;
  onOpenVault?: () => void;
  vaultCount?: number;
  onTriggerLiveIngest?: () => void;
  isIngesting?: boolean;
}

const STATUS_CONFIG: Record<
  ConnectionState,
  { label: string; dotClass: string; ping: boolean }
> = {
  connecting: {
    label: 'SYNCING',
    dotClass: 'bg-amber-500',
    ping: true,
  },
  live: {
    label: 'LIVE',
    dotClass: 'bg-emerald-500',
    ping: true,
  },
  reconnecting: {
    label: 'RECONNECTING',
    dotClass: 'bg-amber-500',
    ping: true,
  },
  offline: {
    label: 'LOCAL WIRE',
    dotClass: 'bg-zinc-500',
    ping: false,
  },
};

const SCOPES: Array<{ chip: string; query: string }> = [
  { chip: 'CEO Drops', query: 'CEO Drop' },
  { chip: 'AI Models', query: 'AI Model' },
  { chip: 'Valuations', query: 'Valuation Comp' },
  { chip: 'India Hubs', query: 'India' },
  { chip: 'Playbooks', query: 'Founder Playbook' },
];

export const ExecutiveTopBar: React.FC<ExecutiveTopBarProps> = ({
  launches = [],
  valuations = [],
  connectionStatus = 'live',
  transportLabel = 'SSE',
  onSearchSelect,
  onOpenVault,
  vaultCount = 0,
  onTriggerLiveIngest,
  isIngesting = false,
}) => {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const { theme, toggleTheme, mounted } = useTheme();

  useLockBodyScroll(isSearchOpen);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
      if (e.key === 'Escape' && isSearchOpen) {
        setIsSearchOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSearchOpen]);

  // Dynamic marquee ticker built from live launches + valuations + benchmark items
  const liveTickerItems = useMemo<ExecutiveTickerItem[]>(() => {
    const launchTicks: ExecutiveTickerItem[] = launches.slice(0, 4).map((l) => ({
      id: `tick-l-${l.id}`,
      type: l.category === 'AI Model' ? 'ai_model' : 'ceo_status',
      label: `${l.executive_name.toUpperCase()} // ${l.company_name.toUpperCase()}`,
      value: l.key_specs[0]?.value || l.category || 'LIVE DROP',
      delta: l.is_breaking ? 'BREAKING' : (l.category || 'WIRE').toUpperCase(),
      is_positive: true,
    }));

    const valTicks: ExecutiveTickerItem[] = valuations.slice(0, 3).map((v) => ({
      id: `tick-v-${v.id}`,
      type: v.region === 'India' ? 'india_deal' : 'macro_alert',
      label: v.startup_name.toUpperCase(),
      value: `${formatCurrency(v.valuation_usd)} VAL`,
      delta: v.stage.toUpperCase(),
      is_positive: true,
    }));

    return [...launchTicks, ...valTicks, ...EXECUTIVE_TICKER_DATA.slice(0, 3)];
  }, [launches, valuations]);

  // Command palette built from LIVE state
  const paletteItems = useMemo<PaletteItem[]>(() => {
    const launchItems: PaletteItem[] = launches.map((launch) => ({
      id: launch.id,
      kind: 'launch',
      label: launch.headline,
      category: launch.category || 'CEO Drop',
      tag: `${launch.executive_name} • ${launch.company_name} • ${launch.region || 'Global'}`,
    }));

    const valuationItems: PaletteItem[] = valuations.map((val) => ({
      id: val.id,
      kind: val.tactical_playbook ? 'playbook' : 'valuation',
      label: `${val.startup_name} — ${formatCurrency(val.valuation_usd)} ${val.stage}`,
      category: val.tactical_playbook
        ? 'Founder Playbook'
        : val.region === 'India'
          ? 'India Deal'
          : 'Valuation Comp',
      tag: `${val.sector} • ${val.city_hub ?? val.region}`,
    }));

    return [...launchItems, ...valuationItems];
  }, [launches, valuations]);

  const results = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return paletteItems.slice(0, 10);
    return paletteItems
      .filter((item) => `${item.label} ${item.tag} ${item.category}`.toLowerCase().includes(q))
      .slice(0, 14);
  }, [paletteItems, searchQuery]);

  useEffect(() => {
    setActiveIndex(0);
  }, [searchQuery, isSearchOpen]);

  useEffect(() => {
    const activeEl = listRef.current?.querySelector(`[data-index="${activeIndex}"]`);
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, isSearchOpen]);

  const selectItem = (item: PaletteItem) => {
    onSearchSelect?.({ kind: item.kind, id: item.id, label: item.label });
    setIsSearchOpen(false);
  };

  const handlePaletteKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, Math.max(results.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const item = results[activeIndex];
      if (item) selectItem(item);
    }
  };

  const status = STATUS_CONFIG[connectionStatus];

  return (
    <>
      {/* Top Executive Marquee Ticker */}
      <div className="relative z-40 flex w-full select-none items-center overflow-hidden border-b border-[#e4e4e7] bg-[#fafafa] py-1.5 dark:border-[#27272a] dark:bg-[#0a0a0a]">
        <div className="z-10 flex flex-shrink-0 items-center gap-2 border-r border-[#e4e4e7] bg-[#fafafa] py-0.5 pl-4 pr-3 dark:border-[#27272a] dark:bg-[#0a0a0a]">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#0a0a0a] dark:text-white">
            LIVE WIRE
          </span>
        </div>

        <div className="mask-linear-fade relative w-full overflow-hidden" aria-hidden="true">
          <div className="animate-ticker flex items-center gap-3 whitespace-nowrap pl-3">
            {[...liveTickerItems, ...liveTickerItems].map((ticker, idx) => (
              <div
                key={`${ticker.id}-${idx}`}
                className="inline-flex items-center gap-2 rounded-md border border-[#e4e4e7] bg-white px-2.5 py-1 font-mono text-[11px] text-[#52525b] transition-colors hover:border-[#0a0a0a]/30 dark:border-[#27272a] dark:bg-[#121214] dark:text-zinc-300 dark:hover:border-white/30"
              >
                <span className="text-[10px] font-medium uppercase tracking-wide text-[#71717a] dark:text-zinc-400">
                  {ticker.label}
                </span>
                <span className="text-[#d4d4d8] dark:text-zinc-700">/</span>
                <span className="font-semibold tracking-tight text-[#0a0a0a] tabular-nums dark:text-white">
                  {ticker.value}
                </span>
                {ticker.delta && (
                  <span className="rounded bg-[#0a0a0a] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white tabular-nums dark:bg-white dark:text-[#0a0a0a]">
                    {ticker.delta}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
        <span className="sr-only">
          Live market ticker: breaking CEO launches, AI models, and startup valuations.
        </span>
      </div>

      {/* Main Sticky Monochrome Executive Header */}
      <header className="sticky top-0 z-30 w-full border-b border-[#e4e4e7] bg-white/90 backdrop-blur-xl transition-colors dark:border-[#27272a] dark:bg-[#0a0a0a]/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Brand Identity */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#0a0a0a] bg-[#0a0a0a] text-white dark:border-white/20 dark:bg-white dark:text-[#0a0a0a]">
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-base font-bold tracking-tight text-[#0a0a0a] dark:text-white">
                  TITANPULSE
                </span>
                <span className="rounded border border-[#e4e4e7] bg-[#f4f4f5] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0a0a0a] dark:border-[#27272a] dark:bg-[#18181b] dark:text-white">
                  TERMINAL
                </span>
              </div>
              <span className="hidden font-mono text-[10px] tracking-wider text-[#71717a] sm:block dark:text-zinc-400">
                Executive Tech &amp; Startup Intelligence
              </span>
            </div>
          </div>

          {/* Global ⌘K Command Palette Trigger */}
          <div className="hidden max-w-md flex-1 md:block">
            <button
              onClick={() => setIsSearchOpen(true)}
              className="group flex w-full items-center justify-between rounded-lg border border-[#e4e4e7] bg-[#fafafa] px-3.5 py-2 font-sans text-xs text-[#71717a] transition-colors hover:border-[#0a0a0a]/40 hover:bg-[#f4f4f5] hover:text-[#0a0a0a] dark:border-[#27272a] dark:bg-[#111113] dark:text-zinc-400 dark:hover:border-white/30 dark:hover:bg-[#18181b] dark:hover:text-white"
              aria-label="Open command palette search"
            >
              <span className="flex items-center gap-2.5">
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Search CEO drops, AI models, valuations...</span>
              </span>
              <kbd className="flex items-center gap-1 rounded border border-[#e4e4e7] bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#0a0a0a] dark:border-[#27272a] dark:bg-[#0a0a0a] dark:text-zinc-300">
                <Command className="h-3 w-3" aria-hidden="true" /> K
              </kbd>
            </button>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-2">
            {/* Live Telemetry Pill */}
            <div
              className="hidden items-center gap-2 rounded-lg border border-[#e4e4e7] bg-[#fafafa] px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[#0a0a0a] lg:flex dark:border-[#27272a] dark:bg-[#111113] dark:text-white"
              role="status"
              title={`Real-time wire status (${transportLabel})`}
            >
              {status.ping ? (
                <span className="relative flex h-2 w-2">
                  <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${status.dotClass}`} />
                  <span className={`relative inline-flex h-2 w-2 rounded-full ${status.dotClass}`} />
                </span>
              ) : (
                <span className={`inline-flex h-2 w-2 rounded-full ${status.dotClass}`} />
              )}
              <span>{status.label}</span>
              <span className="text-[10px] font-normal text-[#71717a] dark:text-zinc-400">
                {transportLabel}
              </span>
            </div>

            {/* Live Pipeline Sync Button */}
            {onTriggerLiveIngest && (
              <button
                onClick={onTriggerLiveIngest}
                disabled={isIngesting}
                title="Pull fresh live intelligence from X, HN, Reddit & Labs"
                aria-label="Sync live multi-source intelligence"
                className="hidden items-center gap-1.5 rounded-lg border border-[#e4e4e7] bg-white px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[#0a0a0a] transition-colors hover:border-[#0a0a0a] hover:bg-[#f4f4f5] disabled:opacity-50 sm:flex dark:border-[#27272a] dark:bg-[#111113] dark:text-white dark:hover:border-white/50 dark:hover:bg-[#18181b]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isIngesting ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>{isIngesting ? 'SYNCING' : 'SYNC WIRE'}</span>
              </button>
            )}

            {/* Mobile Search Icon */}
            <button
              onClick={() => setIsSearchOpen(true)}
              className="rounded-lg border border-[#e4e4e7] bg-white p-2 text-[#52525b] hover:text-[#0a0a0a] md:hidden dark:border-[#27272a] dark:bg-[#111113] dark:text-zinc-400 dark:hover:text-white"
              aria-label="Open command palette search"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>

            {/* White Mode ↔ Black Mode Theme Switcher */}
            <button
              onClick={toggleTheme}
              aria-label={mounted && theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              title={mounted && theme === 'dark' ? 'Switch to Crisp White Mode' : 'Switch to Obsidian Black Mode'}
              className="flex items-center gap-1.5 rounded-lg border border-[#e4e4e7] bg-white px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[#0a0a0a] transition-colors hover:border-[#0a0a0a] hover:bg-[#f4f4f5] dark:border-[#27272a] dark:bg-[#111113] dark:text-white dark:hover:border-white/50 dark:hover:bg-[#18181b]"
            >
              {mounted && theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">WHITE</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">BLACK</span>
                </>
              )}
            </button>

            {/* Founder Vault Trigger */}
            <button
              onClick={onOpenVault}
              className="flex items-center gap-2 rounded-lg bg-[#0a0a0a] px-3 py-1.5 font-mono text-xs font-semibold text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-[#0a0a0a]"
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              <span>VAULT</span>
              {vaultCount > 0 && (
                <span className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-bold tabular-nums dark:bg-[#0a0a0a]/15">
                  {vaultCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Monochrome Command Palette Modal (⌘K) */}
      {isSearchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-20 backdrop-blur-sm animate-in fade-in"
          onClick={() => setIsSearchOpen(false)}
          role="presentation"
        >
          <div
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#e4e4e7] bg-white text-[#0a0a0a] shadow-2xl animate-in zoom-in-95 dark:border-[#27272a] dark:bg-[#111113] dark:text-white"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Executive command palette"
          >
            {/* Search Input Bar */}
            <div className="flex items-center border-b border-[#e4e4e7] bg-[#fafafa] px-4 py-3.5 dark:border-[#27272a] dark:bg-[#0a0a0a]">
              <Search className="mr-3 h-4 w-4 text-[#0a0a0a] dark:text-white" aria-hidden="true" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handlePaletteKeyDown}
                role="combobox"
                aria-expanded="true"
                aria-controls="command-palette-results"
                aria-activedescendant={results[activeIndex] ? `palette-option-${activeIndex}` : undefined}
                aria-label="Search CEO drops, AI models, valuations, and playbooks"
                placeholder="Search executives, AI models, startups, or hubs..."
                className="w-full bg-transparent font-sans text-sm text-[#0a0a0a] placeholder-[#71717a] focus:outline-none dark:text-white dark:placeholder-zinc-500"
              />
              <button
                onClick={() => setIsSearchOpen(false)}
                className="p-1 text-[#71717a] hover:text-[#0a0a0a] dark:hover:text-white"
                aria-label="Close command palette"
              >
                <kbd className="rounded border border-[#e4e4e7] bg-white px-1.5 py-0.5 font-mono text-[10px] dark:border-[#27272a] dark:bg-[#18181b]">
                  ESC
                </kbd>
              </button>
            </div>

            {/* Quick Filter Scopes */}
            <div className="flex flex-wrap items-center gap-2 border-b border-[#e4e4e7] bg-[#fafafa] px-4 py-2 font-mono text-[10px] dark:border-[#27272a] dark:bg-[#0a0a0a]">
              <span className="font-semibold uppercase text-[#71717a]">Scopes:</span>
              {SCOPES.map((scope) => (
                <button
                  key={scope.chip}
                  onClick={() => setSearchQuery(scope.query)}
                  className="rounded border border-[#e4e4e7] bg-white px-2 py-0.5 font-medium text-[#0a0a0a] transition-colors hover:bg-[#0a0a0a] hover:text-white dark:border-[#27272a] dark:bg-[#18181b] dark:text-zinc-200 dark:hover:bg-white dark:hover:text-[#0a0a0a]"
                >
                  {scope.chip}
                </button>
              ))}
            </div>

            {/* Results List */}
            <div
              ref={listRef}
              id="command-palette-results"
              role="listbox"
              aria-label="Intelligence results"
              className="max-h-80 space-y-1 overflow-y-auto p-2"
            >
              {results.length === 0 ? (
                <div className="py-8 text-center font-mono text-xs text-[#71717a]">
                  No dossiers matching &quot;{searchQuery}&quot;. Try &quot;Jensen&quot;, &quot;Sarvam&quot;, &quot;Cursor&quot;, or &quot;OpenAI&quot;.
                </div>
              ) : (
                results.map((item, idx) => (
                  <button
                    key={item.id}
                    id={`palette-option-${idx}`}
                    data-index={idx}
                    role="option"
                    aria-selected={idx === activeIndex}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => selectItem(item)}
                    className={`group flex w-full items-center justify-between rounded-lg border p-3 text-left transition-colors ${
                      idx === activeIndex
                        ? 'border-[#0a0a0a]/20 bg-[#f4f4f5] dark:border-white/20 dark:bg-[#18181b]'
                        : 'border-transparent hover:bg-[#f4f4f5] dark:hover:bg-[#18181b]'
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-semibold text-[#0a0a0a] dark:text-white">
                        {item.label}
                      </span>
                      <span className="mt-0.5 flex items-center gap-2 font-mono text-[10px] text-[#71717a] dark:text-zinc-400">
                        <span className="font-semibold uppercase text-[#0a0a0a] dark:text-white">
                          {item.category}
                        </span>
                        <span>•</span>
                        <span className="truncate">{item.tag}</span>
                      </span>
                    </span>
                    <span
                      className={`flex flex-shrink-0 items-center gap-1 font-mono text-[11px] font-semibold text-[#0a0a0a] transition-opacity dark:text-white ${
                        idx === activeIndex ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      OPEN <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </button>
                ))
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between border-t border-[#e4e4e7] bg-[#fafafa] px-4 py-2.5 font-mono text-[11px] text-[#71717a] dark:border-[#27272a] dark:bg-[#0a0a0a]">
              <div className="flex items-center gap-3">
                <span>↑↓ navigate</span>
                <span>↵ select</span>
                <span>ESC close</span>
              </div>
              <span className="font-semibold text-[#0a0a0a] dark:text-white">TITANPULSE TERMINAL</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
