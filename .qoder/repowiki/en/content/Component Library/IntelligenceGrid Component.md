# IntelligenceGrid Component

<cite>
**Referenced Files in This Document**
- [IntelligenceGrid.tsx](file://components/IntelligenceGrid.tsx)
- [types.ts](file://lib/types.ts)
- [page.tsx](file://app/page.tsx)
- [format.ts](file://lib/format.ts)
- [hooks.ts](file://lib/hooks.ts)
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
The IntelligenceGrid component is a bento-style grid layout system that displays two primary intelligence card types: CEO launch cards and startup valuation cards, plus a specialized playbook view for startups with tactical playbooks. It provides real-time filtering by search query, region lens, and tab scope; supports bookmarking through parent state; exposes deep-link highlighting and smooth scrolling; and integrates with the application’s live wire stream and vault persistence.

This document explains the component’s props, data binding, filtering logic, rendering customization points, accessibility features, animation behavior, and integration patterns with the page-level state management.

## Project Structure
The IntelligenceGrid lives under components and consumes shared types and utilities from lib. The page composes the grid with live data, vault hooks, and modal/drawer state.

```mermaid
graph TB
Page["app/page.tsx"] --> Grid["components/IntelligenceGrid.tsx"]
Grid --> Types["lib/types.ts"]
Grid --> Format["lib/format.ts"]
Grid --> Hooks["lib/hooks.ts"]
Page --> Vault["lib/useVault.ts"]
Page --> Modal["components/PlaybookModal.tsx"]
Page --> Drawer["components/FounderVault.tsx"]
```

**Diagram sources**
- [page.tsx:340-352](file://app/page.tsx#L340-L352)
- [IntelligenceGrid.tsx:1-17](file://components/IntelligenceGrid.tsx#L1-L17)
- [types.ts:1-53](file://lib/types.ts#L1-L53)
- [format.ts:1-67](file://lib/format.ts#L1-L67)
- [hooks.ts:1-36](file://lib/hooks.ts#L1-L36)

**Section sources**
- [IntelligenceGrid.tsx:1-17](file://components/IntelligenceGrid.tsx#L1-L17)
- [page.tsx:340-352](file://app/page.tsx#L340-L352)

## Core Components
- IntelligenceGrid: Renders segmented tabs (All, CEO Drops, Valuations & Deals, Builder Playbooks), inline search, region lens toggle, and responsive bento grid cards.
- Data models: CeoLaunch and StartupValuation define the shape of intelligence items.
- Utilities: formatCurrency, formatRelativeTime, copyToClipboard, and useRelativeNow support presentation and time updates.

Key responsibilities:
- Maintain local filter state (tab, region, search).
- Compute filtered datasets using useMemo.
- Render three card views: CEO launches, valuations, and playbooks.
- Provide keyboard-accessible interactions and aria attributes.
- Support deep-link highlight and smooth scroll to target card.

**Section sources**
- [IntelligenceGrid.tsx:19-30](file://components/IntelligenceGrid.tsx#L19-L30)
- [types.ts:6-53](file://lib/types.ts#L6-L53)
- [format.ts:6-31](file://lib/format.ts#L6-L31)
- [hooks.ts:10-20](file://lib/hooks.ts#L10-L20)

## Architecture Overview
At runtime, the page owns the canonical data arrays and vault state. It passes them down to IntelligenceGrid along with callbacks for bookmarking and playbook inspection. IntelligenceGrid computes filtered results locally and renders interactive cards. When a user bookmarks or inspects a playbook, the grid delegates to parent handlers, which update global state and UI feedback.

```mermaid
sequenceDiagram
participant User as "User"
participant Page as "Page State"
participant Grid as "IntelligenceGrid"
participant Vault as "useVault"
participant Modal as "PlaybookModal"
User->>Grid : Type search / change tab / toggle region
Grid->>Grid : Recompute filteredLaunches/filteredValuations/filteredPlaybooks
Grid-->>User : Updated grid cards
User->>Grid : Click bookmark on card
Grid->>Page : onBookmarkLaunch/onBookmarkValuation
Page->>Vault : toggleBookmark(...)
Vault-->>Page : action result
Page-->>User : Toast feedback
User->>Grid : Click Inspect Growth Teardown
Grid->>Page : onInspectPlaybook(valuation)
Page->>Modal : setSelectedPlaybook(valuation)
Modal-->>User : Show playbook details
```

**Diagram sources**
- [page.tsx:164-209](file://app/page.tsx#L164-L209)
- [page.tsx:340-352](file://app/page.tsx#L340-L352)
- [IntelligenceGrid.tsx:322-348](file://components/IntelligenceGrid.tsx#L322-L348)
- [IntelligenceGrid.tsx:517-527](file://components/IntelligenceGrid.tsx#L517-L527)

## Detailed Component Analysis

### Props Interface and Data Binding
IntelligenceGrid accepts:
- launches: Array of CeoLaunch items.
- valuations: Array of StartupValuation items.
- onBookmarkLaunch(launch): Toggle bookmark for a launch.
- onBookmarkValuation(val): Toggle bookmark for a valuation or playbook item.
- isLaunchBookmarked(id): Read-only check if a launch is bookmarked.
- isValuationBookmarked(id): Read-only check if a valuation/playbook is bookmarked.
- onInspectPlaybook(val): Open playbook teardown for a valuation with tactical_playbook.
- onInjectSimulatedDrop?: Optional callback to simulate a breaking drop.
- isSimulating?: Optional flag to disable simulation button while running.
- highlightId?: Optional id to visually highlight and scroll to a specific card.

Data binding:
- Launches are rendered when activeTab is all or launches.
- Valuations are rendered when activeTab is all or valuations.
- Playbooks are rendered when activeTab is playbooks and the valuation has tactical_playbook.

Accessibility:
- Cards expose role="button", tabIndex, aria-label, and keyboard activation via Enter/Space.
- Tab buttons use aria-pressed to indicate selection.

**Section sources**
- [IntelligenceGrid.tsx:19-30](file://components/IntelligenceGrid.tsx#L19-L30)
- [IntelligenceGrid.tsx:287-404](file://components/IntelligenceGrid.tsx#L287-L404)
- [IntelligenceGrid.tsx:406-531](file://components/IntelligenceGrid.tsx#L406-L531)
- [IntelligenceGrid.tsx:533-624](file://components/IntelligenceGrid.tsx#L533-L624)

### Filtering and Search Logic
Filtering is implemented with React state and memoized computations:
- Active tab controls which categories render.
- Region lens filters valuations by region (all, India, Global).
- Search query performs case-insensitive substring matching across multiple fields:
  - Launches: headline, executive_name, company_name, breakthrough_summary.
  - Valuations: startup_name, sector, city_hub, founder_profile.founder_name.
  - Playbooks: same valuation search plus presence of tactical_playbook.

```mermaid
flowchart TD
Start(["Input: launches, valuations, searchQuery, regionFilter"]) --> Q["Normalize search to lowercase"]
Q --> LFilter["Compute filteredLaunches<br/>match headline/executive/company/summary"]
Q --> VSearch["Compute matchesValuationSearch<br/>match startup_name/sector/city_hub/founder_name"]
VSearch --> RCheck{"Region lens?"}
RCheck --> |all| VFiltered["filteredValuations = valuations"]
RCheck --> |india| VFilteredIndia["filteredValuations = valuations where region=India"]
RCheck --> |global| VFilteredGlobal["filteredValuations = valuations where region=Global"]
VFiltered --> PFilter["filteredPlaybooks = valuations with tactical_playbook AND region match AND search match"]
LFilter --> Render["Render cards based on activeTab"]
VFilteredIndia --> Render
VFilteredGlobal --> Render
PFilter --> Render
```

**Diagram sources**
- [IntelligenceGrid.tsx:53-95](file://components/IntelligenceGrid.tsx#L53-L95)

Complexity:
- Each filter runs O(n) over the respective dataset per render.
- useMemo ensures recomputation only when inputs change.

Edge cases:
- Empty search string returns full lists (subject to region lens).
- Missing optional fields (e.g., city_hub) are safely handled.

**Section sources**
- [IntelligenceGrid.tsx:53-95](file://components/IntelligenceGrid.tsx#L53-L95)

### Responsive Grid Adaptation
The grid uses CSS grid with breakpoints:
- Single column on small screens.
- Two columns on medium screens.
- Three columns on large screens.

Cards include staggered entry animations via inline style variables and CSS classes.

```mermaid
flowchart TD
Breakpoint["Screen Width"] --> Small["< md: 1 column"]
Breakpoint --> Medium[">= md: 2 columns"]
Breakpoint --> Large[">= lg: 3 columns"]
```

[No sources needed since this diagram shows conceptual workflow, not actual code structure]

**Section sources**
- [IntelligenceGrid.tsx:287-287](file://components/IntelligenceGrid.tsx#L287-L287)

### Highlighting and Deep Link Scrolling
When highlightId is provided:
- The grid resets filters if the target card is not currently visible.
- After a short delay, it scrolls smoothly into view around the card element identified by data-card-id.
- A visual ring highlight is applied to the targeted card.

```mermaid
sequenceDiagram
participant Parent as "Page"
participant Grid as "IntelligenceGrid"
Parent->>Grid : Set highlightId
Grid->>Grid : Check if card exists in DOM
alt Card not visible
Grid->>Grid : Reset filters to show all
end
Grid->>Grid : setTimeout(scrollIntoView)
Grid-->>Parent : Clear highlight after timeout
```

**Diagram sources**
- [IntelligenceGrid.tsx:103-118](file://components/IntelligenceGrid.tsx#L103-L118)
- [IntelligenceGrid.tsx:133-134](file://components/IntelligenceGrid.tsx#L133-L134)

**Section sources**
- [IntelligenceGrid.tsx:103-118](file://components/IntelligenceGrid.tsx#L103-L118)
- [IntelligenceGrid.tsx:133-134](file://components/IntelligenceGrid.tsx#L133-L134)

### Rendering Customization Points
- Launch cards: Display executive/company, headline, summary, key specs, market impact, share/bookmark actions, and source link.
- Valuation cards: Display region/stage, city hub, startup name, valuation, sector, implied multiple, founder profile snapshot, lead investors, raised amount, and optional growth teardown action.
- Playbook cards: Display age bracket, founder info, early wedge quote, tech stack chips, burn/runway snippet, and inspect action.

Customization guidance:
- To extend fields, add new properties to the relevant type and render them inside the corresponding card block.
- To customize styling, adjust Tailwind classes within each card section.
- To add new filters, extend the filter functions and UI controls accordingly.

**Section sources**
- [IntelligenceGrid.tsx:287-404](file://components/IntelligenceGrid.tsx#L287-L404)
- [IntelligenceGrid.tsx:406-531](file://components/IntelligenceGrid.tsx#L406-L531)
- [IntelligenceGrid.tsx:533-624](file://components/IntelligenceGrid.tsx#L533-L624)

### Animation Transitions Between Filtered States
- Staggered entry: Cards compute an enter delay based on index and active tab, applying a CSS variable for animation timing.
- Visual highlight: Targeted cards receive a ring highlight class when highlightId matches.
- Tab and control transitions: Buttons use transition classes for hover and active states.

Note: Actual animation keyframes are defined elsewhere in stylesheets; the component supplies the necessary classes and variables.

**Section sources**
- [IntelligenceGrid.tsx:303-304](file://components/IntelligenceGrid.tsx#L303-L304)
- [IntelligenceGrid.tsx:414-430](file://components/IntelligenceGrid.tsx#L414-L430)
- [IntelligenceGrid.tsx:549-550](file://components/IntelligenceGrid.tsx#L549-L550)
- [IntelligenceGrid.tsx:133-134](file://components/IntelligenceGrid.tsx#L133-L134)

### Accessibility Features
- Keyboard navigation: Cards are focusable and activatable via Enter/Space.
- ARIA labels: Cards and controls provide descriptive labels for screen readers.
- Segmented controls: Tab buttons use aria-pressed to reflect selection state.
- Skip link: Page includes a skip-to-content link for keyboard users.

**Section sources**
- [IntelligenceGrid.tsx:136-141](file://components/IntelligenceGrid.tsx#L136-L141)
- [IntelligenceGrid.tsx:164-206](file://components/IntelligenceGrid.tsx#L164-L206)
- [IntelligenceGrid.tsx:295-304](file://components/IntelligenceGrid.tsx#L295-L304)
- [IntelligenceGrid.tsx:417-430](file://components/IntelligenceGrid.tsx#L417-L430)
- [IntelligenceGrid.tsx:541-550](file://components/IntelligenceGrid.tsx#L541-L550)
- [page.tsx:307-313](file://app/page.tsx#L307-L313)

### Integration Patterns with Application State Management
- Data ownership: Page holds launches and valuations arrays and updates them via SSE events and simulated injection.
- Bookmarking: Page delegates to useVault for persistent storage and toggles; IntelligenceGrid calls back to parent handlers.
- Playbook inspection: Page sets selectedPlaybook to open PlaybookModal; IntelligenceGrid triggers onInspectPlaybook.
- Live wire: Page connects to SSE, merges initial state and breaking drops, and pushes incoming drops to the top of the list.

```mermaid
classDiagram
class PageState {
+launches : CeoLaunch[]
+valuations : StartupValuation[]
+selectedPlaybook : StartupValuation | null
+handleBookmarkLaunch()
+handleBookmarkValuation()
+handleInjectSimulatedDrop()
}
class IntelligenceGrid {
+props : IntelligenceGridProps
+activeTab : TabType
+regionFilter : RegionFilter
+searchQuery : string
+filteredLaunches
+filteredValuations
+filteredPlaybooks
}
class Vault {
+toggleBookmark()
+isBookmarked()
}
PageState --> IntelligenceGrid : "passes data + callbacks"
IntelligenceGrid --> PageState : "onBookmark*, onInspectPlaybook"
PageState --> Vault : "persists bookmarks"
```

**Diagram sources**
- [page.tsx:54-63](file://app/page.tsx#L54-L63)
- [page.tsx:164-209](file://app/page.tsx#L164-L209)
- [page.tsx:340-352](file://app/page.tsx#L340-L352)
- [IntelligenceGrid.tsx:19-30](file://components/IntelligenceGrid.tsx#L19-L30)

**Section sources**
- [page.tsx:80-142](file://app/page.tsx#L80-L142)
- [page.tsx:164-209](file://app/page.tsx#L164-L209)
- [page.tsx:340-352](file://app/page.tsx#L340-L352)

## Dependency Analysis
Direct dependencies:
- Types: CeoLaunch, StartupValuation, FounderProfile, TacticalPlaybook.
- Utilities: formatCurrency, formatRelativeTime, copyToClipboard.
- Hooks: useRelativeNow.

External libraries:
- lucide-react icons used throughout the UI.

Coupling:
- IntelligenceGrid is decoupled from data source and persistence; it relies on props and callbacks.
- Page tightly couples data lifecycle (SSE, simulation) with UI state and vault.

Potential circular dependencies:
- None observed between IntelligenceGrid and page; communication is unidirectional via props/callbacks.

**Section sources**
- [IntelligenceGrid.tsx:1-17](file://components/IntelligenceGrid.tsx#L1-L17)
- [types.ts:1-53](file://lib/types.ts#L1-L53)
- [format.ts:1-67](file://lib/format.ts#L1-L67)
- [hooks.ts:1-36](file://lib/hooks.ts#L1-L36)

## Performance Considerations
- Memoization: filteredLaunches, filteredValuations, and filteredPlaybooks are wrapped in useMemo to avoid unnecessary recalculations.
- Lightweight filtering: Simple substring checks are efficient for moderate datasets.
- Relative time updates: useRelativeNow refreshes timestamps at intervals without re-rendering entire grids unnecessarily.
- Scroll performance: Smooth scroll is delayed slightly to ensure DOM readiness.

Optimization recommendations:
- For very large datasets, consider virtualization or pagination for the grid.
- Debounce search input to reduce frequent recomputations.
- Precompute normalized fields (lowercased strings) in data layer to speed up substring checks.
- Use React.memo on card subcomponents if extracting them to isolate re-renders.

**Section sources**
- [IntelligenceGrid.tsx:70-95](file://components/IntelligenceGrid.tsx#L70-L95)
- [hooks.ts:10-20](file://lib/hooks.ts#L10-L20)

## Troubleshooting Guide
Common issues and resolutions:
- No results shown:
  - Verify search query and region lens; reset filters using the provided reset action.
  - Ensure activeTab matches the intended category.
- Highlight does not scroll:
  - Confirm highlightId corresponds to a visible card after filters are applied.
  - Check that data-card-id attribute is present on the target card.
- Bookmark not persisting:
  - Ensure parent handlers call vault.toggleBookmark and update UI state.
  - Verify isLaunchBookmarked/isValuationBookmarked return correct values.
- Share action fails:
  - Clipboard API may be denied; fallback path attempts legacy execCommand.

**Section sources**
- [IntelligenceGrid.tsx:97-101](file://components/IntelligenceGrid.tsx#L97-L101)
- [IntelligenceGrid.tsx:103-118](file://components/IntelligenceGrid.tsx#L103-L118)
- [IntelligenceGrid.tsx:120-125](file://components/IntelligenceGrid.tsx#L120-L125)
- [format.ts:43-66](file://lib/format.ts#L43-L66)

## Conclusion
IntelligenceGrid provides a robust, accessible, and customizable bento grid for displaying CEO launches and startup valuations with powerful filtering and search capabilities. Its design cleanly separates concerns: the component manages local filtering and rendering, while the page handles data sourcing, persistence, and cross-cutting UI state. With thoughtful extension points, it can scale to larger datasets and richer card layouts while maintaining performance and accessibility.