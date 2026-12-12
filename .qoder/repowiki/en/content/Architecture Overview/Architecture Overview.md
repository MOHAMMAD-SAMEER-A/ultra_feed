# Architecture Overview

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [package.json](file://package.json)
- [app/layout.tsx](file://app/layout.tsx)
- [app/page.tsx](file://app/page.tsx)
- [components/ExecutiveTopBar.tsx](file://components/ExecutiveTopBar.tsx)
- [components/HeroLaunchpad.tsx](file://components/HeroLaunchpad.tsx)
- [components/IntelligenceGrid.tsx](file://components/IntelligenceGrid.tsx)
- [components/FounderVault.tsx](file://components/FounderVault.tsx)
- [lib/useVault.ts](file://lib/useVault.ts)
- [lib/types.ts](file://lib/types.ts)
- [app/api/stream/launches/route.ts](file://app/api/stream/launches/route.ts)
- [supabase/migrations/001_initial_schema.sql](file://supabase/migrations/001_initial_schema.sql)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Dependency Analysis](#dependency-analysis)
7. [Performance Considerations](#performance-considerations)
8. [Troubleshooting Guide](#troubleshooting-guide)
9. [Conclusion](#conclusion)

## Introduction
TitanPulse is a production-grade executive intelligence terminal built on Next.js 15 App Router with React Server Components and client-side interactivity. It tracks breaking CEO announcements, live startup valuations, and tactical growth teardowns across India’s tech hubs and Silicon Valley labs. The system separates server-side data processing from client-side UI state: the dashboard hydrates initial data, subscribes to real-time Server-Sent Events (SSE) for live drops, and manages local storage through a Founder Vault hook with optional Supabase synchronization.

The design system is terminal-inspired: deep-space backgrounds, graphite surfaces, monospaced telemetry, cyan/emerald accents, and high-contrast cards. This aesthetic drives consistent component patterns, typography choices, and interaction models such as keyboard-driven command palettes and status pills.

**Section sources**
- [README.md:1-76](file://README.md#L1-L76)
- [package.json:1-32](file://package.json#L1-L32)

## Project Structure
TitanPulse follows a feature-oriented layout under the Next.js App Router:
- `app/` contains routes, global styles, and metadata configuration.
- `components/` holds presentational and interactive UI components.
- `lib/` provides shared types, hooks, formatting utilities, and optional Supabase integration.
- `supabase/migrations/` defines the PostgreSQL schema and Row Level Security policies.

```mermaid
graph TB
subgraph "Next.js App"
L["Root Layout<br/>Metadata & Fonts"]
P["Dashboard Page<br/>Client State & SSE"]
API["API Routes<br/>SSE Stream"]
end
subgraph "UI Components"
ETB["ExecutiveTopBar"]
HL["HeroLaunchpad"]
IG["IntelligenceGrid"]
FV["FounderVault"]
end
subgraph "Data Layer"
TV["Types"]
UV["useVault Hook"]
SB["Supabase Schema"]
end
L --> P
P --> ETB
P --> HL
P --> IG
P --> FV
P --> API
IG --> TV
HL --> TV
FV --> UV
UV --> SB
```

**Diagram sources**
- [app/layout.tsx:1-78](file://app/layout.tsx#L1-L78)
- [app/page.tsx:1-455](file://app/page.tsx#L1-L455)
- [app/api/stream/launches/route.ts:1-226](file://app/api/stream/launches/route.ts#L1-L226)
- [components/ExecutiveTopBar.tsx:1-429](file://components/ExecutiveTopBar.tsx#L1-L429)
- [components/HeroLaunchpad.tsx:1-346](file://components/HeroLaunchpad.tsx#L1-L346)
- [components/IntelligenceGrid.tsx:1-651](file://components/IntelligenceGrid.tsx#L1-L651)
- [components/FounderVault.tsx:1-285](file://components/FounderVault.tsx#L1-L285)
- [lib/types.ts:1-77](file://lib/types.ts#L1-L77)
- [lib/useVault.ts:1-233](file://lib/useVault.ts#L1-L233)
- [supabase/migrations/001_initial_schema.sql:1-92](file://supabase/migrations/001_initial_schema.sql#L1-L92)

**Section sources**
- [README.md:79-113](file://README.md#L79-L113)
- [app/layout.tsx:1-78](file://app/layout.tsx#L1-L78)
- [app/page.tsx:1-455](file://app/page.tsx#L1-L455)

## Core Components
- Root Layout (`app/layout.tsx`)
  - Configures fonts (Inter, JetBrains Mono), metadata, viewport, and base terminal styling.
- Dashboard Page (`app/page.tsx`)
  - Client component orchestrating SSE connection, toast feedback, vault integration, and composition of top bar, hero launchpad, intelligence grid, playbook modal, and founder vault drawer.
- Executive Top Bar (`components/ExecutiveTopBar.tsx`)
  - Marquee ticker, command palette (`⌘K`), live SSE status pill, and vault trigger.
- Hero Launchpad (`components/HeroLaunchpad.tsx`)
  - Asymmetric split featuring featured CEO drop and valuation radar; supports bookmarking and playbook inspection.
- Intelligence Grid (`components/IntelligenceGrid.tsx`)
  - Filterable bento grid with tabs (All, CEO Drops, Valuations, Playbooks), region lens, search, share, and simulated drop injection.
- Founder Vault (`components/FounderVault.tsx`)
  - Slide-over drawer with folder filtering, export engine (JSON/Markdown/print), and clipboard actions.

**Section sources**
- [app/layout.tsx:1-78](file://app/layout.tsx#L1-L78)
- [app/page.tsx:54-455](file://app/page.tsx#L54-L455)
- [components/ExecutiveTopBar.tsx:70-429](file://components/ExecutiveTopBar.tsx#L70-L429)
- [components/HeroLaunchpad.tsx:28-346](file://components/HeroLaunchpad.tsx#L28-L346)
- [components/IntelligenceGrid.tsx:35-651](file://components/IntelligenceGrid.tsx#L35-L651)
- [components/FounderVault.tsx:25-285](file://components/FounderVault.tsx#L25-L285)

## Architecture Overview
TitanPulse uses a hybrid architecture:
- Server-side: Next.js App Router serves static metadata, fonts, and an SSE endpoint that streams breaking CEO launches and heartbeats.
- Client-side: React components manage UI state, handle user interactions, and subscribe to SSE events to update the feed in real time.
- Storage layer: Local-first Founder Vault persisted in `localStorage`, with optional background sync to Supabase when configured.

```mermaid
sequenceDiagram
participant Browser as "Browser"
participant Page as "Dashboard Page"
participant SSE as "SSE Stream /api/stream/launches"
participant Grid as "IntelligenceGrid"
participant Vault as "useVault"
Browser->>Page : Hydrate dashboard
Page->>SSE : new EventSource('/api/stream/launches')
SSE-->>Page : INITIAL_STATE {launches}
Page->>Page : setLaunches(initial)
SSE-->>Page : BREAKING_DROP {drop}
Page->>Page : setIncomingLiveDrop(drop)
Page->>Grid : pass launches/valuations + handlers
Page->>Vault : toggleBookmark(...)
Vault-->>Page : 'added' | 'removed'
Note over Page,SSE : Exponential backoff reconnect on error
```

**Diagram sources**
- [app/page.tsx:80-142](file://app/page.tsx#L80-L142)
- [app/api/stream/launches/route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [components/IntelligenceGrid.tsx:35-651](file://components/IntelligenceGrid.tsx#L35-L651)
- [lib/useVault.ts:136-161](file://lib/useVault.ts#L136-L161)

## Detailed Component Analysis

### Root Layout and Global Styling
- Sets up Google Fonts via CSS variables for Inter and JetBrains Mono.
- Defines SEO metadata, OpenGraph/Twitter card, and viewport theme color aligned with the terminal aesthetic.
- Applies base body styles: dark canvas, antialiased text, and selection colors.

```mermaid
flowchart TD
Start(["RootLayout"]) --> Fonts["Load Inter & JetBrains Mono"]
Fonts --> Meta["Define Metadata & Viewport"]
Meta --> Body["Render <html><body>{children}</body></html>"]
Body --> End(["App Shell Ready"])
```

**Diagram sources**
- [app/layout.tsx:5-15](file://app/layout.tsx#L5-L15)
- [app/layout.tsx:19-63](file://app/layout.tsx#L19-L63)
- [app/layout.tsx:65-78](file://app/layout.tsx#L65-L78)

**Section sources**
- [app/layout.tsx:1-78](file://app/layout.tsx#L1-L78)

### Dashboard Page: Real-Time Data Flow and State Management
- Initializes state for launches, valuations, incoming live drop, simulation mode, connection state, and toasts.
- Connects to SSE with exponential backoff; handles `INITIAL_STATE` and `BREAKING_DROP` messages.
- Provides bookmark handlers for launches and valuations using `useVault`.
- Composes UI: LiveWireBanner, ExecutiveTopBar, HeroLaunchpad, IntelligenceGrid, PlaybookModal, FounderVault, and footer.

```mermaid
flowchart TD
Init(["Initialize State"]) --> SSEConnect["Connect to SSE"]
SSEConnect --> HandleMsg{"Message Type?"}
HandleMsg --> |INITIAL_STATE| SetLaunches["setLaunches(initial)"]
HandleMsg --> |BREAKING_DROP| SetIncoming["setIncomingLiveDrop(drop)"]
SetLaunches --> RenderGrid["Render IntelligenceGrid"]
SetIncoming --> ShowBanner["Show Live Wire Banner"]
RenderGrid --> Bookmark{"User bookmarks item?"}
Bookmark --> |Yes| VaultToggle["vault.toggleBookmark(...)"]
VaultToggle --> Toast["pushToast(...)"]
Bookmark --> |No| Continue["Continue Interaction"]
```

**Diagram sources**
- [app/page.tsx:54-78](file://app/page.tsx#L54-L78)
- [app/page.tsx:80-142](file://app/page.tsx#L80-L142)
- [app/page.tsx:164-209](file://app/page.tsx#L164-L209)
- [app/page.tsx:303-364](file://app/page.tsx#L303-L364)

**Section sources**
- [app/page.tsx:54-455](file://app/page.tsx#L54-L455)

### Executive Top Bar: Command Palette and Live Status
- Implements a Raycast/Linear-style command palette triggered by `⌘K` or `Ctrl+K`.
- Builds palette items from live launches and valuations, supports scopes and keyboard navigation.
- Displays a live SSE status pill reflecting connection state (connecting/live/reconnecting/offline).
- Integrates vault count badge and opens vault drawer.

```mermaid
classDiagram
class ExecutiveTopBar {
+launches
+valuations
+connectionStatus
+onSearchSelect(item)
+onOpenVault()
+vaultCount
+paletteItems
+results
+selectItem(item)
}
```

**Diagram sources**
- [components/ExecutiveTopBar.tsx:20-27](file://components/ExecutiveTopBar.tsx#L20-L27)
- [components/ExecutiveTopBar.tsx:100-146](file://components/ExecutiveTopBar.tsx#L100-L146)
- [components/ExecutiveTopBar.tsx:162-306](file://components/ExecutiveTopBar.tsx#L162-L306)

**Section sources**
- [components/ExecutiveTopBar.tsx:1-429](file://components/ExecutiveTopBar.tsx#L1-L429)

### Hero Launchpad: Featured CEO Drop and Valuation Radar
- Presents a prominent CEO drop card with breakthrough specs, market impact, and source link.
- Shows a valuation radar card with lead investors, stage, implied multiple, and total raised.
- Supports bookmarking both launch and valuation entries and opening playbook teardown.

```mermaid
flowchart TD
Hero(["HeroLaunchpad"]) --> FeaturedLaunch["Featured CEO Drop Card"]
Hero --> FeaturedValuation["Featured Valuation Card"]
FeaturedLaunch --> Actions["Share / Bookmark"]
FeaturedValuation --> Actions
Actions --> Vault["Update Founder Vault"]
```

**Diagram sources**
- [components/HeroLaunchpad.tsx:28-46](file://components/HeroLaunchpad.tsx#L28-L46)
- [components/HeroLaunchpad.tsx:63-201](file://components/HeroLaunchpad.tsx#L63-L201)
- [components/HeroLaunchpad.tsx:204-341](file://components/HeroLaunchpad.tsx#L204-L341)

**Section sources**
- [components/HeroLaunchpad.tsx:1-346](file://components/HeroLaunchpad.tsx#L1-L346)

### Intelligence Grid: Filtering, Tabs, and Simulated Injection
- Provides segmented controls for All, CEO Drops, Valuations, and Playbooks.
- Filters by search query and region lens (All Regions, India Tech Hubs, Global Labs).
- Highlights cards based on command palette selection and smooth-scrolls into view.
- Offers share-to-clipboard and simulated drop injection for testing.

```mermaid
flowchart TD
Grid(["IntelligenceGrid"]) --> Tabs["Tabs: All / CEO Drops / Valuations / Playbooks"]
Grid --> Filters["Search Query + Region Lens"]
Filters --> Results["Filtered Launches / Valuations / Playbooks"]
Results --> Cards["Render Cards with Bookmark & Share"]
Cards --> Highlight["Highlight via highlightId"]
Highlight --> ScrollIntoView["Smooth scroll to card"]
```

**Diagram sources**
- [components/IntelligenceGrid.tsx:35-101](file://components/IntelligenceGrid.tsx#L35-L101)
- [components/IntelligenceGrid.tsx:103-118](file://components/IntelligenceGrid.tsx#L103-L118)
- [components/IntelligenceGrid.tsx:158-284](file://components/IntelligenceGrid.tsx#L158-L284)
- [components/IntelligenceGrid.tsx:286-651](file://components/IntelligenceGrid.tsx#L286-L651)

**Section sources**
- [components/IntelligenceGrid.tsx:1-651](file://components/IntelligenceGrid.tsx#L1-L651)

### Founder Vault: Local-First Storage and Optional Sync
- Persists vault items in `localStorage` with default seed data.
- Optionally fetches remote items from Supabase without overriding local state.
- Provides add/remove/toggle bookmark operations, JSON/Markdown export, and print briefing.
- Integrates with dashboard page via `useVault` hook.

```mermaid
flowchart TD
Load(["Load Vault"]) --> LocalCheck{"LocalStorage has items?"}
LocalCheck --> |Yes| UseLocal["Use stored items"]
LocalCheck --> |No| SeedDefault["Seed DEFAULT_ITEMS"]
UseLocal --> MaybeSync["If Supabase configured, fetch remote"]
SeedDefault --> SaveLocal["Save defaults to localStorage"]
MaybeSync --> Operations["Add / Remove / Toggle / Export"]
SaveLocal --> Operations
```

**Diagram sources**
- [lib/useVault.ts:49-76](file://lib/useVault.ts#L49-L76)
- [lib/useVault.ts:78-116](file://lib/useVault.ts#L78-L116)
- [lib/useVault.ts:118-161](file://lib/useVault.ts#L118-L161)
- [lib/useVault.ts:163-213](file://lib/useVault.ts#L163-L213)

**Section sources**
- [lib/useVault.ts:1-233](file://lib/useVault.ts#L1-L233)
- [components/FounderVault.tsx:25-285](file://components/FounderVault.tsx#L25-L285)

### SSE Stream Endpoint: Real-Time CEO Announcements
- Returns a `ReadableStream` with `text/event-stream` content type.
- Sends `INITIAL_STATE` payload followed by periodic heartbeats and unique simulated drops.
- Supports manual POST injection to test wire behavior and maintain a bounded ring buffer.

```mermaid
sequenceDiagram
participant Client as "Dashboard Page"
participant Route as "GET /api/stream/launches"
participant Buffer as "dynamicLaunches"
Client->>Route : GET SSE
Route->>Buffer : Read INITIAL_CEO_LAUNCHES
Route-->>Client : INITIAL_STATE {launches}
loop Every 10s
Route->>Route : Heartbeat
Route-->>Client : HEARTBEAT
end
loop Every 30s
Route->>Route : Pick next SIMULATED_DROP_POOL
Route-->>Client : BREAKING_DROP {drop}
end
```

**Diagram sources**
- [app/api/stream/launches/route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [app/api/stream/launches/route.ts:193-226](file://app/api/stream/launches/route.ts#L193-L226)

**Section sources**
- [app/api/stream/launches/route.ts:1-226](file://app/api/stream/launches/route.ts#L1-L226)

## Dependency Analysis
TitanPulse’s dependencies are centered around Next.js 15, React 19, Tailwind CSS v4, and optional Supabase client. The application leverages:
- `next`: App Router, API routes, and server runtime.
- `react`/`react-dom`: Client components and hooks.
- `@supabase/supabase-js`: Optional cloud persistence for the Founder Vault.
- `framer-motion`: Animations for UI transitions.
- `lucide-react`: Iconography.
- `tailwindcss`/`tailwind-merge`: Utility-first styling and merge logic.

```mermaid
graph TB
NP["package.json"] --> Next["next ^15.1.7"]
NP --> React["react ^19.0.0"]
NP --> ReactDOM["react-dom ^19.0.0"]
NP --> Tailwind["tailwindcss ^4.0.6"]
NP --> Supabase["@supabase/supabase-js ^2.49.1"]
NP --> Motion["framer-motion ^12.4.7"]
NP --> Icons["lucide-react ^0.475.0"]
```

**Diagram sources**
- [package.json:11-28](file://package.json#L11-L28)

**Section sources**
- [package.json:1-32](file://package.json#L1-L32)

## Performance Considerations
- SSE Reconnect Strategy: Exponential backoff prevents thundering herds during network instability; capped at 15 seconds per retry attempt.
- Local-First Vault: Minimizes network calls by persisting to `localStorage`; Supabase sync runs in background and does not block UI.
- Efficient Filtering: Memoized computations for filtered launches, valuations, and playbooks reduce re-renders.
- Minimal DOM Updates: Toast notifications auto-dismiss after fixed duration; banner dismissals avoid unnecessary reflows.
- Terminal Aesthetics: High-contrast visuals and minimal animations keep rendering costs low while maintaining a professional look.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- SSE Connection Issues
  - Symptoms: Status pill shows “RECONNECTING” or “OFFLINE MODE”.
  - Causes: Network errors, server stream termination, or CORS misconfiguration.
  - Resolution: Verify `/api/stream/launches` returns `text/event-stream` headers; check browser console for EventSource errors; ensure environment variables for app URL are correct.

- Vault Persistence Failures
  - Symptoms: Vault items disappear after refresh.
  - Causes: `localStorage` blocked or corrupted.
  - Resolution: Clear site data, re-seed defaults, and verify no strict privacy settings block storage.

- Supabase Sync Not Reflecting Changes
  - Symptoms: Remote items not visible or insert fails silently.
  - Causes: Missing Supabase credentials or RLS policy misconfiguration.
  - Resolution: Confirm `.env.local` values, run migration script, and validate RLS policies for `founder_vault`.

**Section sources**
- [app/page.tsx:106-142](file://app/page.tsx#L106-L142)
- [lib/useVault.ts:49-76](file://lib/useVault.ts#L49-L76)
- [supabase/migrations/001_initial_schema.sql:73-90](file://supabase/migrations/001_initial_schema.sql#L73-L90)

## Conclusion
TitanPulse delivers a robust, terminal-inspired executive intelligence platform combining Next.js 15 App Router, React Server Components, and client-side interactivity. Real-time updates flow through SSE, UI components render responsive dashboards, and the Founder Vault ensures reliable local-first storage with optional Supabase synchronization. The architecture balances performance, accessibility, and institutional aesthetics, making it suitable for tracking breaking CEO announcements and startup valuations across global markets.

[No sources needed since this section summarizes without analyzing specific files]