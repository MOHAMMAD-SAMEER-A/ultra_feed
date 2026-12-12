'use client';

import React, { useEffect } from 'react';
import { CeoLaunch } from '@/lib/types';
import { X, ArrowRight, Radio } from 'lucide-react';

interface LiveWireBannerProps {
  latestDrop: CeoLaunch | null;
  onDismiss: () => void;
  onView: (drop: CeoLaunch) => void;
}

const AUTO_DISMISS_MS = 8000;

export const LiveWireBanner: React.FC<LiveWireBannerProps> = ({
  latestDrop,
  onDismiss,
  onView,
}) => {
  useEffect(() => {
    if (!latestDrop) return;
    const timer = setTimeout(onDismiss, AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [latestDrop, onDismiss]);

  if (!latestDrop) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-1/2 top-20 z-50 w-full max-w-3xl -translate-x-1/2 px-4 animate-in slide-in-from-top-4 print:hidden"
    >
      <div className="relative overflow-hidden rounded-xl border border-[#0a0a0a] bg-[#0a0a0a] text-white shadow-2xl dark:border-white/25 dark:bg-[#111113]">
        <span
          key={latestDrop.id}
          className="countdown-bar absolute left-0 top-0 h-0.5 w-full bg-white"
          aria-hidden="true"
        />
        <div className="flex items-center justify-between gap-4 p-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-emerald-400">
              <Radio className="h-4 w-4 animate-pulse" aria-hidden="true" />
            </div>
            <div className="min-w-0 overflow-hidden">
              <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-wider">
                <span className="rounded bg-white px-1.5 py-0.5 text-[#0a0a0a]">
                  BREAKING WIRE
                </span>
                <span className="truncate text-zinc-300">
                  {latestDrop.executive_name} • {latestDrop.company_name}
                </span>
              </div>
              <div className="mt-0.5 truncate text-sm font-semibold text-white">
                {latestDrop.headline}
              </div>
            </div>
          </div>

          <div className="flex flex-shrink-0 items-center gap-2">
            <button
              onClick={() => onView(latestDrop)}
              className="flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 font-mono text-xs font-bold text-[#0a0a0a] transition-opacity hover:opacity-90"
            >
              <span>Inspect</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              onClick={onDismiss}
              aria-label="Dismiss live wire notification"
              className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
