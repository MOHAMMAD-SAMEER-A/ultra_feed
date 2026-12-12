import { TacticalPlaybook } from './types';

/**
 * Shared presentation helpers used across the terminal UI.
 * Kept framework-free so both client and server renders agree on output.
 */

/** Safely normalizes tactical_playbook whether stored as JSONB object or JSON string. */
export function parseTacticalPlaybook(raw: unknown): TacticalPlaybook | undefined {
  if (!raw) return undefined;
  if (typeof raw === 'object' && Array.isArray((raw as TacticalPlaybook).tech_stack)) {
    return raw as TacticalPlaybook;
  }
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.tech_stack)) {
        return parsed as TacticalPlaybook;
      }
    } catch {
      return undefined;
    }
  }
  return undefined;
}

/** Formats USD amounts into compact institutional notation ($1.85B / $340M). */
export function formatCurrency(amount?: number | null): string {
  if (amount === undefined || amount === null || Number.isNaN(amount)) return 'N/A';
  if (amount >= 1e9) return `$${(amount / 1e9).toFixed(2)}B`;
  if (amount >= 1e6) return `$${(amount / 1e6).toFixed(0)}M`;
  return `$${amount.toLocaleString('en-US')}`;
}

/**
 * Relative time label ("just now", "4m ago", "3h ago").
 * Timezone-independent (pure deltas), so SSR and client never disagree on formatting.
 */
export function formatRelativeTime(iso: string, now?: number | null): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '—';
  const current = now ?? Date.now();
  const seconds = Math.max(0, Math.floor((current - then) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/** Truncates long strings for toast/preview surfaces. */
export function truncate(text: string, max = 64): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

/**
 * Clipboard write with a legacy fallback so share actions never throw
 * on browsers where the async Clipboard API is unavailable or denied.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to legacy path
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
