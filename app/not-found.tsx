import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="terminal-mesh flex min-h-screen flex-col items-center justify-center bg-[var(--bg-canvas)] px-6 text-center text-[var(--text-primary)]">
      <span className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#e4e4e7] bg-[#ffffff] shadow-sm dark:border-[#27272a] dark:bg-[#111113]">
        <svg
          className="h-6 w-6 text-[#0a0a0a] dark:text-white"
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
      </span>
      <p className="font-mono text-xs uppercase tracking-widest text-[var(--text-muted)]">
        SIGNAL LOST // HTTP 404
      </p>
      <h1 className="font-display mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
        This dispatch is off the wire
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
        The dossier you requested is not in the terminal archive. Head back to the live
        intelligence feed to rejoin the wire.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex items-center gap-2 rounded-xl bg-[#0a0a0a] px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-[#0a0a0a]"
      >
        Return to Terminal
      </Link>
    </main>
  );
}
