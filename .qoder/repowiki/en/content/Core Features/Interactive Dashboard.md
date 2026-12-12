# Interactive Dashboard

<cite>
**Referenced Files in This Document**
- [page.tsx](file://app/page.tsx)
- [HeroLaunchpad.tsx](file://components/HeroLaunchpad.tsx)
- [IntelligenceGrid.tsx](file://components/IntelligenceGrid.tsx)
- [ExecutiveTopBar.tsx](file://components/ExecutiveTopBar.tsx)
- [LiveWireBanner.tsx](file://components/LiveWireBanner.tsx)
- [PlaybookModal.tsx](file://components/PlaybookModal.tsx)
- [types.ts](file://lib/types.ts)
- [hooks.ts](file://lib/hooks.ts)
- [initialData.ts](file://lib/initialData.ts)
- [globals.css](file://app/globals.css)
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
10. [Appendices](#appendices)

## Introduction
This document explains the interactive dashboard’s user interface and implementation, focusing on:
- Asymmetric split hero section layout for featured content
- Bento grid system for organizing cards across CEO drops, valuations, and playbooks
- Smooth scrolling animations and deep-link navigation
- HeroLaunchpad component for featured CEO launches and valuation radar
- IntelligenceGrid component for responsive card rendering with filters and tabs
- Integration patterns between components and data sources
- Responsive design approach, accessibility compliance, and performance optimizations for large datasets

The dashboard is a client-side Next.js application that composes multiple UI components around shared types and hooks, with real-time updates via Server-Sent Events (SSE).

## Project Structure
At a high level:
- app/page.tsx orchestrates state, SSE connection, toasts, and composes the top bar, hero, bento grid, vault drawer, playbook modal, and live wire banner.
- components/ contains the primary UI building blocks: ExecutiveTopBar, HeroLaunchpad, IntelligenceGrid, LiveWireBanner, PlaybookModal, and FounderVault.
- lib/ provides TypeScript types, initial seed data, formatting utilities, and hooks such as useRelativeNow and useLockBodyScroll.
- app/globals.css defines the terminal theme, motion primitives, and accessibility-friendly defaults.

```mermaid
graph TB
Page["app/page.tsx"] --> TopBar["components/ExecutiveTopBar.tsx"]
Page --> Hero["components/HeroLaunchpad.tsx"]
Page --> Grid["components/IntelligenceGrid.tsx"]
Page --> Banner["components/LiveWireBanner.tsx"]
Page --> Modal["components/PlaybookModal.tsx"]
Page --> Types["lib/types.ts"]
Page --> Hooks["lib/hooks.ts"]
Page --> Data["lib/initialData.ts"]
Page --> CSS["app/globals.css"]
```

**Diagram sources**
- [page.tsx:1-455](file://app/page.tsx#L1-L455)
- [ExecutiveTopBar.tsx:1-429](file://components/ExecutiveTopBar.tsx#L1-L429)
- [HeroLaunchpad.tsx:1-346](file://components/HeroLaunchpad.tsx#L1-L346)
- [IntelligenceGrid.tsx:1-651](file://components/IntelligenceGrid.tsx#L1-L651)
- [LiveWireBanner.tsx:1-83](file://components/LiveWireBanner.tsx#L1-L83)
- [PlaybookModal.tsx:1-201](file://components/PlaybookModal.tsx#L1-L201)
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [hooks.ts:1-36](file://lib/hooks.ts#L1-L36)
- [initialData.ts:1-287](file://lib/initialData.ts#L1-L287)
- [globals.css:1-270](file://app/globals.css#L1-L270)

**Section sources**
- [page.tsx:1-455](file://app/page.tsx#L1-L455)
- [README.md:79-113](file://README.md#L79-L113)

## Core Components
- HeroLaunchpad: Presents an asymmetric split layout with a featured CEO launch dossier on the left and stacked valuation radar plus founder playbook cards on the right. It exposes bookmarking and playbook selection callbacks.
- IntelligenceGrid: Renders a filterable, tabbed bento grid of CEO drops, startup valuations, and under-30 founder playbooks. It supports search, region lens toggles, deep-link highlighting, and smooth scroll-to-card behavior.
- ExecutiveTopBar: Provides a marquee ticker, command palette (⌘K), vault access, and live SSE status pill.
- LiveWireBanner: Auto-dismisses breaking news notifications and offers quick actions to view or dismiss.
- PlaybookModal: Displays detailed tactical teardowns for startups with growth loops, tech stacks, and unit economics.

Key responsibilities:
- State orchestration and SSE integration are centralized in page.tsx.
- Data models are defined in lib/types.ts; sample data is provided by lib/initialData.ts.
- Motion and accessibility are implemented through app/globals.css and lib/hooks.ts.

**Section sources**
- [HeroLaunchpad.tsx:18-346](file://components/HeroLaunchpad.tsx#L18-L346)
- [IntelligenceGrid.tsx:19-651](file://components/IntelligenceGrid.tsx#L19-L651)
- [ExecutiveTopBar.tsx:20-429](file://components/ExecutiveTopBar.tsx#L20-L429)
- [LiveWireBanner.tsx:7-83](file://components/LiveWireBanner.tsx#L7-L83)
- [PlaybookModal.tsx:19-201](file://components/PlaybookModal.tsx#L19-L201)
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [initialData.ts:1-287](file://lib/initialData.ts#L1-L287)
- [globals.css:1-270](file://app/globals.css#L1-L270)
- [hooks.ts:1-36](file://lib/hooks.ts#L1-L36)

## Architecture Overview
The dashboard composes a cohesive terminal-style experience:
- The root page manages global state (launches, valuations, highlightId, toasts), connects to SSE, and wires up interactions like bookmarking and simulated drops.
- HeroLaunchpad renders the asymmetric split hero with featured items.
- IntelligenceGrid renders the main bento grid with filtering and deep-link support.
- ExecutiveTopBar provides navigation, search, and live status.
- LiveWireBanner surfaces breaking drops from SSE.
- PlaybookModal shows detailed teardowns for selected valuations.

```mermaid
sequenceDiagram
participant SSE as "Server /api/stream/launches"
participant Page as "app/page.tsx"
participant Banner as "components/LiveWireBanner.tsx"
participant Grid as "components/IntelligenceGrid.tsx"
participant Hero as "components/HeroLaunchpad.tsx"
Page->>SSE : Connect EventSource
SSE-->>Page : INITIAL_STATE { launches }
Page->>Page : setLaunches(initial)
SSE-->>Page : BREAKING_DROP { drop }
Page->>Page : setIncomingLiveDrop(drop)
Page->>Banner : render latestDrop
Page->>Grid : re-render with new launch
Note over Page,Hero : Featured items derived from first launch/valuation
```

**Diagram sources**
- [page.tsx:80-142](file://app/page.tsx#L80-L142)
- [LiveWireBanner.tsx:15-83](file://components/LiveWireBanner.tsx#L15-L83)
- [IntelligenceGrid.tsx:70-95](file://components/IntelligenceGrid.tsx#L70-L95)
- [HeroLaunchpad.tsx:28-36](file://components/HeroLaunchpad.tsx#L28-L36)

**Section sources**
- [page.tsx:54-142](file://app/page.tsx#L54-L142)
- [page.tsx:292-352](file://app/page.tsx#L292-L352)

## Detailed Component Analysis

### HeroLaunchpad: Asymmetric Split Hero Layout
HeroLaunchpad implements a two-column asymmetric layout:
- Left column: Elevated featured dossier card with executive badges, headline, breakthrough spec box, metric grid, market shockwave callout, read time, and source link.
- Right column: Stacked sidebar containing a valuation radar card and an under-30 founder playbook card.

Responsibilities:
- Display featured launch and valuation data passed from the parent page.
- Provide share and bookmark actions for both featured items.
- Expose onSelectPlaybook to open the detailed playbook modal.

Responsive behavior:
- Single column on small screens; two columns on large screens using Tailwind grid breakpoints.

Accessibility:
- Buttons include aria-labels and titles for screen readers.
- Share and bookmark controls are keyboard accessible.

```mermaid
flowchart TD
Start(["Render HeroLaunchpad"]) --> LeftCol["Left Column: Featured Dossier Card"]
Start --> RightCol["Right Column: Valuation Radar + Playbook Card"]
LeftCol --> Actions["Share & Bookmark Launch"]
RightCol --> VCard["Valuation Radar Card"]
RightCol --> PCard["Founder Playbook Card"]
VCard --> BookmarkV["Bookmark Valuation"]
PCard --> Inspect["Open Playbook Modal"]
```

**Diagram sources**
- [HeroLaunchpad.tsx:47-346](file://components/HeroLaunchpad.tsx#L47-L346)

**Section sources**
- [HeroLaunchpad.tsx:18-346](file://components/HeroLaunchpad.tsx#L18-L346)

### IntelligenceGrid: Bento Grid System and Filters
IntelligenceGrid renders three categories of cards:
- CEO Drops: Cards with executive/company metadata, headline, summary, key specs, and market impact.
- Startup Valuations: Cards with region/stage chips, valuation figure, sector, implied multiple, founder profile snapshot, lead investors, and optional teardown action.
- Builder Playbooks: Cards focused on early wedge quote, tech stack, and metrics footer.

Filtering and tabs:
- Tabs: All, CEO Drops, Valuations & Deals, Builder Playbooks.
- Region lens: All Regions, India Tech Hubs, Global Labs.
- Search: Inline feed filter across headlines, executives, companies, summaries, startup names, sectors, city hubs, and founders.

Deep-link and highlight:
- When a highlightId is provided (e.g., from command palette), the grid ensures the target card is visible and smoothly scrolls into view.

Keyboard and ARIA:
- Cards with actionable behaviors are focusable and respond to Enter/Space.
- Tab buttons use aria-pressed to reflect active state.

```mermaid
flowchart TD
Input["User Input: Tabs, Region Lens, Search"] --> Filter["Compute filteredLaunches / filteredValuations / filteredPlaybooks"]
Filter --> RenderAll{"Tab === 'all'?"}
RenderAll --> |Yes| RenderLaunches["Render CEO Drops"]
RenderAll --> |No| CheckLaunches{"Tab === 'launches'?"}
CheckLaunches --> |Yes| RenderLaunches
CheckLaunches --> |No| CheckValuations{"Tab === 'valuations'?"}
CheckValuations --> |Yes| RenderValuations["Render Startup Valuations"]
CheckValuations --> |No| CheckPlaybooks{"Tab === 'playbooks'?"}
CheckPlaybooks --> |Yes| RenderPlaybooks["Render Builder Playbooks"]
RenderLaunches --> End(["Cards Rendered"])
RenderValuations --> End
RenderPlaybooks --> End
```

**Diagram sources**
- [IntelligenceGrid.tsx:70-95](file://components/IntelligenceGrid.tsx#L70-L95)
- [IntelligenceGrid.tsx:158-284](file://components/IntelligenceGrid.tsx#L158-L284)
- [IntelligenceGrid.tsx:287-647](file://components/IntelligenceGrid.tsx#L287-L647)

**Section sources**
- [IntelligenceGrid.tsx:19-651](file://components/IntelligenceGrid.tsx#L19-L651)

### ExecutiveTopBar: Command Palette and Live Status
ExecutiveTopBar includes:
- Marquee ticker with financial and executive signals.
- Sticky header with brand identity, command palette trigger, mobile search icon, live SSE status pill, and vault button.
- Full-screen command palette modal with keyboard navigation (↑↓↵), scope chips, and results list bound to live state.

Integration:
- Receives launches and valuations to build palette items dynamically.
- Emits onSearchSelect to coordinate deep-linking and highlighting.

Accessibility:
- Uses role="dialog", aria-modal, aria-expanded, aria-controls, aria-activedescendant, and aria-selected for full keyboard and screen reader support.

**Section sources**
- [ExecutiveTopBar.tsx:20-429](file://components/ExecutiveTopBar.tsx#L20-L429)

### LiveWireBanner: Breaking Drop Notifications
LiveWireBanner:
- Shows a toast-like banner when a new breaking drop arrives.
- Auto-dismisses after a fixed interval.
- Offers “Inspect Teardown” and “Dismiss” actions.

Integration:
- Controlled by incomingLiveDrop state in page.tsx.

**Section sources**
- [LiveWireBanner.tsx:7-83](file://components/LiveWireBanner.tsx#L7-L83)

### PlaybookModal: Tactical Teardown Detail View
PlaybookModal:
- Displays founder profile, early wedge, tech stack, burn rate/runway, unit economics, and growth loop.
- Supports copy-to-clipboard for teardown briefs.
- Locks body scroll while open and handles ESC to close.

Integration:
- Triggered by selecting a valuation with a tactical_playbook field.

**Section sources**
- [PlaybookModal.tsx:19-201](file://components/PlaybookModal.tsx#L19-L201)

## Dependency Analysis
High-level dependencies:
- page.tsx depends on components for UI composition and lib modules for types, data, and hooks.
- Components depend on lib/types.ts for shared data contracts.
- Motion and accessibility rely on app/globals.css and lib/hooks.ts.

```mermaid
graph LR
Page["app/page.tsx"] --> Types["lib/types.ts"]
Page --> Initial["lib/initialData.ts"]
Page --> Hooks["lib/hooks.ts"]
Page --> CSS["app/globals.css"]
Page --> TopBar["components/ExecutiveTopBar.tsx"]
Page --> Hero["components/HeroLaunchpad.tsx"]
Page --> Grid["components/IntelligenceGrid.tsx"]
Page --> Banner["components/LiveWireBanner.tsx"]
Page --> Modal["components/PlaybookModal.tsx"]
```

**Diagram sources**
- [page.tsx:1-455](file://app/page.tsx#L1-L455)
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [initialData.ts:1-287](file://lib/initialData.ts#L1-L287)
- [hooks.ts:1-36](file://lib/hooks.ts#L1-L36)
- [globals.css:1-270](file://app/globals.css#L1-L270)

**Section sources**
- [page.tsx:1-455](file://app/page.tsx#L1-L455)

## Performance Considerations
- Client-side filtering and memoization: IntelligenceGrid uses useMemo to compute filtered lists based on search query and region lens, reducing unnecessary recalculations.
- Staggered card entrance animations: Cards animate in with incremental delays controlled by a CSS variable (--enter-delay), improving perceived performance without heavy JS animation libraries.
- Reduced motion support: Global styles respect prefers-reduced-motion, disabling animations and transitions for users who prefer reduced motion.
- Scroll performance: Scroll event listeners use passive handlers where appropriate, and smooth scrolling is enabled at the HTML level with scroll-padding-top to avoid header overlap.
- Large dataset strategies:
  - Virtualize or paginate if datasets grow significantly beyond current seed data.
  - Debounce search input to reduce frequent re-renders.
  - Use server-side filtering and pagination for SSE streams when data volume increases.
  - Avoid heavy DOM operations inside tight loops; keep per-card rendering minimal.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- No data appears in the grid:
  - Verify SSE connection state in ExecutiveTopBar and ensure /api/stream/launches is reachable.
  - Check that INITIAL_CEO_LAUNCHES and INITIAL_STARTUP_VALUATIONS are correctly imported and not empty.
- Deep-link highlight does not scroll to card:
  - Ensure the target card has a data-card-id attribute matching highlightId.
  - Confirm that the active tab and region lens reveal the card; IntelligenceGrid resets filters when necessary.
- Command palette not opening:
  - Ensure ⌘K/Ctrl+K listener is attached and no other key handler prevents default behavior.
  - Verify that the modal is not blocked by z-index stacking issues.
- Animations feel janky:
  - Test with prefers-reduced-motion enabled to confirm fallback behavior.
  - Reduce number of simultaneously animated elements or simplify complex transforms.

**Section sources**
- [IntelligenceGrid.tsx:103-118](file://components/IntelligenceGrid.tsx#L103-L118)
- [ExecutiveTopBar.tsx:85-98](file://components/ExecutiveTopBar.tsx#L85-L98)
- [globals.css:259-269](file://app/globals.css#L259-L269)

## Conclusion
The interactive dashboard delivers a polished, institutional-grade terminal interface with:
- An asymmetric split hero showcasing featured CEO launches and valuation insights
- A flexible bento grid for organizing diverse intelligence cards
- Smooth, accessible animations and deep-link navigation
- Real-time updates via SSE with robust error handling and reconnect logic
- Comprehensive accessibility features including keyboard navigation, ARIA attributes, and reduced motion support

Extensibility points include adding new card types in IntelligenceGrid, integrating additional data sources into the SSE stream, and customizing grid layouts via Tailwind classes and component props.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Customizing Grid Layouts
- Adjust tab visibility and counts by modifying the tab definitions and computed counts in IntelligenceGrid.
- Extend region filters by adding new options to the region toggle and updating matchesRegion logic.
- Introduce new card variants by adding a new tab branch and corresponding render block within IntelligenceGrid.

**Section sources**
- [IntelligenceGrid.tsx:158-284](file://components/IntelligenceGrid.tsx#L158-L284)
- [IntelligenceGrid.tsx:287-647](file://components/IntelligenceGrid.tsx#L287-L647)

### Implementing New Card Types
- Define new data structures in lib/types.ts.
- Add seed data in lib/initialData.ts.
- Extend IntelligenceGrid to render the new card type with its own filter criteria and display fields.
- Wire any required actions (e.g., bookmark, inspect) back to page.tsx handlers.

**Section sources**
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [initialData.ts:1-287](file://lib/initialData.ts#L1-L287)
- [IntelligenceGrid.tsx:19-651](file://components/IntelligenceGrid.tsx#L19-L651)

### Integrating Additional Data Sources
- Extend the SSE connection in page.tsx to handle new message types and update local state accordingly.
- Surface new data in HeroLaunchpad or IntelligenceGrid by mapping fields to existing or new components.
- Update the command palette in ExecutiveTopBar to index and search the new data.

**Section sources**
- [page.tsx:80-142](file://app/page.tsx#L80-L142)
- [ExecutiveTopBar.tsx:100-123](file://components/ExecutiveTopBar.tsx#L100-L123)

### Mobile Responsiveness and Touch Interactions
- HeroLaunchpad and IntelligenceGrid use responsive Tailwind grids to adapt to smaller screens.
- Ensure touch targets meet minimum sizes and provide clear visual feedback.
- Validate that overlays (command palette, modals) lock body scroll and trap focus appropriately.

**Section sources**
- [HeroLaunchpad.tsx:47-346](file://components/HeroLaunchpad.tsx#L47-L346)
- [IntelligenceGrid.tsx:158-284](file://components/IntelligenceGrid.tsx#L158-L284)
- [hooks.ts:22-35](file://lib/hooks.ts#L22-L35)

### Accessibility Compliance
- Keyboard navigation:
  - Command palette supports arrow keys and Enter selection.
  - Cards with actions are focusable and respond to Enter/Space.
- ARIA roles and labels:
  - Dialogs use role="dialog" and aria-modal.
  - Inputs and lists use aria-expanded, aria-controls, aria-activedescendant, and aria-selected.
- Reduced motion:
  - Global styles disable animations and transitions when preferred.

**Section sources**
- [ExecutiveTopBar.tsx:308-425](file://components/ExecutiveTopBar.tsx#L308-L425)
- [IntelligenceGrid.tsx:136-141](file://components/IntelligenceGrid.tsx#L136-L141)
- [globals.css:259-269](file://app/globals.css#L259-L269)