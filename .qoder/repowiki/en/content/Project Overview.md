# Project Overview

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [package.json](file://package.json)
- [app/page.tsx](file://app/page.tsx)
- [components/ExecutiveTopBar.tsx](file://components/ExecutiveTopBar.tsx)
- [components/HeroLaunchpad.tsx](file://components/HeroLaunchpad.tsx)
- [components/IntelligenceGrid.tsx](file://components/IntelligenceGrid.tsx)
- [components/LiveWireBanner.tsx](file://components/LiveWireBanner.tsx)
- [components/FounderVault.tsx](file://components/FounderVault.tsx)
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
TitanPulse is an institutional-grade executive intelligence terminal designed for executives and startup founders who need fast, reliable access to breaking CEO announcements, live startup valuations, and tactical founder playbooks. Its core mission is to surface high-signal market intelligence with minimal friction: real-time streaming updates, a command-driven interface, and a secure vault system for saving, organizing, and exporting intelligence assets.

The platform positions itself at the intersection of market intelligence and terminal-inspired productivity tools. It presents breaking news through a dark, high-contrast terminal aesthetic that emphasizes clarity, speed, and focus. The technology stack centers on Next.js 15, React 19, and TypeScript, providing a modern, production-ready foundation with strong type safety, server-side capabilities, and efficient client rendering.

Key value propositions include:
- Real-time intelligence streaming via Server-Sent Events (SSE) for sub-second updates.
- Executive command interface powered by a keyboard-first command palette for rapid search and navigation.
- Founder Vault system for bookmarking, categorizing, and exporting intelligence dossiers as JSON, Markdown, or print-ready PDFs.

This overview explains how these elements combine into a cohesive product experience tailored for decision-makers operating in fast-moving tech and startup ecosystems.

**Section sources**
- [README.md:1-3](file://README.md#L1-L3)
- [README.md:37-76](file://README.md#L37-L76)
- [package.json:11-20](file://package.json#L11-L20)

## Project Structure
TitanPulse follows a feature-oriented layout under Next.js App Router conventions:
- app/: Application entry points, API routes, and global styles.
- components/: Reusable UI modules including top bar, hero launchpad, intelligence grid, live wire banner, and founder vault.
- lib/: Shared utilities, types, hooks, initial data, and Supabase integration.
- supabase/migrations/: Database schema definitions for optional cloud persistence.

```mermaid
graph TB
A["app/page.tsx<br/>Dashboard shell"] --> B["components/ExecutiveTopBar.tsx<br/>Marquee + Command Palette"]
A --> C["components/HeroLaunchpad.tsx<br/>Featured CEO Drop & Valuation"]
A --> D["components/IntelligenceGrid.tsx<br/>Filterable Bento Grid"]
A --> E["components/LiveWireBanner.tsx<br/>Breaking Drop Toast"]
A --> F["components/FounderVault.tsx<br/>Slide-over Storage Drawer"]
A --> G["lib/useVault.ts<br/>Vault state & sync"]
A --> H["lib/types.ts<br/>Strict data models"]
A --> I["lib/initialData.ts<br/>Seed content"]
A --> J["app/api/stream/launches/route.ts<br/>SSE stream endpoint"]
```

**Diagram sources**
- [app/page.tsx:54-364](file://app/page.tsx#L54-L364)
- [components/ExecutiveTopBar.tsx:70-306](file://components/ExecutiveTopBar.tsx#L70-L306)
- [components/HeroLaunchpad.tsx:28-346](file://components/HeroLaunchpad.tsx#L28-L346)
- [components/IntelligenceGrid.tsx:35-651](file://components/IntelligenceGrid.tsx#L35-L651)
- [components/LiveWireBanner.tsx:15-83](file://components/LiveWireBanner.tsx#L15-L83)
- [components/FounderVault.tsx:25-285](file://components/FounderVault.tsx#L25-L285)

**Section sources**
- [README.md:79-113](file://README.md#L79-L113)
- [app/page.tsx:54-364](file://app/page.tsx#L54-L364)

## Core Components
TitanPulse’s user experience is built around five primary components:
- ExecutiveTopBar: Institutional header with a financial marquee ticker, SSE connection status pill, and a Raycast-style command palette triggered by ⌘K.
- HeroLaunchpad: Asymmetric split view highlighting the latest CEO drop alongside a featured valuation and a builder playbook teaser.
- IntelligenceGrid: Filterable bento grid displaying CEO drops, startup valuations, and under-30 founder playbooks with region lenses and inline search.
- LiveWireBanner: Auto-dismissing toast announcing breaking CEO wires with quick actions to inspect or dismiss.
- FounderVault: Slide-over drawer for bookmarking, categorizing, copying, exporting, and printing saved dossiers.

These components coordinate through shared state in the dashboard page and leverage typed data models and utility functions for formatting and clipboard operations.

**Section sources**
- [components/ExecutiveTopBar.tsx:70-306](file://components/ExecutiveTopBar.tsx#L70-L306)
- [components/HeroLaunchpad.tsx:28-346](file://components/HeroLaunchpad.tsx#L28-L346)
- [components/IntelligenceGrid.tsx:35-651](file://components/IntelligenceGrid.tsx#L35-L651)
- [components/LiveWireBanner.tsx:15-83](file://components/LiveWireBanner.tsx#L15-L83)
- [components/FounderVault.tsx:25-285](file://components/FounderVault.tsx#L25-L285)

## Architecture Overview
TitanPulse combines a client-heavy dashboard with a lightweight SSE stream for real-time updates. The dashboard initializes local state from seed data, connects to /api/stream/launches, and merges incoming BREAKING_DROP events into the active feed. The ExecutiveTopBar exposes a command palette that searches across launches and valuations, while the HeroLaunchpad and IntelligenceGrid render the curated and filtered intelligence surfaces. The FounderVault persists bookmarks locally and supports export workflows.

```mermaid
sequenceDiagram
participant Client as "Browser"
participant Dashboard as "app/page.tsx"
participant TopBar as "ExecutiveTopBar.tsx"
participant Grid as "IntelligenceGrid.tsx"
participant Banner as "LiveWireBanner.tsx"
participant Vault as "FounderVault.tsx"
participant Stream as "/api/stream/launches"
Client->>Dashboard : Load dashboard
Dashboard->>Stream : Connect EventSource
Stream-->>Dashboard : INITIAL_STATE / BREAKING_DROP
Dashboard->>Banner : Set latestDrop
Dashboard->>TopBar : Pass connectionStatus
TopBar->>Dashboard : Search selection (⌘K)
Dashboard->>Grid : Highlight card & scroll
Dashboard->>Vault : Bookmark toggle
Vault-->>Dashboard : Toast feedback
```

**Diagram sources**
- [app/page.tsx:80-142](file://app/page.tsx#L80-L142)
- [app/page.tsx:149-162](file://app/page.tsx#L149-L162)
- [components/ExecutiveTopBar.tsx:85-146](file://components/ExecutiveTopBar.tsx#L85-L146)
- [components/LiveWireBanner.tsx:20-25](file://components/LiveWireBanner.tsx#L20-L25)
- [components/FounderVault.tsx:25-37](file://components/FounderVault.tsx#L25-L37)

**Section sources**
- [README.md:7-33](file://README.md#L7-L33)
- [app/page.tsx:80-142](file://app/page.tsx#L80-L142)

## Detailed Component Analysis

### Executive Command Interface
The ExecutiveTopBar provides:
- An infinite marquee ticker showing AI token costs, India deal flow, and executive status updates.
- A connection status pill reflecting SSE connectivity states: connecting, live, reconnecting, offline.
- A command palette supporting full keyboard navigation (↑↓↵), scope filters, and jump-to-card highlighting.

```mermaid
flowchart TD
Start(["Open Command Palette"]) --> Input["Type query or select scope"]
Input --> Results["Compute results from live launches & valuations"]
Results --> Navigate{"Arrow keys?"}
Navigate --> |Yes| Focus["Update active index & scroll into view"]
Navigate --> |No| Select{"Enter pressed?"}
Select --> |Yes| Dispatch["onSearchSelect(item)"]
Dispatch --> Highlight["Dashboard highlights target card"]
Highlight --> End(["Close palette"])
Select --> |No| Input
```

**Diagram sources**
- [components/ExecutiveTopBar.tsx:85-146](file://components/ExecutiveTopBar.tsx#L85-L146)
- [components/ExecutiveTopBar.tsx:125-131](file://components/ExecutiveTopBar.tsx#L125-L131)
- [app/page.tsx:149-162](file://app/page.tsx#L149-L162)

**Section sources**
- [components/ExecutiveTopBar.tsx:70-306](file://components/ExecutiveTopBar.tsx#L70-L306)

### Real-Time Intelligence Streaming
The dashboard establishes an SSE connection to /api/stream/launches with exponential backoff reconnection logic. Incoming messages are parsed and merged into the active feed:
- INITIAL_STATE seeds missing launches.
- BREAKING_DROP inserts new items and triggers the LiveWireBanner.

```mermaid
flowchart TD
Init(["Initialize EventSource"]) --> Open["onopen -> set 'live'"]
Open --> Message["onmessage -> parse JSON"]
Message --> TypeCheck{"type == INITIAL_STATE?"}
TypeCheck --> |Yes| MergeInitial["Merge unique launches"]
TypeCheck --> |No| Breaking{"type == BREAKING_DROP?"}
Breaking --> |Yes| InsertDrop["Insert drop & set latestDrop"]
Breaking --> |No| Ignore["Ignore malformed frames"]
Message --> Error["onerror -> close & schedule reconnect"]
Error --> Backoff["Exponential backoff up to cap"]
Backoff --> Init
```

**Diagram sources**
- [app/page.tsx:80-142](file://app/page.tsx#L80-L142)

**Section sources**
- [app/page.tsx:80-142](file://app/page.tsx#L80-L142)

### Hero Launchpad and Dual-Lens View
HeroLaunchpad showcases:
- A featured CEO drop with breakthrough specs, market impact analysis, and source dispatch link.
- A valuation radar card with stage, implied multiple, lead investors, and total raised.
- A builder playbook teaser with early wedge quote and unit economics snapshot.

```mermaid
classDiagram
class HeroLaunchpad {
+featuredLaunch
+featuredValuation
+onBookmarkLaunch()
+onBookmarkValuation()
+isLaunchBookmarked
+isValuationBookmarked
+onSelectPlaybook()
}
class CeoLaunch {
+id
+executive_name
+company_name
+headline
+breakthrough_summary
+key_specs
+market_impact
+source_url
+published_at
}
class StartupValuation {
+id
+startup_name
+valuation_usd
+region
+stage
+implied_multiple
+lead_investors
+amount_raised_usd
+founder_profile
+tactical_playbook
}
HeroLaunchpad --> CeoLaunch : "renders"
HeroLaunchpad --> StartupValuation : "renders"
```

**Diagram sources**
- [components/HeroLaunchpad.tsx:28-346](file://components/HeroLaunchpad.tsx#L28-L346)

**Section sources**
- [components/HeroLaunchpad.tsx:28-346](file://components/HeroLaunchpad.tsx#L28-L346)

### Intelligence Grid and Filtering
IntelligenceGrid provides:
- Segmented tabs for All Intelligence, CEO Drops, Valuations & Deals, and Builder Playbooks.
- Inline search and dual-lens region filter (All Regions, India Tech Hubs, Global Labs).
- Deep-link highlight behavior ensuring command palette jumps land visibly.

```mermaid
flowchart TD
Start(["User applies filters"]) --> Tabs["activeTab: all | launches | valuations | playbooks"]
Tabs --> Region["regionFilter: all | india | global"]
Region --> Search["searchQuery: text filter"]
Search --> Compute["Compute filteredLaunches / filteredValuations / filteredPlaybooks"]
Compute --> Render["Render cards with enter animations"]
Render --> Highlight{"highlightId provided?"}
Highlight --> |Yes| Scroll["Smooth scroll to card"]
Highlight --> |No| End(["Idle"])
```

**Diagram sources**
- [components/IntelligenceGrid.tsx:47-95](file://components/IntelligenceGrid.tsx#L47-L95)
- [components/IntelligenceGrid.tsx:103-118](file://components/IntelligenceGrid.tsx#L103-L118)

**Section sources**
- [components/IntelligenceGrid.tsx:35-651](file://components/IntelligenceGrid.tsx#L35-L651)

### Live Wire Banner
LiveWireBanner displays a breaking CEO wire notification with:
- Auto-dismiss after 8 seconds.
- Quick actions to inspect teardown or dismiss.
- Animated countdown rail indicating remaining time.

**Section sources**
- [components/LiveWireBanner.tsx:15-83](file://components/LiveWireBanner.tsx#L15-L83)

### Founder Vault System
FounderVault offers:
- Slide-over drawer with folder filtering (All, Pitch Deck Comps, AI Tech Stack, Product Ideas, Executive Briefings).
- Export engine for Markdown, JSON, and print-ready briefing memos.
- Clipboard copy and deletion of saved items.
- Local-first storage with optional Supabase sync.

```mermaid
flowchart TD
Open(["Open Vault"]) --> Folder["Select folder filter"]
Folder --> List["Render saved items"]
List --> Actions{"Action?"}
Actions --> |Copy| CopyText["Copy title/subtitle/folder/notes"]
Actions --> |Export| Export["Markdown / JSON / Print Memo"]
Actions --> |Delete| Remove["Remove item"]
CopyText --> Close(["Close Vault"])
Export --> Close
Remove --> Close
```

**Diagram sources**
- [components/FounderVault.tsx:54-58](file://components/FounderVault.tsx#L54-L58)
- [components/FounderVault.tsx:140-171](file://components/FounderVault.tsx#L140-L171)
- [components/FounderVault.tsx:207-269](file://components/FounderVault.tsx#L207-L269)

**Section sources**
- [components/FounderVault.tsx:25-285](file://components/FounderVault.tsx#L25-L285)

## Dependency Analysis
TitanPulse depends on:
- Next.js 15 for routing, server components, and build tooling.
- React 19 for component rendering and hooks.
- TypeScript for strict typing across components and data models.
- Supabase client for optional cloud persistence and validation.
- Tailwind CSS v4 for styling and animation utilities.

```mermaid
graph LR
Pkg["package.json"] --> Next["next ^15.1.7"]
Pkg --> React["react ^19.0.0"]
Pkg --> TS["typescript ^5.7.3"]
Pkg --> Supabase["@supabase/supabase-js ^2.49.1"]
Pkg --> Tailwind["tailwindcss ^4.0.6"]
```

**Diagram sources**
- [package.json:11-28](file://package.json#L11-L28)

**Section sources**
- [package.json:1-32](file://package.json#L1-L32)

## Performance Considerations
- SSE reconnection uses exponential backoff capped at 15 seconds to balance responsiveness and server load.
- Command palette computes results from live state using memoization to minimize recomputation.
- Cards use staggered enter animations based on index to improve perceived performance without blocking interactions.
- Relative timestamps update periodically via a shared hook to avoid unnecessary re-renders.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- SSE connection shows “Offline Mode”: Check network connectivity; the dashboard will attempt reconnects up to a threshold before marking offline.
- Command palette returns no results: Ensure the query matches labels, tags, or categories; try scopes like “CEO Drops” or “Valuations”.
- Vault exports not downloading: Verify browser permissions for file downloads and clipboard access when copying text.
- Live Wire Banner not auto-dismissing: Confirm timers are not blocked by background tabs; the banner resets its timer on each new drop.

**Section sources**
- [app/page.tsx:106-132](file://app/page.tsx#L106-L132)
- [components/ExecutiveTopBar.tsx:125-131](file://components/ExecutiveTopBar.tsx#L125-L131)
- [components/LiveWireBanner.tsx:20-25](file://components/LiveWireBanner.tsx#L20-L25)

## Conclusion
TitanPulse delivers an institutional-grade executive intelligence terminal tailored for executives and startup founders. Its real-time streaming, command-driven interface, and founder vault system provide a focused, high-signal workflow for tracking CEO announcements, startup valuations, and founder playbooks. Built on Next.js 15, React 19, and TypeScript, the platform balances production readiness with a terminal-inspired dark theme that emphasizes clarity and speed.

[No sources needed since this section summarizes without analyzing specific files]