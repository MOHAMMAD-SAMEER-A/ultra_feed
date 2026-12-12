'use client';

import React from 'react';
import { StartupValuation } from '@/lib/types';
import {
  X,
  Bookmark,
  Cpu,
  Flame,
  DollarSign,
  Repeat,
  Check,
  Copy,
  Activity,
} from 'lucide-react';
import { formatCurrency, copyToClipboard } from '@/lib/format';
import { useLockBodyScroll } from '@/lib/hooks';

interface PlaybookModalProps {
  valuation: StartupValuation | null;
  onClose: () => void;
  onBookmark: (val: StartupValuation) => void;
  isBookmarked: boolean;
}

export const PlaybookModal: React.FC<PlaybookModalProps> = ({
  valuation,
  onClose,
  onBookmark,
  isBookmarked,
}) => {
  const [copied, setCopied] = React.useState(false);
  const isModalOpen = Boolean(valuation?.tactical_playbook);

  useLockBodyScroll(isModalOpen);

  React.useEffect(() => {
    if (!isModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen, onClose]);

  if (!valuation || !valuation.tactical_playbook) return null;

  const pb = valuation.tactical_playbook;

  const copyPlaybook = async () => {
    const text = `TITANPULSE BUILDER PLAYBOOK: ${valuation.startup_name}\nFounder: ${valuation.founder_profile.founder_name} (${valuation.founder_profile.age_bracket})\nEarly Wedge: ${pb.early_wedge}\nTech Stack: ${pb.tech_stack.join(', ')}\nUnit Economics: ${pb.unit_economics}\nGrowth Loop: ${pb.growth_loop}`;
    const copiedOk = await copyToClipboard(text);
    if (!copiedOk) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-in fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="playbook-modal-title"
    >
      <div
        className="flex w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#e4e4e7] bg-white text-[#0a0a0a] shadow-2xl animate-in zoom-in-95 dark:border-[#27272a] dark:bg-[#111113] dark:text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#e4e4e7] bg-[#fafafa] p-6 dark:border-[#27272a] dark:bg-[#0a0a0a]">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <span className="rounded bg-[#0a0a0a] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white dark:bg-white dark:text-[#0a0a0a]">
                FOUNDER TACTICAL TEARDOWN
              </span>
              <span className="font-mono text-xs text-[#71717a] dark:text-zinc-400">
                {valuation.region} • {valuation.city_hub}
              </span>
            </div>
            <h2 id="playbook-modal-title" className="font-display text-2xl font-bold tracking-tight">
              {valuation.startup_name}
            </h2>
            <p className="mt-1 font-mono text-xs text-[#71717a] dark:text-zinc-400">
              Led by {valuation.founder_profile.founder_name} ({valuation.founder_profile.age_bracket}) •{' '}
              {valuation.founder_profile.background}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onBookmark(valuation)}
              className={`rounded-lg border p-2 transition-colors ${
                isBookmarked
                  ? 'border-[#0a0a0a] bg-[#0a0a0a] text-white dark:border-white dark:bg-white dark:text-[#0a0a0a]'
                  : 'border-[#e4e4e7] bg-white text-[#52525b] hover:border-[#0a0a0a] hover:text-[#0a0a0a] dark:border-[#27272a] dark:bg-[#18181b] dark:text-zinc-400 dark:hover:border-white/50 dark:hover:text-white'
              }`}
              title="Save Playbook to Vault"
            >
              <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="rounded-lg border border-[#e4e4e7] bg-white p-2 text-[#52525b] hover:border-[#0a0a0a] hover:text-[#0a0a0a] dark:border-[#27272a] dark:bg-[#18181b] dark:text-zinc-400 dark:hover:border-white/50 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="max-h-[75vh] space-y-5 overflow-y-auto overscroll-contain p-6">
          <div className="rounded-r-xl border-l-4 border-[#0a0a0a] bg-[#fafafa] p-4 dark:border-white dark:bg-[#18181b]/70">
            <h3 className="mb-2 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider">
              <Flame className="h-4 w-4" />
              1. THE EARLY WEDGE (FIRST 100 USERS)
            </h3>
            <p className="font-sans text-sm leading-relaxed text-[#52525b] dark:text-zinc-300">
              &quot;{pb.early_wedge}&quot;
            </p>
          </div>

          <div className="rounded-xl border border-[#e4e4e7] bg-[#fafafa] p-4 dark:border-[#27272a] dark:bg-[#18181b]/70">
            <h3 className="mb-3 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider">
              <Cpu className="h-4 w-4" />
              2. PRODUCTION TECH STACK
            </h3>
            <div className="flex flex-wrap gap-2">
              {pb.tech_stack.map((tech, idx) => (
                <span
                  key={idx}
                  className="rounded-lg border border-[#e4e4e7] bg-white px-3 py-1 font-mono text-xs font-medium text-[#0a0a0a] dark:border-[#27272a] dark:bg-[#0a0a0a] dark:text-zinc-200"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[#e4e4e7] bg-[#fafafa] p-4 font-mono dark:border-[#27272a] dark:bg-[#18181b]/70">
              <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#71717a] dark:text-zinc-400">
                <Activity className="h-3.5 w-3.5" />
                BURN RATE VS RUNWAY
              </div>
              <div className="mt-1 text-sm font-bold tabular-nums">{pb.burn_rate_runway}</div>
              <div className="gauge-bar mt-3">
                <div className="gauge-fill" style={{ width: '78%' }} />
              </div>
            </div>

            <div className="rounded-xl border border-[#e4e4e7] bg-[#fafafa] p-4 font-mono dark:border-[#27272a] dark:bg-[#18181b]/70">
              <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#71717a] dark:text-zinc-400">
                <DollarSign className="h-3.5 w-3.5" />
                UNIT ECONOMICS &amp; MARGINS
              </div>
              <div className="mt-1 text-sm font-bold tabular-nums">{pb.unit_economics}</div>
              <div className="gauge-bar mt-3">
                <div className="gauge-fill" style={{ width: '85%' }} />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#e4e4e7] bg-[#fafafa] p-4 dark:border-[#27272a] dark:bg-[#18181b]/70">
            <h3 className="mb-2 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider">
              <Repeat className="h-4 w-4" />
              3. REPEATABLE GROWTH LOOP
            </h3>
            <p className="font-sans text-sm leading-relaxed text-[#52525b] dark:text-zinc-300">
              {pb.growth_loop}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#e4e4e7] bg-[#fafafa] p-4 dark:border-[#27272a] dark:bg-[#0a0a0a]">
          <button
            onClick={copyPlaybook}
            className="flex items-center gap-2 rounded-lg border border-[#e4e4e7] bg-white px-3 py-1.5 font-mono text-xs font-semibold text-[#0a0a0a] transition-colors hover:border-[#0a0a0a] dark:border-[#27272a] dark:bg-[#18181b] dark:text-white dark:hover:border-white/50"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied Teardown' : 'Copy Teardown Brief'}</span>
          </button>

          <span className="font-mono text-[11px] text-[#71717a] dark:text-zinc-400">
            VALUATION: <strong className="text-[#0a0a0a] dark:text-white">{formatCurrency(valuation.valuation_usd)}</strong> • {valuation.stage}
          </span>
        </div>
      </div>
    </div>
  );
};
