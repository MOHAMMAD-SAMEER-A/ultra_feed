# ExecutiveTopBar Component

<cite>
**Referenced Files in This Document**
- [ExecutiveTopBar.tsx](file://components/ExecutiveTopBar.tsx)
- [types.ts](file://lib/types.ts)
- [page.tsx](file://app/page.tsx)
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
The ExecutiveTopBar component is the application’s primary navigation and command interface. It provides:
- A live financial ticker marquee for quick market context.
- A sticky institutional-style header with branding, connection status, and vault access.
- A Raycast/Linear-style command palette triggered by ⌘K (or Ctrl+K on Windows/Linux), enabling keyboard-driven search and navigation across CEO drops, startup valuations, and founder playbooks.

It integrates with the parent dashboard to receive live data, expose a selection callback for routing or highlighting results, and coordinate with the Founder Vault UI.

## Project Structure
The ExecutiveTopBar lives under components and consumes shared types and utilities from lib. The parent page composes it alongside other dashboard features.

```mermaid
graph TB
Page["app/page.tsx"] --> TopBar["components/ExecutiveTopBar.tsx"]
TopBar --> Types["lib/types.ts"]
TopBar --> InitialData["lib/initialData.ts"]
TopBar --> Format["lib/format.ts"]
TopBar --> Hooks["lib/hooks.ts"]
```

**Diagram sources**
- [ExecutiveTopBar.tsx:1-8](file://components/ExecutiveTopBar.tsx#L1-L8)
- [page.tsx:9-14](file://app/page.tsx#L9-L14)

**Section sources**
- [ExecutiveTopBar.tsx:1-8](file://components/ExecutiveTopBar.tsx#L1-L8)
- [page.tsx:9-14](file://app/page.tsx#L9-L14)

## Core Components
ExecutiveTopBar exposes a focused props interface and manages internal state for the command palette.

### Props Interface
- launches: Optional array of CEO launch items used to populate palette entries.
- valuations: Optional array of startup valuation items used to populate palette entries.
- connectionStatus: Connection state pill shown in the header.
- onSearchSelect: Callback invoked when a user selects a palette item; receives kind, id, and label.
- onOpenVault: Callback to open the Founder Vault drawer.
- vaultCount: Badge count displayed next to the Vault button.

### Internal State
- isSearchOpen: Controls visibility of the command palette overlay.
- searchQuery: Current text input value inside the palette.
- activeIndex: Index of the currently highlighted result during keyboard navigation.
- listRef: Reference to the scrollable results container for auto-scrolling into view.

**Section sources**
- [ExecutiveTopBar.tsx:20-27](file://components/ExecutiveTopBar.tsx#L20-L27)
- [ExecutiveTopBar.tsx:78-83](file://components/ExecutiveTopBar.tsx#L78-L83)

## Architecture Overview
ExecutiveTopBar acts as both a visual header and a command center. It transforms incoming data into a unified palette index, filters results based on user input, and delegates actions to the parent via callbacks.

```mermaid
sequenceDiagram
participant User as "User"
participant Page as "app/page.tsx"
participant TopBar as "ExecutiveTopBar.tsx"
participant Palette as "Command Palette"
User->>Page : Interact with dashboard
Page->>TopBar : Pass launches, valuations, connectionStatus, callbacks
User->>Palette : Press ⌘K / Ctrl+K
Palette->>TopBar : Toggle isSearchOpen
User->>Palette : Type query
Palette->>TopBar : Update searchQuery
TopBar->>TopBar : Compute results (filter + limit)
User->>Palette : ArrowDown/ArrowUp/Enter
Palette->>TopBar : Navigate/select item
TopBar->>Page : onSearchSelect({kind,id,label})
Page->>Page : Highlight or navigate to result
```

**Diagram sources**
- [ExecutiveTopBar.tsx:85-98](file://components/ExecutiveTopBar.tsx#L85-L98)
- [ExecutiveTopBar.tsx:125-131](file://components/ExecutiveTopBar.tsx#L125-L131)
- [ExecutiveTopBar.tsx:148-160](file://components/ExecutiveTopBar.tsx#L148-L160)
- [page.tsx:149-162](file://app/page.tsx#L149-L162)

## Detailed Component Analysis

### Command Palette Trigger and Keyboard Shortcuts
- Global shortcut: Listens for Meta+K or Control+K to toggle the palette. Escape closes it.
- Visual trigger: Desktop shows a search bar with a visible ⌘K hint; mobile shows a search icon.
- Body scroll lock: When the palette is open, body scrolling is locked to prevent background movement.

```mermaid
flowchart TD
Start(["Keyboard Event"]) --> CheckCmd["Check Meta/Ctrl + K"]
CheckCmd --> |True| Toggle["Toggle isSearchOpen"]
CheckCmd --> |False| Next["Check Escape"]
Next --> |Escape and Open| Close["Close palette"]
Next --> |Other| End(["No action"])
Toggle --> End
Close --> End
```

**Diagram sources**
- [ExecutiveTopBar.tsx:85-98](file://components/ExecutiveTopBar.tsx#L85-L98)

**Section sources**
- [ExecutiveTopBar.tsx:85-98](file://components/ExecutiveTopBar.tsx#L85-L98)
- [ExecutiveTopBar.tsx:244-261](file://components/ExecutiveTopBar.tsx#L244-L261)
- [ExecutiveTopBar.tsx:282-289](file://components/ExecutiveTopBar.tsx#L282-L289)
- [ExecutiveTopBar.tsx:83](file://components/ExecutiveTopBar.tsx#L83)

### Data Modeling and Palette Index Construction
- PaletteItem: Internal normalized shape with id, kind, label, category, and tag.
- Launches map to kind 'launch' with category 'CEO Wire'.
- Valuations map to kind 'valuation' or 'playbook' depending on tactical_playbook presence; categories include 'India Deal' and 'Valuation Comp'.
- Uses useMemo to compute paletteItems from current launches and valuations.

```mermaid
classDiagram
class CeoLaunch {
+string id
+string executive_name
+string company_name
+string headline
+string market_impact
+string source_url
+boolean is_breaking
+string published_at
+string created_at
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
- [types.ts:6-21](file://lib/types.ts#L6-L21)
- [types.ts:39-53](file://lib/types.ts#L39-L53)
- [ExecutiveTopBar.tsx:12-18](file://components/ExecutiveTopBar.tsx#L12-L18)
- [ExecutiveTopBar.tsx:101-123](file://components/ExecutiveTopBar.tsx#L101-L123)

**Section sources**
- [ExecutiveTopBar.tsx:101-123](file://components/ExecutiveTopBar.tsx#L101-L123)
- [types.ts:6-21](file://lib/types.ts#L6-L21)
- [types.ts:39-53](file://lib/types.ts#L39-L53)

### Search Algorithm and Result Filtering
- Normalizes query to lowercase trimmed string.
- If empty, returns first nine default items.
- Otherwise, filters by label, tag, and category using substring matching.
- Limits results to twelve items.

```mermaid
flowchart TD
Q["searchQuery.trim().toLowerCase()"] --> Empty{"Is empty?"}
Empty --> |Yes| Default["Return first 9 items"]
Empty --> |No| Filter["Filter by label/tag/category"]
Filter --> Limit["Slice to max 12"]
Limit --> Results["Results"]
Default --> Results
```

**Diagram sources**
- [ExecutiveTopBar.tsx:125-131](file://components/ExecutiveTopBar.tsx#L125-L131)

**Section sources**
- [ExecutiveTopBar.tsx:125-131](file://components/ExecutiveTopBar.tsx#L125-L131)

### Keyboard Navigation and Selection
- ArrowDown/ArrowUp adjust activeIndex within bounds.
- Enter selects the currently active item and invokes onSearchSelect.
- Active row scrolls into view automatically.
- Mouse hover updates activeIndex for mouse users.

```mermaid
flowchart TD
Key["Keydown in palette"] --> Down{"ArrowDown?"}
Down --> |Yes| Inc["Increment activeIndex bounded"]
Down --> |No| Up{"ArrowUp?"}
Up --> |Yes| Dec["Decrement activeIndex bounded"]
Up --> |No| Enter{"Enter?"}
Enter --> |Yes| Select["selectItem(activeIndex)"]
Enter --> |No| Other["Ignore"]
Inc --> Scroll["Scroll active into view"]
Dec --> Scroll
Select --> Close["Close palette"]
```

**Diagram sources**
- [ExecutiveTopBar.tsx:137-141](file://components/ExecutiveTopBar.tsx#L137-L141)
- [ExecutiveTopBar.tsx:148-160](file://components/ExecutiveTopBar.tsx#L148-L160)
- [ExecutiveTopBar.tsx:377-410](file://components/ExecutiveTopBar.tsx#L377-L410)

**Section sources**
- [ExecutiveTopBar.tsx:137-141](file://components/ExecutiveTopBar.tsx#L137-L141)
- [ExecutiveTopBar.tsx:148-160](file://components/ExecutiveTopBar.tsx#L148-L160)
- [ExecutiveTopBar.tsx:377-410](file://components/ExecutiveTopBar.tsx#L377-L410)

### Integration with Parent Application
- Parent passes live launches, valuations, and connectionStatus.
- onSearchSelect triggers highlight or navigation behavior in the parent.
- onOpenVault opens the Founder Vault drawer; vaultCount displays badge.

```mermaid
sequenceDiagram
participant Page as "app/page.tsx"
participant TopBar as "ExecutiveTopBar.tsx"
Page->>TopBar : launches, valuations, connectionStatus
Page->>TopBar : onOpenVault, vaultCount
Page->>TopBar : onSearchSelect(handler)
TopBar-->>Page : onSearchSelect({kind,id,label})
Page->>Page : scrollToHero or setHighlightId
```

**Diagram sources**
- [page.tsx:319-326](file://app/page.tsx#L319-L326)
- [page.tsx:149-162](file://app/page.tsx#L149-L162)

**Section sources**
- [page.tsx:319-326](file://app/page.tsx#L319-L326)
- [page.tsx:149-162](file://app/page.tsx#L149-L162)

### Accessibility Features
- Semantic roles: dialog, combobox, listbox, option with aria-selected.
- aria-labels for search input, results list, and modal.
- aria-expanded and aria-controls for accessibility tree linkage.
- sr-only screen reader announcement for the ticker.
- Focus management: autoFocus on input when palette opens.
- Skip link provided at the page level for keyboard users.

**Section sources**
- [ExecutiveTopBar.tsx:308-321](file://components/ExecutiveTopBar.tsx#L308-L321)
- [ExecutiveTopBar.tsx:322-348](file://components/ExecutiveTopBar.tsx#L322-L348)
- [ExecutiveTopBar.tsx:364-370](file://components/ExecutiveTopBar.tsx#L364-L370)
- [ExecutiveTopBar.tsx:377-410](file://components/ExecutiveTopBar.tsx#L377-L410)
- [page.tsx:307-313](file://app/page.tsx#L307-L313)

### Customization Examples

#### Customize Appearance
- Modify Tailwind classes in the header, palette overlay, and result rows to match your design system.
- Adjust color tokens for status pills and hover states.
- Change placeholder text and scope chips labels to align with product terminology.

#### Add New Commands
- Extend PaletteItem kinds and categories to support new entity types.
- Map additional data sources into paletteItems using the same pattern as launches and valuations.
- Handle selection in onSearchSelect by adding branches for new kinds.

#### Handle Different Data Types
- Normalize external data into PaletteItem before rendering.
- Use formatCurrency or custom formatters for display strings.
- Ensure stable ids for each item to avoid re-renders and focus issues.

[No sources needed since this section provides general guidance]

## Dependency Analysis
ExecutiveTopBar depends on:
- React hooks for state and effects.
- Shared types for data modeling.
- Utility functions for formatting and scroll locking.
- Initial ticker data for the marquee.

```mermaid
graph LR
React["React"] --> TopBar["ExecutiveTopBar.tsx"]
Types["lib/types.ts"] --> TopBar
Format["lib/format.ts"] --> TopBar
Hooks["lib/hooks.ts"] --> TopBar
InitialData["lib/initialData.ts"] --> TopBar
```

**Diagram sources**
- [ExecutiveTopBar.tsx:1-8](file://components/ExecutiveTopBar.tsx#L1-L8)

**Section sources**
- [ExecutiveTopBar.tsx:1-8](file://components/ExecutiveTopBar.tsx#L1-L8)

## Performance Considerations
- Memoized palette construction: paletteItems uses useMemo to avoid recomputation on unrelated renders.
- Memoized filtering: results uses useMemo to compute filtered output only when inputs change.
- Input limiting: default slice of nine items and maximum twelve results reduce DOM size.
- Efficient event handling: global keydown listener is attached once and cleaned up properly.
- Scroll optimization: active row scrolls into view only when activeIndex changes.

Recommendations for large datasets:
- Virtualize the results list if exceeding hundreds of items.
- Debounce search input to reduce filter computations.
- Precompute searchable fields (e.g., combined searchable string) to speed substring checks.
- Consider incremental search indexing for advanced queries.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Search Latency
Symptoms:
- Typing feels sluggish with many results.

Checks:
- Verify that results are memoized and not recalculated unnecessarily.
- Confirm that the dataset passed to the component is not excessively large without virtualization.

Actions:
- Introduce debounced search input.
- Limit initial default results and implement pagination or virtualization.

**Section sources**
- [ExecutiveTopBar.tsx:125-131](file://components/ExecutiveTopBar.tsx#L125-L131)

### Keyboard Shortcut Conflicts
Symptoms:
- ⌘K does not open the palette or conflicts with browser/app shortcuts.

Checks:
- Ensure the global keydown listener is present and prevents default behavior for the shortcut.
- Confirm no other global listeners intercept the same keys earlier.

Actions:
- Scope the shortcut to the app root or use a dedicated hook to manage global shortcuts.
- Provide an alternative trigger (button) for devices where meta key is unavailable.

**Section sources**
- [ExecutiveTopBar.tsx:85-98](file://components/ExecutiveTopBar.tsx#L85-L98)

### Modal Not Closing on Escape
Symptoms:
- Pressing Escape does not close the palette.

Checks:
- Verify the Escape branch condition includes isSearchOpen.
- Ensure the listener is attached to window and cleanup occurs on unmount.

Actions:
- Re-check the keydown handler logic and dependency arrays.

**Section sources**
- [ExecutiveTopBar.tsx:85-98](file://components/ExecutiveTopBar.tsx#L85-L98)

### Selection Does Nothing
Symptoms:
- Selecting a result does not navigate or highlight.

Checks:
- Confirm onSearchSelect is passed from the parent and invoked with correct payload.
- Validate parent handler logic for kind-based branching.

Actions:
- Inspect parent’s handleSearchSelect implementation and ensure it handles all expected kinds.

**Section sources**
- [ExecutiveTopBar.tsx:143-146](file://components/ExecutiveTopBar.tsx#L143-L146)
- [page.tsx:149-162](file://app/page.tsx#L149-L162)

### Body Scroll Still Moves Behind Modal
Symptoms:
- Background content scrolls while the palette is open.

Checks:
- Ensure useLockBodyScroll is called with isSearchOpen.
- Verify the hook implementation locks document.body overflow.

Actions:
- Confirm the hook is correctly imported and applied.

**Section sources**
- [ExecutiveTopBar.tsx:83](file://components/ExecutiveTopBar.tsx#L83)

## Conclusion
ExecutiveTopBar centralizes navigation, live status, and a powerful command palette for fast discovery and navigation across the application’s intelligence feeds. Its architecture emphasizes performance through memoization, robust accessibility semantics, and clear integration points with the parent dashboard. By following the customization and troubleshooting guidance, teams can extend the palette, adapt its appearance, and maintain reliable keyboard interactions even as datasets grow.