'use client';

import { useEffect, useState } from 'react';

/**
 * Ticking clock for relative timestamps. Returns `null` until mounted so the
 * server render and first client render are identical (no hydration mismatch),
 * then refreshes every `intervalMs` to keep "4m ago" labels live.
 */
export function useRelativeNow(intervalMs = 30000): number | null {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);

  return now;
}

/**
 * Locks page scroll while a dialog/drawer is open, restoring the previous
 * overflow state on cleanup. Prevents background scroll bleed on iOS/Android.
 */
export function useLockBodyScroll(locked: boolean): void {
  useEffect(() => {
    if (!locked) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [locked]);
}
