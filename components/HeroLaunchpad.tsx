'use client';

import React, { useState } from 'react';
import { CeoLaunch, StartupValuation } from '@/lib/types';
import {
  Zap,
  Bookmark,
  Share2,
  Check,
  Clock,
  ArrowUpRight,
  ShieldAlert,
  Layers,
} from 'lucide-react';
import { formatRelativeTime, formatCurrency, copyToClipboard } from '@/lib/format';
import { useRelativeNow } from '@/lib/hooks';

interface HeroLaunchpadProps {
  featuredLaunch: CeoLaunch;
  recentAlerts?: CeoLaunch[];
  featuredValuation: StartupValuation;
  onBookmarkLaunch: (launch: CeoLaunch) => void;
  onBookmarkValuation: (valuation: StartupValuation) => void;
  isLaunchBookmarked: boolean;
  isValuationBookmarked: boolean;
  onSelectPlaybook?: (valuation: StartupValuation) => void;
  onSelectAlert?: (launch: CeoLaunch) => void;
  onInspectValuations?: () => void;
}

export const HeroLaunchpad: React.FC<HeroLaunchpadProps> = ({
  featuredLaunch,
  recentAlerts = [],
  featuredValuation,
  onBookmarkLaunch,
  onBookmarkValuation,
  isLaunchBookmarked,
  isValuationBookmarked,
  onSelectPlaybook,
  onSelectAlert,
  onInspectValuations,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const now = useRelativeNow(30000);

  const handleShare = async () => {
    const copiedOk = await copyToClipboard(
      `${featuredLaunch.headline} — ${featuredLaunch.source_url}`
    );
    if (!copiedOk) return;
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const alertsList = recentAlerts
    .filter((item) => item.id !== featuredLaunch.id)
    .slice(0, 3);

  return (
    <section id="hero" className="relative mx-auto w-full max-w-7xl px-4 pb-8 pt-7 sm:px-6 lg:px-8">
      {/* Section Header Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-[#e4e4e7] pb-3.5 dark:border-[#27272a]">
        <div className="flex items-center gap-2.5">
          <span className="h-2 w-2 rounded-full bg-[#0a0a0a] dark:bg-white" aria-hidden="true" />
          <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-[#0a0a0a] dark:text-white">
            THE BREAKING COMMAND // EXECUTIVE LAUNCHPAD
          </h2>
        </div>
        <div className="flex items-center gap-4 font-mono text-[11px] text-[#71717a] dark:text-zinc-400">
          <span className="hidden sm:inline">MULTI-SOURCE WIRE CLUSTERING</span>
          <span className="font-semibold text-[#0a0a0a] tabular-nums dark:text-white">
            IMPORTANCE: {featuredLaunch.importance_score ?? 10}/10
          </span>
        </div>
      </div>

      {/* Asymmetric Split Grid */}
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Left Column: Featured Breaking CEO Drop */}
        <div className="flex flex-col lg:col-span-7">
          <article className="card-terminal flex flex-1 flex-col justify-between p-6 sm:p-8">
            <div>
              {/* Card Meta Bar */}
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {/* High-contrast Live Pill */}
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0a0a0a] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-white dark:bg-white dark:text-[#0a0a0a]">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 beacon-emerald dark:bg-emerald-600" />
                    {now === null
                      ? 'LIVE'
                      : `LIVE • ${formatRelativeTime(featuredLaunch.published_at, now)}`}
                  </span>

                  <span className="rounded-md border border-[#e4e4e7] bg-[#fafafa] px-2.5 py-1 font-mono text-[11px] font-semibold uppercase text-[#0a0a0a] dark:border-[#27272a] dark:bg-[#18181b] dark:text-white">
                    {featuredLaunch.company_name}
                  </span>

                  {featuredLaunch.category && (
                    <span className="rounded-md border border-[#e4e4e7] px-2.5 py-1 font-mono text-[11px] font-medium uppercase text-[#52525b] dark:border-[#27272a] dark:text-zinc-300">
                      {featuredLaunch.category}
                    </span>
                  )}

                  {featuredLaunch.cluster_size && featuredLaunch.cluster_size > 1 && (
                    <span className="hidden items-center gap-1 rounded-md border border-[#e4e4e7] px-2 py-1 font-mono text-[10px] font-medium text-[#71717a] sm:inline-flex dark:border-[#27272a] dark:text-zinc-400">
                      <Layers className="h-3 w-3" aria-hidden="true" />
                      {featuredLaunch.cluster_size} SOURCES
                    </span>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={handleShare}
                    className="rounded-lg border border-[#e4e4e7] bg-white p-2 text-[#52525b] transition-colors hover:border-[#0a0a0a] hover:text-[#0a0a0a] dark:border-[#27272a] dark:bg-[#18181b] dark:text-zinc-400 dark:hover:border-white/50 dark:hover:text-white"
                    title="Share Wire Dispatch"
                    aria-label="Copy dispatch link"
                  >
                    {copiedLink ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Share2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    onClick={() => onBookmarkLaunch(featuredLaunch)}
                    className={`rounded-lg border p-2 transition-colors ${
                      isLaunchBookmarked
                        ? 'border-[#0a0a0a] bg-[#0a0a0a] text-white dark:border-white dark:bg-white dark:text-[#0a0a0a]'
                        : 'border-[#e4e4e7] bg-white text-[#52525b] hover:border-[#0a0a0a] hover:text-[#0a0a0a] dark:border-[#27272a] dark:bg-[#18181b] dark:text-zinc-400 dark:hover:border-white/50 dark:hover:text-white'
                    }`}
                    title={isLaunchBookmarked ? 'Saved in Vault' : 'Save to Founder Vault'}
                    aria-label={isLaunchBookmarked ? 'Remove from Founder Vault' : 'Save to Founder Vault'}
                  >
                    <Bookmark className={`h-3.5 w-3.5 ${isLaunchBookmarked ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Executive Attribution */}
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e4e4e7] bg-[#fafafa] font-mono text-xs font-bold text-[#0a0a0a] dark:border-[#27272a] dark:bg-[#18181b] dark:text-white">
                  {featuredLaunch.executive_name.charAt(0)}
                </div>
                <div>
                  <div className="flex items-center gap-2 font-mono text-xs font-bold tracking-tight text-[#0a0a0a] dark:text-white">
                    <span>{featuredLaunch.executive_name}</span>
                    <span className="text-[#71717a]">/</span>
                    <span className="font-medium text-[#52525b] dark:text-zinc-300">
                      {featuredLaunch.company_name}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-[#71717a] dark:text-zinc-400">
                    {featuredLaunch.verified_source || 'Verified Multi-Source Wire'}
                  </div>
                </div>
              </div>

              {/* Monumental Display Headline */}
              <h1 className="font-display mb-5 text-2xl font-bold leading-[1.15] tracking-tight text-[#0a0a0a] text-balance sm:text-3xl lg:text-[2rem] dark:text-white">
                {featuredLaunch.headline}
              </h1>

              {/* 3-Bullet Founder TL;DR or Breakthrough Spec */}
              {featuredLaunch.tldr_bullets ? (
                <div className="mb-6 space-y-2.5 rounded-xl border border-[#e4e4e7] bg-[#fafafa] p-4 dark:border-[#27272a] dark:bg-[#18181b]/70">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#0a0a0a] dark:text-white">
                    <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                    3-BULLET FOUNDER TL;DR
                  </div>
                  <ul className="space-y-2 text-xs leading-relaxed text-[#52525b] dark:text-zinc-300">
                    <li>
                      <strong className="font-mono text-[10px] uppercase tracking-wider text-[#0a0a0a] dark:text-white">
                        What Happened:{' '}
                      </strong>
                      {featuredLaunch.tldr_bullets.what_happened}
                    </li>
                    <li>
                      <strong className="font-mono text-[10px] uppercase tracking-wider text-[#0a0a0a] dark:text-white">
                        Why It Matters:{' '}
                      </strong>
                      {featuredLaunch.tldr_bullets.why_it_matters}
                    </li>
                    <li>
                      <strong className="font-mono text-[10px] uppercase tracking-wider text-[#0a0a0a] dark:text-white">
                        Market Shockwave:{' '}
                      </strong>
                      {featuredLaunch.tldr_bullets.market_shockwave}
                    </li>
                  </ul>
                </div>
              ) : (
                <div className="mb-6 rounded-xl border border-[#e4e4e7] bg-[#fafafa] p-4 dark:border-[#27272a] dark:bg-[#18181b]/70">
                  <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#0a0a0a] dark:text-white">
                    <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                    THE BREAKTHROUGH SPECIFICATION
                  </div>
                  <p className="font-sans text-sm leading-relaxed text-[#52525b] dark:text-zinc-300">
                    {featuredLaunch.breakthrough_summary}
                  </p>
                </div>
              )}

              {/* 4-Column Tabular Spec Grid */}
              <div className="mb-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {featuredLaunch.key_specs.slice(0, 4).map((spec, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[#e4e4e7] bg-[#fafafa] p-3 text-left font-mono dark:border-[#27272a] dark:bg-[#18181b]/70"
                  >
                    <div className="text-[10px] font-medium uppercase tracking-wider text-[#71717a] dark:text-zinc-400">
                      {spec.label}
                    </div>
                    <div className="mt-1 truncate text-xs font-bold text-[#0a0a0a] tabular-nums sm:text-sm dark:text-white">
                      {spec.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Market Shockwave & Verified Sources */}
            <div className="mt-2 border-t border-[#e4e4e7] pt-4 dark:border-[#27272a]">
              <div className="flex items-start gap-3 rounded-r-xl border-l-2 border-[#0a0a0a] bg-[#fafafa] p-3.5 dark:border-white dark:bg-[#18181b]/70">
                <ShieldAlert className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#0a0a0a] dark:text-white" />
                <div>
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[#0a0a0a] dark:text-white">
                    MARKET SHOCKWAVE ANALYSIS
                  </span>
                  <p className="mt-0.5 font-sans text-xs leading-normal text-[#52525b] dark:text-zinc-300">
                    {featuredLaunch.market_impact}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#71717a] dark:text-zinc-400">
                <span className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Read time: ~{featuredLaunch.read_time_seconds || 45}s
                </span>

                <div className="flex flex-wrap items-center gap-3">
                  {featuredLaunch.source_urls?.slice(0, 2).map((src, sIdx) => (
                    <a
                      key={sIdx}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#52525b] underline decoration-[#d4d4d8] underline-offset-4 transition-colors hover:text-[#0a0a0a] dark:text-zinc-300 dark:decoration-zinc-700 dark:hover:text-white"
                    >
                      {src.source} <ArrowUpRight className="h-3 w-3" />
                    </a>
                  ))}
                  <a
                    href={featuredLaunch.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-bold text-[#0a0a0a] transition-opacity hover:opacity-75 dark:text-white"
                  >
                    Source Dispatch <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </article>
        </div>

        {/* Right Column: Rapid-Fire Market Alerts + Valuation & Playbook */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          {/* Card 1: Rapid-Fire Market Alerts */}
          <div className="card-terminal p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#0a0a0a] dark:text-white">
                RAPID-FIRE WIRE ALERTS
              </span>
              <span className="font-mono text-[10px] text-[#71717a] dark:text-zinc-400">
                CLICK TO INSPECT
              </span>
            </div>
            <div className="divide-y divide-[#e4e4e7] dark:divide-[#27272a]">
              {alertsList.map((alert) => (
                <button
                  key={alert.id}
                  onClick={() => onSelectAlert?.(alert)}
                  className="group flex w-full items-start justify-between gap-3 py-2.5 text-left transition-colors first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 font-mono text-[10px] text-[#71717a] dark:text-zinc-400">
                      <span className="font-bold uppercase text-[#0a0a0a] dark:text-white">
                        {alert.company_name}
                      </span>
                      <span>•</span>
                      <span className="tabular-nums">
                        {now === null ? '—' : formatRelativeTime(alert.published_at, now)}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-1 font-sans text-xs font-semibold text-[#0a0a0a] group-hover:underline dark:text-zinc-100">
                      {alert.headline}
                    </p>
                  </div>
                  <ArrowUpRight className="mt-1 h-3.5 w-3.5 flex-shrink-0 text-[#71717a] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0a0a0a] dark:group-hover:text-white" />
                </button>
              ))}
            </div>
          </div>

          {/* Card 2: Live Valuation Radar */}
          <div className="card-terminal flex flex-1 flex-col justify-between p-5">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[#0a0a0a] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white dark:bg-white dark:text-[#0a0a0a]">
                    VALUATION RADAR
                  </span>
                  <span className="font-mono text-[11px] text-[#71717a] dark:text-zinc-400">
                    {featuredValuation.region}
                  </span>
                </div>
                <button
                  onClick={() => onBookmarkValuation(featuredValuation)}
                  className={`rounded-lg border p-1.5 transition-colors ${
                    isValuationBookmarked
                      ? 'border-[#0a0a0a] bg-[#0a0a0a] text-white dark:border-white dark:bg-white dark:text-[#0a0a0a]'
                      : 'border-[#e4e4e7] bg-white text-[#52525b] hover:border-[#0a0a0a] dark:border-[#27272a] dark:bg-[#18181b] dark:text-zinc-400 dark:hover:border-white/50'
                  }`}
                  title="Bookmark Valuation Comp"
                  aria-label={isValuationBookmarked ? 'Remove from Founder Vault' : 'Save to Founder Vault'}
                >
                  <Bookmark className={`h-3.5 w-3.5 ${isValuationBookmarked ? 'fill-current' : ''}`} />
                </button>
              </div>

              <div className="mb-1 flex items-baseline justify-between gap-2">
                <h3 className="font-display text-lg font-bold tracking-tight text-[#0a0a0a] dark:text-white">
                  {featuredValuation.startup_name}
                </h3>
                <span className="font-mono text-lg font-bold text-[#0a0a0a] tabular-nums dark:text-white">
                  {formatCurrency(featuredValuation.valuation_usd)}
                </span>
              </div>

              <div className="mb-3.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#71717a] dark:text-zinc-400">
                <span>{featuredValuation.city_hub}</span>
                <span>•</span>
                <span className="rounded border border-[#e4e4e7] bg-[#fafafa] px-2 py-0.5 font-semibold text-[#0a0a0a] dark:border-[#27272a] dark:bg-[#18181b] dark:text-white">
                  {featuredValuation.stage}
                </span>
                <span>•</span>
                <span className="font-semibold text-[#0a0a0a] dark:text-white">
                  {featuredValuation.implied_multiple}
                </span>
              </div>

              <div className="mb-3 rounded-xl border border-[#e4e4e7] bg-[#fafafa] p-3 dark:border-[#27272a] dark:bg-[#18181b]/70">
                <div className="mb-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#71717a] dark:text-zinc-400">
                  Lead Syndicate
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {featuredValuation.lead_investors.map((inv, idx) => (
                    <span
                      key={idx}
                      className="rounded-md border border-[#e4e4e7] bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-[#0a0a0a] dark:border-[#27272a] dark:bg-[#0a0a0a] dark:text-zinc-200"
                    >
                      {inv}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[#e4e4e7] pt-3 font-mono text-xs dark:border-[#27272a]">
              <span className="text-[#71717a] tabular-nums dark:text-zinc-400">
                Raised: {formatCurrency(featuredValuation.amount_raised_usd)}
              </span>
              <button
                onClick={() => onInspectValuations?.()}
                className="flex items-center gap-1 font-semibold text-[#0a0a0a] hover:underline dark:text-white"
              >
                Cap Table Comps <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Card 3: Builder Playbook Spotlight */}
          <div className="card-terminal flex flex-1 flex-col justify-between p-5">
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <span className="rounded border border-[#e4e4e7] bg-[#fafafa] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#0a0a0a] dark:border-[#27272a] dark:bg-[#18181b] dark:text-white">
                  FOUNDER PLAYBOOK • {featuredValuation.founder_profile.age_bracket}
                </span>
                <span className="font-mono text-[11px] text-[#71717a] dark:text-zinc-400">
                  {featuredValuation.founder_profile.alma_mater}
                </span>
              </div>

              <h4 className="font-display text-base font-bold text-[#0a0a0a] dark:text-white">
                {featuredValuation.founder_profile.founder_name}
              </h4>
              <p className="mb-3 text-xs text-[#52525b] dark:text-zinc-400">
                {featuredValuation.founder_profile.background}
              </p>

              {featuredValuation.tactical_playbook && (
                <div className="mb-3 rounded-lg border-l-2 border-[#0a0a0a] bg-[#fafafa] p-3 dark:border-white dark:bg-[#18181b]/70">
                  <span className="mb-1 block font-mono text-[10px] font-bold uppercase text-[#0a0a0a] dark:text-white">
                    Early Wedge (First 100 Users)
                  </span>
                  <p className="font-sans text-xs leading-relaxed text-[#52525b] dark:text-zinc-300">
                    &quot;{featuredValuation.tactical_playbook.early_wedge}&quot;
                  </p>
                </div>
              )}

              {featuredValuation.tactical_playbook && (
                <div className="space-y-1.5 font-mono text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[#71717a] dark:text-zinc-400">Unit Economics</span>
                    <span className="font-semibold text-[#0a0a0a] dark:text-white">
                      {featuredValuation.tactical_playbook.unit_economics.split('•')[0]}
                    </span>
                  </div>
                  <div className="gauge-bar">
                    <div className="gauge-fill" style={{ width: '84%' }} />
                  </div>
                </div>
              )}
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-[#e4e4e7] pt-3 font-mono text-xs dark:border-[#27272a]">
              <span className="text-[#71717a] dark:text-zinc-400">Teardown Verified</span>
              <button
                onClick={() => onSelectPlaybook?.(featuredValuation)}
                className="flex items-center gap-1 font-semibold text-[#0a0a0a] hover:underline dark:text-white"
              >
                Inspect Growth Loop <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
