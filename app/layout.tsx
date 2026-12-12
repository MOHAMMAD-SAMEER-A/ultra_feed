import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono, Space_Grotesk } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/components/ThemeProvider';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
  display: 'swap',
});

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: 'TitanPulse // Institutional Tech & Startup Intelligence Terminal',
    template: '%s // TitanPulse',
  },
  description:
    'Institutional-grade executive intelligence platform tracking breaking CEO drops, AI model releases, real-time startup valuations, and founder teardowns across India and Silicon Valley.',
  keywords: [
    'CEO Drops',
    'AI Model Launches',
    'Elon Musk',
    'Jensen Huang',
    'Sam Altman',
    'Demis Hassabis',
    'Startup Valuations',
    'India Tech Hubs',
    'Founder Playbooks',
    'TitanPulse',
  ],
  authors: [{ name: 'TitanPulse Intelligence Terminal' }],
  robots: { index: true, follow: true },
  applicationName: 'TitanPulse',
  openGraph: {
    type: 'website',
    url: APP_URL,
    siteName: 'TitanPulse',
    title: 'TitanPulse // Institutional Tech & Startup Intelligence Terminal',
    description:
      'Breaking CEO drops, live startup valuations, and founder teardowns — tracked in real time across India and Global Labs.',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TitanPulse // Institutional Tech & Startup Intelligence Terminal',
    description:
      'Breaking CEO drops, live startup valuations, and founder teardowns — tracked in real time.',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0a' },
  ],
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('titanpulse_theme');
    var prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
    var mode = saved === 'light' || saved === 'dark' ? saved : (prefersLight ? 'light' : 'dark');
    if (mode === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.style.colorScheme = 'dark';
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.style.colorScheme = 'light';
    }
  } catch (e) {
    document.documentElement.classList.add('dark');
  }
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
