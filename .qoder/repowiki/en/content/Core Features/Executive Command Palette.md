# Executive Command Palette

<cite>
**Referenced Files in This Document**
- [ExecutiveTopBar.tsx](file://components/ExecutiveTopBar.tsx)
- [page.tsx](file://app/page.tsx)
- [hooks.ts](file://lib/hooks.ts)
- [types.ts](file://lib/types.ts)
- [initialData.ts](file://lib/initialData.ts)
- [format.ts](file://lib/format.ts)
- [HeroLaunchpad.tsx](file://components/HeroLaunchpad.tsx)
- [IntelligenceGrid.tsx](file://components/IntelligenceGrid.tsx)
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
This document explains the executive command palette system used by the TitanPulse dashboard. The palette is a keyboard-driven, modal search interface triggered by ⌘K (or Ctrl+K on Windows/Linux). It indexes live CEO announcements and startup valuations, supports quick category filtering via scope chips, and provides accessible keyboard navigation for selection. When a result is selected, the dashboard navigates to or highlights the corresponding content area.

The implementation focuses on:
- Keyboard-first interaction with cross-platform modifier key support
- Search across multiple data types: CEO launches, startup valuations, and founder playbooks
- Category scoping through predefined filters
- Accessible dialog behavior with ARIA roles and attributes
- Integration with the rest of the dashboard for navigation and highlighting

## Project Structure
The command palette lives primarily in the top bar component and integrates with the root page for state coordination. Supporting utilities provide formatting, hooks, and shared type definitions.

```mermaid
graph TB
Page["app/page.tsx"] --> TopBar["components/ExecutiveTopBar.tsx"]
Page --> Hero["components/HeroLaunchpad.tsx"]
Page --> Grid["components/IntelligenceGrid.tsx"]
TopBar --> Types["lib/types.ts"]
TopBar --> Initial["lib/initialData.ts"]
TopBar --> Format["lib/format.ts"]
TopBar --> Hooks["lib/hooks.ts"]
```

**Diagram sources**
- [page.tsx:1-455](file://app/page.tsx#L1-L455)
- [ExecutiveTopBar.tsx:1-429](file://components/ExecutiveTopBar.tsx#L1-L429)
- [HeroLaunchpad.tsx:1-346](file://components/HeroLaunchpad.tsx#L1-L346)
- [IntelligenceGrid.tsx:1-651](file://components/IntelligenceGrid.tsx#L1-L651)
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [initialData.ts:1-287](file://lib/initialData.ts#L1-L287)
- [format.ts:1-67](file://lib/format.ts#L1-L67)
- [hooks.ts:1-36](file://lib/hooks.ts#L1-L36)

**Section sources**
- [page.tsx:1-455](file://app/page.tsx#L1-L455)
- [ExecutiveTopBar.tsx:1-429](file://components/ExecutiveTopBar.tsx#L1-L429)

## Core Components
- ExecutiveTopBar: Implements the command palette UI, keyboard listeners, search logic, and accessibility attributes.
- app/page.tsx: Owns global state (launches, valuations, connection status), handles selection from the palette, and coordinates navigation/highlighting.
- lib/hooks.ts: Provides useLockBodyScroll to prevent background scrolling while the palette is open.
- lib/types.ts: Defines shared data models for CEO launches, startup valuations, and related structures.
- lib/initialData.ts: Supplies initial datasets for CEO launches, startup valuations, and ticker items.
- lib/format.ts: Formatting helpers used by the palette and other components.
- HeroLaunchpad.tsx and IntelligenceGrid.tsx: Dashboard surfaces that receive navigation and highlight signals from the palette.

**Section sources**
- [ExecutiveTopBar.tsx:1-429](file://components/ExecutiveTopBar.tsx#L1-L429)
- [page.tsx:1-455](file://app/page.tsx#L1-L455)
- [hooks.ts:1-36](file://lib/hooks.ts#L1-L36)
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [initialData.ts:1-287](file://lib/initialData.ts#L1-L287)
- [format.ts:1-67](file://lib/format.ts#L1-L67)

## Architecture Overview
The command palette is a modal overlay within the top bar. It listens for global keyboard events to toggle its visibility, builds an index from live data, filters results based on user input, and exposes selection callbacks to the parent page.

```mermaid
sequenceDiagram
participant User as "User"
participant Window as "Window"
participant TopBar as "ExecutiveTopBar"
participant Page as "TitanPulseDashboard"
participant Grid as "IntelligenceGrid"
User->>Window : Press ⌘K / Ctrl+K
Window-->>TopBar : Keydown event
TopBar->>TopBar : Toggle isSearchOpen
TopBar->>TopBar : Build paletteItems from launches + valuations
TopBar->>TopBar : Filter results by searchQuery
User->>TopBar : Type query / Arrow keys / Enter
TopBar->>TopBar : Update activeIndex and results
User->>TopBar : Select item
TopBar->>Page : onSearchSelect({kind,id,label})
Page->>Page : handleSearchSelect()
alt kind === 'launch'
Page->>Page : scrollToHero()
else kind !== 'launch'
Page->>Grid : Set highlightId
Page->>Grid : Smooth scroll to card
end
```

**Diagram sources**
- [ExecutiveTopBar.tsx:85-160](file://components/ExecutiveTopBar.tsx#L85-L160)
- [page.tsx:149-162](file://app/page.tsx#L149-L162)
- [IntelligenceGrid.tsx:103-118](file://components/IntelligenceGrid.tsx#L103-L118)

## Detailed Component Analysis

### ExecutiveTopBar: Command Palette Implementation
Responsibilities:
- Global keyboard listener for ⌘K/Ctrl+K and Escape
- Modal dialog with accessible attributes
- Index construction from live launches and valuations
- Simple substring search across label, tag, and category fields
- Quick filter scopes (predefined queries)
- Keyboard navigation (ArrowUp/ArrowDown/Enter)
- Scroll locking while open

Key behaviors:
- Cross-platform shortcut handling: both metaKey and ctrlKey are supported.
- State variables: isSearchOpen, searchQuery, activeIndex.
- Data indexing: paletteItems combines launches and valuations into a unified list with kind, label, category, and tag.
- Filtering: simple includes-based matching; capped at 12 results.
- Accessibility: role="dialog", aria-modal, aria-expanded, aria-controls, aria-activedescendant, role="listbox", role="option".
- Focus management: autoFocus on input; body scroll lock via useLockBodyScroll.

```mermaid
flowchart TD
Start(["Palette Opened"]) --> Build["Build paletteItems<br/>from launches + valuations"]
Build --> Query{"searchQuery empty?"}
Query --> |Yes| Default["Return first 9 items"]
Query --> |No| Filter["Filter by label/tag/category<br/>substring match"]
Filter --> Limit["Limit to 12 results"]
Default --> Render["Render results list"]
Limit --> Render
Render --> Nav["Keyboard navigation:<br/>ArrowUp/ArrowDown/Enter"]
Nav --> Select["onSearchSelect(item)"]
Select --> Close["Close palette"]
```

**Diagram sources**
- [ExecutiveTopBar.tsx:100-160](file://components/ExecutiveTopBar.tsx#L100-L160)
- [ExecutiveTopBar.tsx:308-425](file://components/ExecutiveTopBar.tsx#L308-L425)

**Section sources**
- [ExecutiveTopBar.tsx:1-429](file://components/ExecutiveTopBar.tsx#L1-L429)
- [hooks.ts:22-35](file://lib/hooks.ts#L22-L35)

### App Page: Selection Handling and Navigation
Responsibilities:
- Provide onSearchSelect callback to ExecutiveTopBar
- Navigate to hero section for launch selections
- Highlight valuation/playbook cards and smooth-scroll to them
- Manage highlightId and timer to clear highlight after delay

Selection flow:
- Launch kind: scrolls to hero anchor.
- Valuation/playbook kind: sets highlightId and clears previous timer; grid ensures visibility and scrolls into view.

```mermaid
sequenceDiagram
participant TopBar as "ExecutiveTopBar"
participant Page as "TitanPulseDashboard"
participant Grid as "IntelligenceGrid"
TopBar->>Page : onSearchSelect({kind,id,label})
alt kind === 'launch'
Page->>Page : scrollToHero()
else
Page->>Page : setHighlightId(id)
Page->>Page : setTimeout(clear highlightId)
Page->>Grid : highlightId prop updated
Grid->>Grid : Ensure card visible & scrollIntoView
end
```

**Diagram sources**
- [page.tsx:149-162](file://app/page.tsx#L149-L162)
- [IntelligenceGrid.tsx:103-118](file://components/IntelligenceGrid.tsx#L103-L118)

**Section sources**
- [page.tsx:149-162](file://app/page.tsx#L149-L162)
- [IntelligenceGrid.tsx:103-118](file://components/IntelligenceGrid.tsx#L103-L118)

### Data Models and Index Construction
The palette constructs a unified index from two primary data sources:
- CeoLaunch: headline, executive_name, company_name, etc.
- StartupValuation: startup_name, sector, region, city_hub, stage, valuation_usd, tactical_playbook flag.

Index mapping:
- Launch items: kind = 'launch', label = headline, category = 'CEO Wire', tag = executive + company.
- Valuation items: kind = 'valuation' or 'playbook' depending on tactical_playbook flag; category derived from region or playbook presence; tag includes sector and hub/region.

Formatting:
- Currency values are formatted using formatCurrency for display in labels.

```mermaid
classDiagram
class CeoLaunch {
+string id
+string executive_name
+string company_name
+string headline
+string breakthrough_summary
+KeySpec[] key_specs
+string market_impact
+string source_url
+boolean is_breaking
+string published_at
+string created_at
+string avatar_url
+string verified_source
+number read_time_seconds
}
class StartupValuation {
+string id
+string startup_name
+string sector
+string region
+string city_hub
+string stage
+number valuation_usd
+number amount_raised_usd
+string implied_multiple
+string[] lead_investors
+FounderProfile founder_profile
+TacticalPlaybook tactical_playbook
+string updated_at
}
class PaletteItem {
+string id
+string kind
+string label
+string category
+string tag
}
CeoLaunch --> PaletteItem : "maps to"
StartupValuation --> PaletteItem : "maps to"
```

**Diagram sources**
- [types.ts:6-53](file://lib/types.ts#L6-L53)
- [ExecutiveTopBar.tsx:12-18](file://components/ExecutiveTopBar.tsx#L12-L18)
- [ExecutiveTopBar.tsx:100-123](file://components/ExecutiveTopBar.tsx#L100-L123)
- [format.ts:6-12](file://lib/format.ts#L6-L12)

**Section sources**
- [types.ts:6-53](file://lib/types.ts#L6-L53)
- [ExecutiveTopBar.tsx:100-123](file://components/ExecutiveTopBar.tsx#L100-L123)
- [format.ts:6-12](file://lib/format.ts#L6-L12)

### Search Algorithm and Ranking
Current algorithm:
- Substring matching across concatenated fields: label, tag, and category.
- Case-insensitive comparison.
- Results limited to 12 entries.
- No fuzzy matching or scoring; ranking is order-preserving from the underlying dataset.

Implications:
- Fast and predictable performance for small-to-medium datasets.
- Limited relevance ranking; exact matches are not prioritized over partial matches.
- No advanced features like tokenization, stemming, or fuzzy thresholds.

Optimization opportunities:
- Introduce weighted scoring for exact vs. partial matches.
- Add fuzzy matching (e.g., Levenshtein distance or trigram similarity) for robustness against typos.
- Precompute searchable tokens and indices for large datasets.
- Debounce input updates to reduce re-renders during rapid typing.

**Section sources**
- [ExecutiveTopBar.tsx:125-131](file://components/ExecutiveTopBar.tsx#L125-L131)

### Keyboard Shortcuts and Focus Management
Shortcuts:
- Global: ⌘K or Ctrl+K toggles palette open/close.
- Inside palette:
  - ArrowDown: move selection down.
  - ArrowUp: move selection up.
  - Enter: select current item.
  - Escape: close palette.

Focus management:
- Input field auto-focused when palette opens.
- Active option tracked via activeIndex and aria-activedescendant.
- Body scroll locked while palette is open.

Accessibility:
- Dialog uses role="dialog" and aria-modal="true".
- Combobox pattern with aria-expanded, aria-controls, aria-label.
- Listbox/listitem roles for results.

Cross-platform considerations:
- Both metaKey and ctrlKey are handled to support macOS and Windows/Linux.

**Section sources**
- [ExecutiveTopBar.tsx:85-98](file://components/ExecutiveTopBar.tsx#L85-L98)
- [ExecutiveTopBar.tsx:148-160](file://components/ExecutiveTopBar.tsx#L148-L160)
- [ExecutiveTopBar.tsx:308-425](file://components/ExecutiveTopBar.tsx#L308-L425)
- [hooks.ts:22-35](file://lib/hooks.ts#L22-L35)

### Category Filtering and Scopes
Quick filter scopes:
- CEO Drops → query "CEO Wire"
- Valuations → query "Valuation Comp"
- India Hubs → query "India Deal"
- Playbooks → query "Founder Playbook"

Behavior:
- Clicking a scope chip sets the search query to the predefined value.
- Combined with general text input, users can refine results further.

Note:
- These are convenience presets; they do not alter the underlying filtering algorithm.

**Section sources**
- [ExecutiveTopBar.tsx:63-68](file://components/ExecutiveTopBar.tsx#L63-L68)
- [ExecutiveTopBar.tsx:350-362](file://components/ExecutiveTopBar.tsx#L350-L362)

### Result Ranking Algorithms
Current ranking:
- Order-preserving from the constructed paletteItems array.
- No explicit scoring or ranking function.

Potential enhancements:
- Score matches by:
  - Exact prefix match > contains match
  - Field priority (label > tag > category)
  - Recency or importance signals (if available)
- Implement fuzzy matching with configurable threshold.
- Cache computed scores per query change.

**Section sources**
- [ExecutiveTopBar.tsx:125-131](file://components/ExecutiveTopBar.tsx#L125-L131)

### Usage Examples
Common commands:
- Open palette: press ⌘K or Ctrl+K.
- Search by keyword: type names like "Jensen", "Krutrim", "Cursor", "OpenAI".
- Filter by scope: click "CEO Drops", "Valuations", "India Hubs", or "Playbooks".
- Navigate results: use ArrowUp/ArrowDown.
- Select result: press Enter or click a row.
- Close palette: press Escape or click outside.

Integration outcomes:
- Selecting a launch scrolls to the hero section.
- Selecting a valuation/playbook highlights the corresponding card and scrolls it into view.

Custom command creation:
- Extend paletteItems to include additional kinds (e.g., external links, settings pages).
- Map new kinds to actions in onSearchSelect to navigate or trigger side effects.
- Add new scope chips for curated categories.

**Section sources**
- [ExecutiveTopBar.tsx:100-160](file://components/ExecutiveTopBar.tsx#L100-L160)
- [page.tsx:149-162](file://app/page.tsx#L149-L162)

## Dependency Analysis
The command palette depends on:
- Live data arrays (launches, valuations) provided by the page component.
- Formatting utilities for currency display.
- Hooks for scroll locking.
- Shared types for consistent data modeling.

```mermaid
graph LR
Page["app/page.tsx"] --> TopBar["components/ExecutiveTopBar.tsx"]
TopBar --> Types["lib/types.ts"]
TopBar --> Initial["lib/initialData.ts"]
TopBar --> Format["lib/format.ts"]
TopBar --> Hooks["lib/hooks.ts"]
TopBar --> Grid["components/IntelligenceGrid.tsx"]
TopBar --> Hero["components/HeroLaunchpad.tsx"]
```

**Diagram sources**
- [page.tsx:1-455](file://app/page.tsx#L1-L455)
- [ExecutiveTopBar.tsx:1-429](file://components/ExecutiveTopBar.tsx#L1-L429)
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [initialData.ts:1-287](file://lib/initialData.ts#L1-L287)
- [format.ts:1-67](file://lib/format.ts#L1-L67)
- [hooks.ts:1-36](file://lib/hooks.ts#L1-L36)
- [IntelligenceGrid.tsx:1-651](file://components/IntelligenceGrid.tsx#L1-L651)
- [HeroLaunchpad.tsx:1-346](file://components/HeroLaunchpad.tsx#L1-L346)

**Section sources**
- [ExecutiveTopBar.tsx:1-429](file://components/ExecutiveTopBar.tsx#L1-L429)
- [page.tsx:1-455](file://app/page.tsx#L1-L455)

## Performance Considerations
Current characteristics:
- O(n) substring filtering across label/tag/category.
- Hard caps on displayed results (9 default, 12 max).
- useMemo for paletteItems and results to avoid recomputation unless dependencies change.
- Lightweight DOM operations for arrow navigation and scrollIntoView.

Recommendations for large datasets:
- Debounce search input to reduce frequent re-renders.
- Precompute searchable tokens and build inverted indices.
- Use virtualization for long result lists.
- Introduce incremental scoring and early exits for non-matching segments.
- Avoid unnecessary re-renders by memoizing handlers and stable references.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Palette does not open:
  - Verify global keydown listener is attached and metaKey/ctrlKey handling is correct.
  - Check that no other handler prevents default behavior for ⌘K/Ctrl+K.
- Arrow keys not navigating:
  - Ensure onKeyDown is bound to the input and activeIndex updates correctly.
  - Confirm results length is greater than zero.
- Selected item not highlighted:
  - Validate handleSearchSelect logic for non-launch kinds.
  - Confirm IntelligenceGrid receives highlightId and scrolls into view.
- Background scroll not locked:
  - Verify useLockBodyScroll is called with isSearchOpen.
- Accessibility concerns:
  - Ensure dialog has role="dialog" and aria-modal="true".
  - Confirm combobox/listbox roles and aria-activedescendant are present.

**Section sources**
- [ExecutiveTopBar.tsx:85-98](file://components/ExecutiveTopBar.tsx#L85-L98)
- [ExecutiveTopBar.tsx:148-160](file://components/ExecutiveTopBar.tsx#L148-L160)
- [ExecutiveTopBar.tsx:308-425](file://components/ExecutiveTopBar.tsx#L308-L425)
- [page.tsx:149-162](file://app/page.tsx#L149-L162)
- [IntelligenceGrid.tsx:103-118](file://components/IntelligenceGrid.tsx#L103-L118)
- [hooks.ts:22-35](file://lib/hooks.ts#L22-L35)

## Conclusion
The executive command palette provides a fast, keyboard-centric way to search and navigate across CEO announcements and startup valuations. Its current implementation favors simplicity and accessibility, with straightforward substring search and minimal ranking. For larger datasets and richer interactions, consider introducing fuzzy matching, weighted scoring, debounced inputs, and virtualized lists. The palette integrates cleanly with the dashboard’s navigation and highlighting mechanisms, ensuring seamless user experiences across platforms.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### API Surface Summary
- Keyboard shortcuts:
  - ⌘K / Ctrl+K: Toggle palette
  - ArrowUp/ArrowDown: Navigate results
  - Enter: Select result
  - Escape: Close palette
- Props passed to ExecutiveTopBar:
  - launches: CeoLaunch[]
  - valuations: StartupValuation[]
  - connectionStatus: string
  - onSearchSelect: function
  - onOpenVault: function
  - vaultCount: number

**Section sources**
- [ExecutiveTopBar.tsx:20-27](file://components/ExecutiveTopBar.tsx#L20-L27)
- [ExecutiveTopBar.tsx:85-98](file://components/ExecutiveTopBar.tsx#L85-L98)
- [ExecutiveTopBar.tsx:148-160](file://components/ExecutiveTopBar.tsx#L148-L160)