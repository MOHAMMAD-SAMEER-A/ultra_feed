# Component Hierarchy & Layout Architecture

<cite>
**Referenced Files in This Document**
- [app/layout.tsx](file://app/layout.tsx)
- [app/page.tsx](file://app/page.tsx)
- [components/ExecutiveTopBar.tsx](file://components/ExecutiveTopBar.tsx)
- [components/HeroLaunchpad.tsx](file://components/HeroLaunchpad.tsx)
- [components/IntelligenceGrid.tsx](file://components/IntelligenceGrid.tsx)
- [components/LiveWireBanner.tsx](file://components/LiveWireBanner.tsx)
- [components/PlaybookModal.tsx](file://components/PlaybookModal.tsx)
- [components/FounderVault.tsx](file://components/FounderVault.tsx)
- [lib/types.ts](file://lib/types.ts)
- [lib/hooks.ts](file://lib/hooks.ts)
- [lib/useVault.ts](file://lib/useVault.ts)
- [lib/format.ts](file://lib/format.ts)
- [app/globals.css](file://app/globals.css)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Dependency Analysis](#dependency-analysis)
7. [Performance Considerations](#performance-considerations)
8. [Responsive Design Approach](#responsive-design-approach)
9. [Troubleshooting Guide](#troubleshooting-guide)
10. [Conclusion](#conclusion)

## Introduction
TitanPulse is a Next.js App Router dashboard that presents institutional-grade executive intelligence and startup valuation data. The application composes a root layout with global fonts, metadata, and dark terminal styling, then renders a client-side dashboard page that orchestrates real-time wire updates, search, bookmarking, and deep-link navigation.

The main dashboard page acts as the state hub: it owns live wire data, connection state, vault interactions, toast notifications, and UI orchestration for the top bar, hero launchpad, intelligence grid, playbook modal, founder vault drawer, and live wire banner. Components communicate primarily through props and callbacks; shared domain types are centralized under `lib/types.ts`, while reusable hooks and formatting utilities live under `lib/hooks.ts` and `lib/format.ts`.

## Project Structure
At a high level:
- `app/layout.tsx` defines global metadata, viewport, fonts, and base body styles.
- `app/page.tsx` is the client-side dashboard entry point.
- `components/*` contains presentational and interactive UI components.
- `lib/*` holds shared types, hooks, formatting helpers, and local-first vault persistence.
- `app/globals.css` provides Tailwind theme variables, animations, and terminal-style visuals.

```mermaid
graph TB
RootLayout["Root Layout<br/>app/layout.tsx"] --> DashboardPage["Dashboard Page<br/>app/page.tsx"]
DashboardPage --> ExecutiveTopBar["ExecutiveTopBar<br/>components/ExecutiveTopBar.tsx"]
DashboardPage --> HeroLaunchpad["HeroLaunchpad<br/>components/HeroLaunchpad.tsx"]
DashboardPage --> IntelligenceGrid["IntelligenceGrid<br/>components/IntelligenceGrid.tsx"]
DashboardPage --> LiveWireBanner["LiveWireBanner<br/>components/LiveWireBanner.tsx"]
DashboardPage --> PlaybookModal["PlaybookModal<br/>components/PlaybookModal.tsx"]
DashboardPage --> FounderVault["FounderVault<br/>components/FounderVault.tsx"]
DashboardPage --> UseVault["useVault Hook<br/>lib/useVault.ts"]
DashboardPage --> Types["Domain Types<br/>lib/types.ts"]
DashboardPage --> Hooks["Shared Hooks<br/>lib/hooks.ts"]
DashboardPage --> Format["Formatting Helpers<br/>lib/format.ts"]
RootLayout --> GlobalCSS["Global Styles<br/>app/globals.css"]
```

**Diagram sources**
- [app/layout.tsx:1-78](file://app/layout.tsx#L1-L78)
- [app/page.tsx:1-455](file://app/page.tsx#L1-L455)
- [components/ExecutiveTopBar.tsx:1-429](file://components/ExecutiveTopBar.tsx#L1-L429)
- [components/HeroLaunchpad.tsx:1-346](file://components/HeroLaunchpad.tsx#L1-L346)
- [components/IntelligenceGrid.tsx:1-651](file://components/IntelligenceGrid.tsx#L1-L651)
- [components/LiveWireBanner.tsx:1-83](file://components/LiveWireBanner.tsx#L1-L83)
- [components/PlaybookModal.tsx:1-201](file://components/PlaybookModal.tsx#L1-L201)
- [components/FounderVault.tsx:1-285](file://components/FounderVault.tsx#L1-L285)
- [lib/types.ts:1-77](file://lib/types.ts#L1-L77)
- [lib/hooks.ts:1-36](file://lib/hooks.ts#L1-L36)
- [lib/format.ts:1-67](file://lib/format.ts#L1-L67)
- [app/globals.css:1-270](file://app/globals.css#L1-L270)

**Section sources**
- [app/layout.tsx:1-78](file://app/layout.tsx#L1-L78)
- [app/page.tsx:1-455](file://app/page.tsx#L1-L455)
- [app/globals.css:1-270](file://app/globals.css#L1-L270)

## Core Components
- Root Layout (`app/layout.tsx`)
  - Provides Next.js metadata (title, description, Open Graph, Twitter), viewport configuration, Google Fonts via CSS variables, and global body styling.
  - Sets the dark terminal canvas and selection colors at the HTML/body level.

- Dashboard Page (`app/page.tsx`)
  - Client component orchestrating:
    - Real-time SSE stream to `/api/stream/launches` with exponential backoff.
    - Local state for launches, valuations, selected playbook, incoming live drop, simulation flag, connection state, toasts, and highlight target.
    - Vault integration via `useVault()` for bookmark toggling and persistence.
    - Command palette deep-link highlighting and smooth scrolling.
    - Composition of all UI components: `ExecutiveTopBar`, `HeroLaunchpad`, `IntelligenceGrid`, `LiveWireBanner`, `PlaybookModal`, `FounderVault`.

- Executive Top Bar (`components/ExecutiveTopBar.tsx`)
  - Financial marquee ticker and sticky header.
  - Keyboard-driven command palette with scope chips, arrow navigation, and result selection callback.
  - Displays live SSE status pill and opens the Founder Vault.

- Hero Launchpad (`components/HeroLaunchpad.tsx`)
  - Asymmetric split layout presenting the featured CEO launch dossier and two right-column cards: valuation radar and founder playbook preview.
  - Handles share-to-clipboard and bookmark toggles via parent callbacks.

- Intelligence Grid (`components/IntelligenceGrid.tsx`)
  - Segmented control tabs: All, CEO Drops, Valuations & Deals, Builder Playbooks.
  - Inline search and region lens filters.
  - Renders cards for launches, valuations, and playbooks with bookmark/share actions and optional simulated drop injection.
  - Supports deep-link highlighting and auto-scroll to targeted card.

- Live Wire Banner (`components/LiveWireBanner.tsx`)
  - Auto-dismissing notification for breaking CEO drops with countdown rail.
  - Actions to dismiss or view the latest drop.

- Playbook Modal (`components/PlaybookModal.tsx`)
  - Full teardown modal for tactical playbooks with copy-to-clipboard, bookmark, and ESC handling.

- Founder Vault (`components/FounderVault.tsx`)
  - Slide-over drawer listing saved dossiers with folder filtering, export to JSON/Markdown, print briefing, and item deletion.

**Section sources**
- [app/layout.tsx:1-78](file://app/layout.tsx#L1-L78)
- [app/page.tsx:1-455](file://app/page.tsx#L1-L455)
- [components/ExecutiveTopBar.tsx:1-429](file://components/ExecutiveTopBar.tsx#L1-L429)
- [components/HeroLaunchpad.tsx:1-346](file://components/HeroLaunchpad.tsx#L1-L346)
- [components/IntelligenceGrid.tsx:1-651](file://components/IntelligenceGrid.tsx#L1-L651)
- [components/LiveWireBanner.tsx:1-83](file://components/LiveWireBanner.tsx#L1-L83)
- [components/PlaybookModal.tsx:1-201](file://components/PlaybookModal.tsx#L1-L201)
- [components/FounderVault.tsx:1-285](file://components/FounderVault.tsx#L1-L285)

## Architecture Overview
The dashboard follows a unidirectional data flow pattern:
- Parent state lives in `app/page.tsx`.
- Child components receive data via props and emit events via callbacks.
- Shared domain models are defined in `lib/types.ts`.
- Local-first persistence and cross-cutting concerns are encapsulated in `lib/useVault.ts` and `lib/hooks.ts`.
- Presentation helpers are isolated in `lib/format.ts`.
- Global visual system is provided by `app/globals.css`.

```mermaid
sequenceDiagram
participant SSE as "SSE Stream"
participant Page as "Dashboard Page"
participant Grid as "IntelligenceGrid"
participant Banner as "LiveWireBanner"
participant Vault as "useVault"
SSE-->>Page : BREAKING_DROP / INITIAL_STATE
Page->>Page : setLaunches()
Page->>Page : setIncomingLiveDrop()
Page->>Banner : latestDrop prop
Page->>Grid : launches + valuations props
Page->>Vault : toggleBookmark() on user action
Vault-->>Page : added | removed
Page->>Page : pushToast()
```

**Diagram sources**
- [app/page.tsx:80-142](file://app/page.tsx#L80-L142)
- [components/LiveWireBanner.tsx:15-25](file://components/LiveWireBanner.tsx#L15-L25)
- [components/IntelligenceGrid.tsx:35-46](file://components/IntelligenceGrid.tsx#L35-L46)
- [lib/useVault.ts:136-161](file://lib/useVault.ts#L136-L161)

## Detailed Component Analysis

### Root Layout: Global Context and Styling
- Metadata and SEO: title templates, description, keywords, authors, robots, Open Graph, and Twitter card.
- Viewport: device-width, initial scale, and theme color.
- Fonts: Inter and JetBrains Mono injected as CSS variables for Tailwind theme usage.
- Body: dark background, text color, antialiasing, and selection styling.

```mermaid
flowchart TD
Start(["Root Layout"]) --> Meta["Set Metadata<br/>Title, Description, OG, Twitter"]
Meta --> Viewport["Configure Viewport<br/>Width, Scale, Theme Color"]
Viewport --> Fonts["Load Fonts<br/>Inter + JetBrains Mono"]
Fonts --> Body["Render HTML/Body<br/>Global Dark Terminal Styles"]
Body --> End(["Children Rendered"])
```

**Diagram sources**
- [app/layout.tsx:19-63](file://app/layout.tsx#L19-L63)
- [app/layout.tsx:65-78](file://app/layout.tsx#L65-L78)

**Section sources**
- [app/layout.tsx:1-78](file://app/layout.tsx#L1-L78)

### Dashboard Page: State Hub and Orchestration
Responsibilities:
- Manages SSE connection lifecycle and error handling with exponential backoff.
- Maintains UI state for toasts, highlights, simulation, and selected playbook.
- Bridges component interactions:
  - `ExecutiveTopBar`: receives data and connection status, triggers vault open and search selection.
  - `HeroLaunchpad`: receives featured items and bookmark handlers.
  - `IntelligenceGrid`: receives full datasets and actions for bookmarking, inspection, and simulation.
  - `LiveWireBanner`: receives latest drop and dismissal/view actions.
  - `PlaybookModal`: receives selected valuation and bookmark handler.
  - `FounderVault`: receives entire vault hook instance.

```mermaid
classDiagram
class DashboardPage {
+launches
+valuations
+selectedPlaybook
+incomingLiveDrop
+isSimulating
+connectionState
+toasts
+highlightId
+pushToast()
+handleBookmarkLaunch()
+handleBookmarkValuation()
+handleInjectSimulatedDrop()
+scrollToHero()
+handleSearchSelect()
}
class ExecutiveTopBar {
+onOpenVault()
+onSearchSelect()
}
class HeroLaunchpad {
+onBookmarkLaunch()
+onBookmarkValuation()
+onSelectPlaybook()
}
class IntelligenceGrid {
+onBookmarkLaunch()
+onBookmarkValuation()
+onInspectPlaybook()
+onInjectSimulatedDrop()
}
class LiveWireBanner {
+onDismiss()
+onView()
}
class PlaybookModal {
+onClose()
+onBookmark()
}
class FounderVault {
+isOpen
+setIsOpen()
+toggleBookmark()
}
DashboardPage --> ExecutiveTopBar : "props + callbacks"
DashboardPage --> HeroLaunchpad : "props + callbacks"
DashboardPage --> IntelligenceGrid : "props + callbacks"
DashboardPage --> LiveWireBanner : "props + callbacks"
DashboardPage --> PlaybookModal : "props + callbacks"
DashboardPage --> FounderVault : "vault hook instance"
```

**Diagram sources**
- [app/page.tsx:54-364](file://app/page.tsx#L54-L364)
- [components/ExecutiveTopBar.tsx:20-27](file://components/ExecutiveTopBar.tsx#L20-L27)
- [components/HeroLaunchpad.tsx:18-26](file://components/HeroLaunchpad.tsx#L18-L26)
- [components/IntelligenceGrid.tsx:19-30](file://components/IntelligenceGrid.tsx#L19-L30)
- [components/LiveWireBanner.tsx:7-11](file://components/LiveWireBanner.tsx#L7-L11)
- [components/PlaybookModal.tsx:19-24](file://components/PlaybookModal.tsx#L19-L24)
- [components/FounderVault.tsx:21-23](file://components/FounderVault.tsx#L21-L23)

**Section sources**
- [app/page.tsx:1-455](file://app/page.tsx#L1-L455)

### Executive Top Bar: Marquee, Header, and Command Palette
Key behaviors:
- Ticker marquee displays financial signals.
- Sticky header shows brand identity, command palette trigger, live SSE status, and vault button.
- Command palette supports keyboard navigation, scopes, and result selection via `onSearchSelect`.

```mermaid
flowchart TD
OpenPalette["Open Command Palette"] --> BuildItems["Build Palette Items from Live Data"]
BuildItems --> FilterResults["Filter Results by Query"]
FilterResults --> Navigate["Arrow Navigation + Enter Select"]
Navigate --> Callback["onSearchSelect(item)"]
Callback --> ClosePalette["Close Palette"]
```

**Diagram sources**
- [components/ExecutiveTopBar.tsx:70-146](file://components/ExecutiveTopBar.tsx#L70-L146)
- [components/ExecutiveTopBar.tsx:308-425](file://components/ExecutiveTopBar.tsx#L308-L425)

**Section sources**
- [components/ExecutiveTopBar.tsx:1-429](file://components/ExecutiveTopBar.tsx#L1-L429)

### Hero Launchpad: Featured Dossier and Companion Cards
Key behaviors:
- Presents the featured CEO launch with specs, market impact, and source link.
- Right column includes valuation radar and founder playbook preview.
- Share and bookmark actions delegate to parent callbacks.

```mermaid
flowchart TD
Props["Props: featuredLaunch, featuredValuation"] --> RenderDossier["Render Featured Dossier Card"]
Props --> RenderRadar["Render Valuation Radar Card"]
Props --> RenderPlaybook["Render Founder Playbook Preview"]
RenderDossier --> BookmarkLaunch["onBookmarkLaunch(featuredLaunch)"]
RenderRadar --> BookmarkValuation["onBookmarkValuation(featuredValuation)"]
RenderPlaybook --> InspectPlaybook["onSelectPlaybook(featuredValuation)"]
```

**Diagram sources**
- [components/HeroLaunchpad.tsx:28-36](file://components/HeroLaunchpad.tsx#L28-L36)
- [components/HeroLaunchpad.tsx:96-117](file://components/HeroLaunchpad.tsx#L96-L117)
- [components/HeroLaunchpad.tsx:218-229](file://components/HeroLaunchpad.tsx#L218-L229)
- [components/HeroLaunchpad.tsx:331-338](file://components/HeroLaunchpad.tsx#L331-L338)

**Section sources**
- [components/HeroLaunchpad.tsx:1-346](file://components/HeroLaunchpad.tsx#L1-L346)

### Intelligence Grid: Tabs, Filters, and Deep-Link Highlighting
Key behaviors:
- Tabbed interface for All, CEO Drops, Valuations & Deals, Builder Playbooks.
- Search input and region lens filter results.
- Cards support bookmark/share and optional playbook inspection.
- Highlights and smooth-scrolls to a specific card when requested by parent.

```mermaid
flowchart TD
Input["User Input: Tabs, Search, Region Lens"] --> Compute["Compute filteredLaunches/filteredValuations/filteredPlaybooks"]
Compute --> RenderCards["Render Cards per Active Tab"]
RenderCards --> Actions["Bookmark / Share / Inspect Playbook"]
Highlight["Parent highlightId"] --> EnsureVisible["Ensure Card Visible (Reset Filters if Needed)"]
EnsureVisible --> SmoothScroll["Smooth Scroll to Card"]
```

**Diagram sources**
- [components/IntelligenceGrid.tsx:47-95](file://components/IntelligenceGrid.tsx#L47-L95)
- [components/IntelligenceGrid.tsx:103-118](file://components/IntelligenceGrid.tsx#L103-L118)
- [components/IntelligenceGrid.tsx:158-284](file://components/IntelligenceGrid.tsx#L158-L284)
- [components/IntelligenceGrid.tsx:287-647](file://components/IntelligenceGrid.tsx#L287-L647)

**Section sources**
- [components/IntelligenceGrid.tsx:1-651](file://components/IntelligenceGrid.tsx#L1-L651)

### Live Wire Banner: Auto-Dismiss Notification
Key behaviors:
- Shows a breaking CEO drop with an 8-second countdown rail.
- Dismisses automatically or via user action.
- Delegates viewing to parent via `onView`.

```mermaid
flowchart TD
LatestDrop["latestDrop prop"] --> ShowBanner{"Is Drop Present?"}
ShowBanner --> |Yes| Countdown["Start 8s Countdown"]
Countdown --> Dismiss["onDismiss()"]
ShowBanner --> |No| Hide["Return null"]
UserAction["View Action"] --> onView["onView(latestDrop)"]
```

**Diagram sources**
- [components/LiveWireBanner.tsx:15-25](file://components/LiveWireBanner.tsx#L15-L25)
- [components/LiveWireBanner.tsx:29-80](file://components/LiveWireBanner.tsx#L29-L80)

**Section sources**
- [components/LiveWireBanner.tsx:1-83](file://components/LiveWireBanner.tsx#L1-L83)

### Playbook Modal: Tactical Teardown Overlay
Key behaviors:
- Renders full tactical playbook details when available.
- Supports copy-to-clipboard, bookmark, and ESC close.
- Locks body scroll while open.

```mermaid
flowchart TD
PropCheck{"valuation.tactical_playbook exists?"} --> |No| ReturnNull["Return null"]
PropCheck --> |Yes| RenderModal["Render Modal Content"]
RenderModal --> Actions["Copy Teardown / Bookmark / Close"]
Actions --> ESC["ESC closes modal"]
```

**Diagram sources**
- [components/PlaybookModal.tsx:26-47](file://components/PlaybookModal.tsx#L26-L47)
- [components/PlaybookModal.tsx:51-57](file://components/PlaybookModal.tsx#L51-L57)
- [components/PlaybookModal.tsx:59-199](file://components/PlaybookModal.tsx#L59-L199)

**Section sources**
- [components/PlaybookModal.tsx:1-201](file://components/PlaybookModal.tsx#L1-L201)

### Founder Vault: Local-First Dossier Drawer
Key behaviors:
- Opens/closes drawer and locks body scroll.
- Filters items by folder and supports export/print.
- Integrates with `useVault` for add/remove/bookmark operations.

```mermaid
flowchart TD
OpenDrawer["Open Drawer"] --> LoadItems["Load Items from useVault"]
LoadItems --> FilterByFolder["Filter by Selected Folder"]
FilterByFolder --> ListItems["List Saved Dossiers"]
ListItems --> ExportActions["Export JSON / Markdown / Print"]
ListItems --> DeleteItem["Delete Item"]
```

**Diagram sources**
- [components/FounderVault.tsx:25-52](file://components/FounderVault.tsx#L25-L52)
- [components/FounderVault.tsx:54-66](file://components/FounderVault.tsx#L54-L66)
- [components/FounderVault.tsx:68-281](file://components/FounderVault.tsx#L68-L281)

**Section sources**
- [components/FounderVault.tsx:1-285](file://components/FounderVault.tsx#L1-L285)

## Dependency Analysis
Component relationships and data flow:
- `app/page.tsx` depends on:
  - Domain types: `CeoLaunch`, `StartupValuation`, `VaultItem`.
  - Initial data constants: `INITIAL_CEO_LAUNCHES`, `INITIAL_STARTUP_VALUATIONS`.
  - Formatting helpers: `truncate`, `formatCurrency`, `formatRelativeTime`, `copyToClipboard`.
  - Hooks: `useVault`, `useRelativeNow`, `useLockBodyScroll`.
  - Components: `ExecutiveTopBar`, `HeroLaunchpad`, `IntelligenceGrid`, `LiveWireBanner`, `PlaybookModal`, `FounderVault`.

```mermaid
graph LR
Page["app/page.tsx"] --> Types["lib/types.ts"]
Page --> InitialData["lib/initialData.ts"]
Page --> Format["lib/format.ts"]
Page --> Hooks["lib/hooks.ts"]
Page --> UseVault["lib/useVault.ts"]
Page --> ExecTopBar["components/ExecutiveTopBar.tsx"]
Page --> HeroLP["components/HeroLaunchpad.tsx"]
Page --> IntelGrid["components/IntelligenceGrid.tsx"]
Page --> LiveBanner["components/LiveWireBanner.tsx"]
Page --> Playbook["components/PlaybookModal.tsx"]
Page --> VaultDrawer["components/FounderVault.tsx"]
```

**Diagram sources**
- [app/page.tsx:1-14](file://app/page.tsx#L1-L14)
- [lib/types.ts:1-77](file://lib/types.ts#L1-L77)
- [lib/format.ts:1-67](file://lib/format.ts#L1-L67)
- [lib/hooks.ts:1-36](file://lib/hooks.ts#L1-L36)
- [lib/useVault.ts:1-233](file://lib/useVault.ts#L1-L233)

**Section sources**
- [app/page.tsx:1-455](file://app/page.tsx#L1-L455)
- [lib/types.ts:1-77](file://lib/types.ts#L1-L77)
- [lib/format.ts:1-67](file://lib/format.ts#L1-L67)
- [lib/hooks.ts:1-36](file://lib/hooks.ts#L1-L36)
- [lib/useVault.ts:1-233](file://lib/useVault.ts#L1-L233)

## Performance Considerations
- Memoization:
  - `ExecutiveTopBar` uses `useMemo` to build palette items and filtered results based on live data and query.
  - `IntelligenceGrid` uses `useMemo` for filtered lists across tabs and lenses.
- Stable callbacks:
  - `app/page.tsx` wraps frequently used handlers (`pushToast`, `scrollToHero`, `handleSearchSelect`, `dismissLiveDrop`, `viewLiveDrop`) in `useCallback` to avoid unnecessary re-renders in child components.
- Efficient rendering:
  - Conditional rendering of banners/modals/drawers reduces DOM overhead when not visible.
  - Staggered card entrance animations use CSS variables for controlled performance.
- No explicit React.lazy or code splitting observed in the analyzed files; consider lazy-loading heavy modals or drawers if they become bottlenecks.
- No explicit `React.memo` wrapping around presentational components in the analyzed files; consider memoizing large grids or complex cards if profiling indicates render churn.

[No sources needed since this section provides general guidance]

## Responsive Design Approach
- Root layout sets viewport width and theme color for mobile devices.
- Global CSS configures:
  - Smooth scrolling and reduced motion preferences.
  - Scroll padding to keep anchored sections clear of sticky headers.
  - Stable scrollbar gutter to prevent layout shifts when dialogs open.
- Components adapt using Tailwind responsive classes:
  - `ExecutiveTopBar`: hides desktop command palette on small screens, shows mobile search icon.
  - `HeroLaunchpad`: switches from single-column to 12-column asymmetric grid on large screens.
  - `IntelligenceGrid`: adjusts grid columns from 1 to 2 to 3 based on breakpoints.
  - `FounderVault` and `PlaybookModal`: overlay patterns with backdrop blur and fixed positioning.

```mermaid
flowchart TD
Breakpoints["Tailwind Breakpoints"] --> Mobile["Mobile: Single Column, Hidden Desktop Controls"]
Breakpoints --> Tablet["Tablet: Two Columns, Compact Controls"]
Breakpoints --> Desktop["Desktop: Multi-Column, Full Controls"]
Mobile --> UX["Accessible Touch Targets + Simplified Layout"]
Tablet --> UX
Desktop --> UX
```

**Diagram sources**
- [app/layout.tsx:59-63](file://app/layout.tsx#L59-L63)
- [app/globals.css:34-45](file://app/globals.css#L34-L45)
- [components/ExecutiveTopBar.tsx:220-305](file://components/ExecutiveTopBar.tsx#L220-L305)
- [components/HeroLaunchpad.tsx:48-64](file://components/HeroLaunchpad.tsx#L48-L64)
- [components/IntelligenceGrid.tsx:158-284](file://components/IntelligenceGrid.tsx#L158-L284)

**Section sources**
- [app/layout.tsx:59-63](file://app/layout.tsx#L59-L63)
- [app/globals.css:34-45](file://app/globals.css#L34-L45)
- [components/ExecutiveTopBar.tsx:220-305](file://components/ExecutiveTopBar.tsx#L220-L305)
- [components/HeroLaunchpad.tsx:48-64](file://components/HeroLaunchpad.tsx#L48-L64)
- [components/IntelligenceGrid.tsx:158-284](file://components/IntelligenceGrid.tsx#L158-L284)

## Troubleshooting Guide
Common issues and resolutions:
- SSE connection failures:
  - The dashboard implements exponential backoff and caps retries; if offline, the status pill reflects offline mode.
  - Verify `/api/stream/launches` availability and network connectivity.
- Hydration mismatches:
  - Relative timestamps use `useRelativeNow` which returns `null` until mounted to avoid SSR/client differences.
- Clipboard API errors:
  - `copyToClipboard` falls back to legacy `document.execCommand('copy')`; ensure permissions are granted or handle fallback gracefully.
- Modal/drawer scroll bleed:
  - `useLockBodyScroll` prevents background scroll when overlays are open; verify `isOpen` state transitions.
- Empty states:
  - Intelligence Grid shows an empty state when filters yield no results; reset filters to restore visibility.

**Section sources**
- [app/page.tsx:80-142](file://app/page.tsx#L80-L142)
- [lib/hooks.ts:10-20](file://lib/hooks.ts#L10-L20)
- [lib/format.ts:43-66](file://lib/format.ts#L43-L66)
- [lib/hooks.ts:26-35](file://lib/hooks.ts#L26-L35)
- [components/IntelligenceGrid.tsx:626-647](file://components/IntelligenceGrid.tsx#L626-L647)

## Conclusion
TitanPulse’s architecture centers on a stateful dashboard page that composes focused UI components, communicates via props and callbacks, and leverages shared types, hooks, and formatting utilities. The root layout establishes global context and styling, while the dashboard orchestrates real-time data, search, bookmarking, and deep-link navigation. The design emphasizes responsiveness, accessibility, and performance through memoization, stable callbacks, and conditional rendering. Future enhancements could include code splitting for heavy overlays and memoized presentational components to further optimize render performance.

[No sources needed since this section summarizes without analyzing specific files]