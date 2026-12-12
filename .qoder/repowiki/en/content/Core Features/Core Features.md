# Core Features

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [page.tsx](file://app/page.tsx)
- [ExecutiveTopBar.tsx](file://components/ExecutiveTopBar.tsx)
- [IntelligenceGrid.tsx](file://components/IntelligenceGrid.tsx)
- [FounderVault.tsx](file://components/FounderVault.tsx)
- [useVault.ts](file://lib/useVault.ts)
- [route.ts](file://app/api/stream/launches/route.ts)
- [types.ts](file://lib/types.ts)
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
TitanPulse is an executive intelligence terminal that combines real-time CEO announcements, startup valuation comps, and tactical founder playbooks into a cohesive dashboard. The application emphasizes:
- Real-time intelligence via Server-Sent Events (SSE).
- A keyboard-driven command palette for fast search and navigation.
- A local-first Founder Vault with export capabilities.
- An interactive bento grid layout for monitoring market intelligence.

The system is built on Next.js App Router with React client components, TypeScript types, and optional Supabase integration. It provides production-grade UX patterns such as live connection status, accessibility controls, toast feedback, and print-ready briefing exports.

## Project Structure
At a high level, the application is organized around:
- `app/`: Page routes, API routes, and global styles.
- `components/`: UI components including the top bar, intelligence grid, vault drawer, hero launchpad, live wire banner, and playbook modal.
- `lib/`: Shared types, formatting utilities, hooks, initial data, Supabase client, and the vault hook.
- `supabase/migrations/`: Database schema used when Supabase is configured.

```mermaid
graph TB
Dashboard["app/page.tsx<br/>Dashboard state, SSE, toasts"] --> TopBar["components/ExecutiveTopBar.tsx<br/>Ticker, ⌘K palette, vault trigger"]
Dashboard --> Grid["components/IntelligenceGrid.tsx<br/>Bento grid, filters, bookmarks"]
Dashboard --> Hero["components/HeroLaunchpad.tsx<br/>Featured launch & valuation"]
Dashboard --> VaultUI["components/FounderVault.tsx<br/>Drawer UI"]
Dashboard --> VaultHook["lib/useVault.ts<br/>Local storage + Supabase sync"]
Dashboard --> SSE["app/api/stream/launches/route.ts<br/>SSE stream"]
Types["lib/types.ts<br/>CeoLaunch, StartupValuation, VaultItem"] --> Dashboard
Types --> Grid
Types --> VaultHook
```

**Diagram sources**
- [page.tsx:54-364](file://app/page.tsx#L54-L364)
- [ExecutiveTopBar.tsx:70-429](file://components/ExecutiveTopBar.tsx#L70-L429)
- [IntelligenceGrid.tsx:35-649](file://components/IntelligenceGrid.tsx#L35-L649)
- [useVault.ts:43-231](file://lib/useVault.ts#L43-L231)
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [types.ts:6-66](file://lib/types.ts#L6-L66)

**Section sources**
- [README.md:7-113](file://README.md#L7-L113)

## Core Components
This section explains how the core features work together to deliver the executive intelligence experience.

### Real-Time Intelligence Feed with SSE Streaming
- The dashboard connects to `/api/stream/launches` using `EventSource`.
- On connection, it receives an initial state payload containing existing launches.
- Subsequent messages include breaking drops or heartbeats.
- The dashboard deduplicates incoming items by ID and prepends new drops to the feed.
- Connection states are tracked (`connecting`, `live`, `reconnecting`, `offline`) and exposed to the top bar.

```mermaid
sequenceDiagram
participant Client as "Dashboard (page.tsx)"
participant SSE as "SSE Route (route.ts)"
participant Stream as "ReadableStream"
Client->>SSE : GET /api/stream/launches
SSE-->>Client : INITIAL_STATE { launches }
SSE-->>Client : BREAKING_DROP { drop }
SSE-->>Client : HEARTBEAT { timestamp }
Note over Client,SSE : Exponential backoff reconnect on error
```

**Diagram sources**
- [page.tsx:80-142](file://app/page.tsx#L80-L142)
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)

**Section sources**
- [page.tsx:80-142](file://app/page.tsx#L80-L142)
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)

### Executive Command Palette with Keyboard Navigation (⌘K)
- Pressing `⌘K` or `Ctrl+K` opens the command palette overlay.
- The palette builds its result set from the live launches and valuations.
- Users can navigate results with arrow keys, select with Enter, and close with Escape.
- Selecting a launch scrolls to the hero; selecting a valuation/playbook highlights the corresponding card in the grid.

```mermaid
flowchart TD
Start(["Open Palette"]) --> BuildResults["Build palette items from live launches & valuations"]
BuildResults --> Filter["Filter by query text"]
Filter --> Navigate{"Arrow Up/Down?"}
Navigate --> |Yes| MoveIndex["Update active index"]
Navigate --> |No| Select{"Enter pressed?"}
MoveIndex --> Navigate
Select --> |Yes| Dispatch["Dispatch selection with kind, id, label"]
Select --> |No| WaitInput["Wait for input"]
Dispatch --> ClosePalette["Close palette"]
ClosePalette --> End(["Done"])
```

**Diagram sources**
- [ExecutiveTopBar.tsx:85-160](file://components/ExecutiveTopBar.tsx#L85-L160)
- [page.tsx:149-162](file://app/page.tsx#L149-L162)

**Section sources**
- [ExecutiveTopBar.tsx:85-160](file://components/ExecutiveTopBar.tsx#L85-L160)
- [page.tsx:149-162](file://app/page.tsx#L149-L162)

### Founder Vault System with Local Storage and Export
- The vault stores bookmarked items locally using `localStorage`.
- If Supabase is configured, the hook attempts background sync but keeps local state as source of truth.
- Users can add/remove bookmarks, filter by folder, copy item text, and export to JSON, Markdown, or print a briefing memo.
- The vault drawer locks body scroll and responds to Escape to close.

```mermaid
classDiagram
class UseVault {
+items
+itemCount
+isOpen
+setIsOpen()
+selectedFolder
+setSelectedFolder()
+addItem(item)
+removeItem(id)
+isBookmarked(entityId)
+toggleBookmark(entityId, entityType, title, subtitle, folderName, metadata)
+exportAsJSON()
+exportAsMarkdown()
+printBriefing()
}
class FounderVaultUI {
+filteredItems
+handleCopyText(item)
}
UseVault <.. FounderVaultUI : "provides state & actions"
```

**Diagram sources**
- [useVault.ts:43-231](file://lib/useVault.ts#L43-L231)
- [FounderVault.tsx:25-285](file://components/FounderVault.tsx#L25-L285)

**Section sources**
- [useVault.ts:43-231](file://lib/useVault.ts#L43-L231)
- [FounderVault.tsx:25-285](file://components/FounderVault.tsx#L25-L285)

### Interactive Dashboard with Bento Grid Layout
- The dashboard composes the top bar, hero launchpad, intelligence grid, vault drawer, playbook modal, and live wire banner.
- The bento grid supports tabs: All Intelligence, CEO Drops, Valuations & Deals, Builder Playbooks.
- Filters include region lens (All Regions, India Tech Hubs, Global Labs) and inline search.
- Cards support bookmarking, sharing, and deep-link highlighting.

```mermaid
flowchart TD
GridStart(["Render IntelligenceGrid"]) --> Tabs["Select tab: all | launches | valuations | playbooks"]
Tabs --> RegionLens["Apply region filter"]
RegionLens --> Search["Apply search query"]
Search --> RenderCards["Render filtered cards"]
RenderCards --> Bookmark{"User clicks bookmark?"}
Bookmark --> |Yes| ToggleVault["Toggle vault entry"]
Bookmark --> |No| Share{"User clicks share?"}
Share --> |Yes| CopyLink["Copy share link"]
Share --> |No| Inspect{"Playbook card clicked?"}
Inspect --> |Yes| OpenModal["Open playbook modal"]
Inspect --> |No| End(["Idle"])
```

**Diagram sources**
- [IntelligenceGrid.tsx:47-157](file://components/IntelligenceGrid.tsx#L47-L157)
- [IntelligenceGrid.tsx:287-649](file://components/IntelligenceGrid.tsx#L287-L649)

**Section sources**
- [IntelligenceGrid.tsx:47-157](file://components/IntelligenceGrid.tsx#L47-L157)
- [IntelligenceGrid.tsx:287-649](file://components/IntelligenceGrid.tsx#L287-L649)

## Architecture Overview
The dashboard orchestrates multiple subsystems:
- Data ingestion via SSE.
- UI composition through React components.
- State management for live feeds, vault, and user interactions.
- Optional Supabase integration for background sync.

```mermaid
graph TB
subgraph "Frontend"
P["page.tsx"]
T["ExecutiveTopBar.tsx"]
G["IntelligenceGrid.tsx"]
V["FounderVault.tsx"]
H["HeroLaunchpad.tsx"]
L["LiveWireBanner.tsx"]
end
subgraph "Backend"
S["/api/stream/launches (route.ts)"]
end
subgraph "Storage"
LS["LocalStorage"]
SB["Supabase (optional)"]
end
P --> S
P --> T
P --> G
P --> V
P --> H
P --> L
V --> LS
V --> SB
```

**Diagram sources**
- [page.tsx:54-364](file://app/page.tsx#L54-L364)
- [ExecutiveTopBar.tsx:70-429](file://components/ExecutiveTopBar.tsx#L70-L429)
- [IntelligenceGrid.tsx:35-649](file://components/IntelligenceGrid.tsx#L35-L649)
- [FounderVault.tsx:25-285](file://components/FounderVault.tsx#L25-L285)
- [useVault.ts:43-231](file://lib/useVault.ts#L43-L231)
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)

## Detailed Component Analysis

### Real-Time Intelligence Feed
- The dashboard initializes an `EventSource` to `/api/stream/launches`.
- It handles `INITIAL_STATE` and `BREAKING_DROP` events, updating the launches array while preventing duplicates.
- Connection errors trigger exponential backoff reconnection up to a threshold; beyond that, the state becomes offline.
- Toast notifications provide feedback for live wire injection and other user actions.

```mermaid
sequenceDiagram
participant Dashboard as "page.tsx"
participant EventSource as "EventSource"
participant SSE as "route.ts"
Dashboard->>EventSource : Connect to /api/stream/launches
EventSource-->>Dashboard : onopen -> setConnectionState('live')
EventSource-->>Dashboard : onmessage(INITIAL_STATE)
EventSource-->>Dashboard : onmessage(BREAKING_DROP)
EventSource-->>Dashboard : onerror -> reconnect with backoff
Dashboard->>SSE : POST manual injection (optional)
```

**Diagram sources**
- [page.tsx:80-142](file://app/page.tsx#L80-L142)
- [route.ts:193-224](file://app/api/stream/launches/route.ts#L193-L224)

**Section sources**
- [page.tsx:80-142](file://app/page.tsx#L80-L142)
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)

### Executive Command Palette
- The palette listens for `⌘K`/`Ctrl+K` and toggles visibility.
- It constructs palette items from live launches and valuations, categorizing them by type and tag.
- Arrow key navigation updates the active index; Enter selects and closes the palette.
- Selection dispatches a handler to either scroll to the hero or highlight a grid card.

```mermaid
sequenceDiagram
participant User as "User"
participant TopBar as "ExecutiveTopBar.tsx"
participant Dashboard as "page.tsx"
User->>TopBar : Press ⌘K
TopBar->>TopBar : Open palette, focus input
User->>TopBar : Type query
TopBar->>TopBar : Filter results
User->>TopBar : ArrowUp/ArrowDown
TopBar->>TopBar : Update active index
User->>TopBar : Press Enter
TopBar->>Dashboard : onSearchSelect({kind, id, label})
Dashboard->>Dashboard : Scroll or highlight card
```

**Diagram sources**
- [ExecutiveTopBar.tsx:85-160](file://components/ExecutiveTopBar.tsx#L85-L160)
- [page.tsx:149-162](file://app/page.tsx#L149-L162)

**Section sources**
- [ExecutiveTopBar.tsx:85-160](file://components/ExecutiveTopBar.tsx#L85-L160)
- [page.tsx:149-162](file://app/page.tsx#L149-L162)

### Founder Vault System
- The vault hook loads items from `localStorage`, falling back to default items if none exist.
- It persists changes to `localStorage` and optionally syncs to Supabase.
- The UI provides folder filtering, copy-to-clipboard, delete, and export functions.
- Export formats include JSON, Markdown, and print-friendly briefing.

```mermaid
flowchart TD
Load["Load vault items"] --> LocalCheck{"localStorage has items?"}
LocalCheck --> |Yes| UseLocal["Use stored items"]
LocalCheck --> |No| UseDefault["Use default items"]
UseLocal --> SyncCheck{"Supabase configured?"}
UseDefault --> SyncCheck
SyncCheck --> |Yes| FetchRemote["Fetch remote items (background)"]
SyncCheck --> |No| Idle["Idle"]
FetchRemote --> Idle
Idle --> Actions["Add/Remove/Toggle/Export"]
```

**Diagram sources**
- [useVault.ts:49-76](file://lib/useVault.ts#L49-L76)
- [useVault.ts:78-161](file://lib/useVault.ts#L78-L161)
- [useVault.ts:163-213](file://lib/useVault.ts#L163-L213)

**Section sources**
- [useVault.ts:49-76](file://lib/useVault.ts#L49-L76)
- [useVault.ts:78-161](file://lib/useVault.ts#L78-L161)
- [useVault.ts:163-213](file://lib/useVault.ts#L163-L213)
- [FounderVault.tsx:25-285](file://components/FounderVault.tsx#L25-L285)

### Interactive Dashboard and Bento Grid
- The dashboard manages state for launches, valuations, selected playbook, incoming live drop, simulation mode, connection state, toasts, and highlight target.
- The bento grid renders three primary card sets: CEO drops, startup valuations, and under-30 founder playbooks.
- Filtering logic applies region lens and search queries across each dataset.
- Deep-link highlighting ensures the selected card is visible and smoothly scrolled into view.

```mermaid
flowchart TD
Init["Initialize dashboard state"] --> SSEConnect["Connect SSE stream"]
SSEConnect --> HandleEvents["Handle INITIAL_STATE & BREAKING_DROP"]
HandleEvents --> UpdateFeed["Update launches array"]
UpdateFeed --> RenderGrid["Render IntelligenceGrid"]
RenderGrid --> ApplyFilters["Apply tab, region, search filters"]
ApplyFilters --> RenderCards["Render cards"]
RenderCards --> Interactions{"User interaction"}
Interactions --> |Bookmark| ToggleVault["Toggle vault entry"]
Interactions --> |Share| CopyLink["Copy share link"]
Interactions --> |Inspect| OpenModal["Open playbook modal"]
Interactions --> |Highlight| ScrollCard["Scroll to highlighted card"]
```

**Diagram sources**
- [page.tsx:54-364](file://app/page.tsx#L54-L364)
- [IntelligenceGrid.tsx:47-157](file://components/IntelligenceGrid.tsx#L47-L157)
- [IntelligenceGrid.tsx:287-649](file://components/IntelligenceGrid.tsx#L287-L649)

**Section sources**
- [page.tsx:54-364](file://app/page.tsx#L54-L364)
- [IntelligenceGrid.tsx:47-157](file://components/IntelligenceGrid.tsx#L47-L157)
- [IntelligenceGrid.tsx:287-649](file://components/IntelligenceGrid.tsx#L287-L649)

## Dependency Analysis
Key dependencies and relationships:
- `page.tsx` depends on components and hooks to compose the dashboard.
- `ExecutiveTopBar.tsx` depends on types and formatting utilities.
- `IntelligenceGrid.tsx` depends on types, formatting, and hooks.
- `FounderVault.tsx` depends on `useVault.ts` and formatting/hook utilities.
- `useVault.ts` depends on `types.ts` and optional Supabase client.
- `route.ts` depends on `types.ts` and initial data.

```mermaid
graph LR
page_tsx["app/page.tsx"] --> exec_topbar["components/ExecutiveTopBar.tsx"]
page_tsx --> intel_grid["components/IntelligenceGrid.tsx"]
page_tsx --> founder_vault_ui["components/FounderVault.tsx"]
founder_vault_ui --> use_vault["lib/useVault.ts"]
use_vault --> types_ts["lib/types.ts"]
intel_grid --> types_ts
exec_topbar --> types_ts
route_ts["app/api/stream/launches/route.ts"] --> types_ts
```

**Diagram sources**
- [page.tsx:54-364](file://app/page.tsx#L54-L364)
- [ExecutiveTopBar.tsx:70-429](file://components/ExecutiveTopBar.tsx#L70-L429)
- [IntelligenceGrid.tsx:35-649](file://components/IntelligenceGrid.tsx#L35-L649)
- [FounderVault.tsx:25-285](file://components/FounderVault.tsx#L25-L285)
- [useVault.ts:43-231](file://lib/useVault.ts#L43-L231)
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [types.ts:6-66](file://lib/types.ts#L6-L66)

**Section sources**
- [page.tsx:54-364](file://app/page.tsx#L54-L364)
- [ExecutiveTopBar.tsx:70-429](file://components/ExecutiveTopBar.tsx#L70-L429)
- [IntelligenceGrid.tsx:35-649](file://components/IntelligenceGrid.tsx#L35-L649)
- [FounderVault.tsx:25-285](file://components/FounderVault.tsx#L25-L285)
- [useVault.ts:43-231](file://lib/useVault.ts#L43-L231)
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [types.ts:6-66](file://lib/types.ts#L6-L66)

## Performance Considerations
- SSE reconnection uses exponential backoff capped at a maximum delay to avoid overwhelming the server during network instability.
- The SSE route sends periodic heartbeats and unique simulated drops, ensuring clients receive regular updates without flooding.
- The vault persists to `localStorage` synchronously; large datasets may impact performance, so consider pagination or indexing strategies if scaling.
- The bento grid recomputes filtered lists using `useMemo` to minimize unnecessary recalculations.
- Highlighting and smooth scrolling are debounced and scoped to prevent layout thrashing.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- SSE not connecting:
  - Check browser console for network errors.
  - Verify the SSE endpoint returns proper headers and event frames.
  - Confirm connection state transitions from `connecting` to `live`; if stuck in `offline`, inspect backend availability.
- Command palette not opening:
  - Ensure keyboard listeners are attached and not blocked by overlays.
  - Validate that `⌘K`/`Ctrl+K` triggers the palette toggle.
- Vault not persisting:
  - Confirm `localStorage` is available and not blocked by privacy settings.
  - If Supabase is configured, verify credentials and RLS policies.
- Grid filters not working:
  - Reset filters using the provided reset action.
  - Validate search query normalization and region filter logic.

**Section sources**
- [page.tsx:80-142](file://app/page.tsx#L80-L142)
- [ExecutiveTopBar.tsx:85-160](file://components/ExecutiveTopBar.tsx#L85-L160)
- [useVault.ts:49-76](file://lib/useVault.ts#L49-L76)
- [IntelligenceGrid.tsx:97-118](file://components/IntelligenceGrid.tsx#L97-L118)

## Conclusion
TitanPulse integrates real-time intelligence streaming, a powerful command palette, a local-first vault with export tools, and an interactive bento grid to create a cohesive executive intelligence experience. The architecture balances immediate responsiveness with robust UX patterns, enabling users to monitor market signals, search content efficiently, organize bookmarks, and export reports seamlessly.

[No sources needed since this section summarizes without analyzing specific files]