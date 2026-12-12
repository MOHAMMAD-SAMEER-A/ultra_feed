# Component Library

<cite>
**Referenced Files in This Document**
- [page.tsx](file://app/page.tsx)
- [globals.css](file://app/globals.css)
- [ExecutiveTopBar.tsx](file://components/ExecutiveTopBar.tsx)
- [HeroLaunchpad.tsx](file://components/HeroLaunchpad.tsx)
- [IntelligenceGrid.tsx](file://components/IntelligenceGrid.tsx)
- [LiveWireBanner.tsx](file://components/LiveWireBanner.tsx)
- [PlaybookModal.tsx](file://components/PlaybookModal.tsx)
- [FounderVault.tsx](file://components/FounderVault.tsx)
- [types.ts](file://lib/types.ts)
- [useVault.ts](file://lib/useVault.ts)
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
This document describes the TitanPulse UI component library. It focuses on each React component’s props, state, event handlers, customization options, composition relationships, styling approach, responsive behavior, accessibility features, and animation system. It also provides guidelines for extending components and creating new ones following the established patterns.

TitanPulse is a terminal-style executive intelligence dashboard built with Next.js App Router and React client components. The UI surface consists of:
- A live marquee and command palette header
- An asymmetric hero section for breaking CEO drops and valuation radar
- A filterable bento grid for launches, valuations, and playbooks
- A slide-over founder vault drawer
- A deep-dive playbook modal
- A real-time breaking drop banner

The application state lives primarily in the root page component, which manages SSE wire updates, vault integration, toasts, connection status, and cross-component navigation such as highlighting cards after command palette selection.

## Project Structure
The UI layer is organized by feature-oriented components under `components/`, with shared types and hooks under `lib/`. The root page composes all components and owns global state. Global styles, animations, and design tokens are defined in `app/globals.css`.

```mermaid
graph TB
Page["app/page.tsx<br/>Root Dashboard State"] --> TopBar["components/ExecutiveTopBar.tsx"]
Page --> Hero["components/HeroLaunchpad.tsx"]
Page --> Grid["components/IntelligenceGrid.tsx"]
Page --> Banner["components/LiveWireBanner.tsx"]
Page --> Vault["components/FounderVault.tsx"]
Page --> Modal["components/PlaybookModal.tsx"]
Page --> VaultHook["lib/useVault.ts"]
Types["lib/types.ts"] --> Hero
Types --> Grid
Types --> Modal
Styles["app/globals.css<br/>Tokens, Animations, Motion"] --> TopBar
Styles --> Hero
Styles --> Grid
Styles --> Banner
Styles --> Vault
Styles --> Modal
```

**Diagram sources**
- [page.tsx:54-364](file://app/page.tsx#L54-L364)
- [ExecutiveTopBar.tsx:70-428](file://components/ExecutiveTopBar.tsx#L70-L428)
- [HeroLaunchpad.tsx:28-345](file://components/HeroLaunchpad.tsx#L28-L345)
- [IntelligenceGrid.tsx:35-649](file://components/IntelligenceGrid.tsx#L35-L649)
- [LiveWireBanner.tsx:15-82](file://components/LiveWireBanner.tsx#L15-L82)
- [PlaybookModal.tsx:26-200](file://components/PlaybookModal.tsx#L26-L200)
- [FounderVault.tsx:25-284](file://components/FounderVault.tsx#L25-L284)
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [globals.css:1-270](file://app/globals.css#L1-L270)

**Section sources**
- [page.tsx:54-364](file://app/page.tsx#L54-L364)
- [globals.css:1-270](file://app/globals.css#L1-L270)

## Core Components
This section documents each UI component’s interface, internal state, events, and customization points.

### ExecutiveTopBar
A sticky institutional header with a financial marquee ticker, brand identity, command palette trigger, live connection status pill, mobile search button, and vault trigger.

- Props
  - `launches`: Optional array of launch items used to build palette results.
  - `valuations`: Optional array of valuation items used to build palette results.
  - `connectionStatus`: Connection state string controlling the live status pill.
  - `onSearchSelect`: Callback invoked when a palette result is selected.
  - `onOpenVault`: Callback to open the Founder Vault drawer.
  - `vaultCount`: Number badge displayed next to the vault trigger.

- Internal State
  - `isSearchOpen`: Controls command palette visibility.
  - `searchQuery`: Current palette search text.
  - `activeIndex`: Keyboard-selected palette row index.
  - `listRef`: Reference to the palette results list for scroll management.

- Event Handlers
  - Keyboard listener opens/closes the palette via `⌘K` or `Ctrl+K`; `Escape` closes it.
  - Arrow keys navigate palette results; `Enter` selects the active item.
  - `selectItem` invokes `onSearchSelect` and closes the palette.
  - Mobile and desktop search buttons open the palette.
  - Vault button calls `onOpenVault`.

- Customization Options
  - Status configuration object maps connection states to labels, colors, and ping indicators.
  - Scope chips allow quick filtering by predefined queries.
  - Palette items are derived from live data rather than hardcoded lists.

- Accessibility
  - `role="status"` for connection status.
  - Dialog-like palette uses `role="dialog"`, `aria-modal`, and `aria-label`.
  - Combobox input has `role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, and `aria-label`.
  - Listbox and options use `role="listbox"` and `role="option"` with `aria-selected`.
  - Screen-reader-only label for the marquee ticker.

- Styling and Animation
  - Uses Tailwind utility classes for layout, spacing, and color.
  - Marquee uses continuous CSS animation with mask fade.
  - Palette overlay uses fade-in and zoom-in animations.

**Section sources**
- [ExecutiveTopBar.tsx:20-27](file://components/ExecutiveTopBar.tsx#L20-L27)
- [ExecutiveTopBar.tsx:70-160](file://components/ExecutiveTopBar.tsx#L70-L160)
- [ExecutiveTopBar.tsx:164-428](file://components/ExecutiveTopBar.tsx#L164-L428)

### HeroLaunchpad
An asymmetric split hero presenting the latest CEO drop alongside valuation radar and an under-30 founder playbook preview.

- Props
  - `featuredLaunch`: Featured CEO launch object.
  - `featuredValuation`: Featured startup valuation object.
  - `onBookmarkLaunch`: Callback to bookmark/unbookmark a launch.
  - `onBookmarkValuation`: Callback to bookmark/unbookmark a valuation.
  - `isLaunchBookmarked`: Boolean indicating whether the featured launch is saved.
  - `isValuationBookmarked`: Boolean indicating whether the featured valuation is saved.
  - `onSelectPlaybook`: Optional callback to open the playbook modal for the featured valuation.

- Internal State
  - `copiedLink`: Temporary state for share-to-clipboard feedback.
  - `now`: Relative time reference for displaying “LIVE WIRE” timestamps.

- Event Handlers
  - Share handler copies the current URL and shows a success indicator.
  - Bookmark buttons call parent-provided callbacks.
  - Playbook inspection button calls `onSelectPlaybook` if provided.

- Composition Relationships
  - Displays launch headline, breakthrough specs, market impact, read time, and source link.
  - Shows valuation name, region ecosystem, stage, implied multiple, lead investors, total raised, and playbook teaser.

- Accessibility
  - Share and bookmark buttons include `title` and `aria-label` attributes.
  - External links use `target="_blank"` with `rel="noopener noreferrer"`.

- Styling and Animation
  - Elevated card surfaces with hover lift and border transitions.
  - Live beacon uses pulsing animation class.
  - Responsive grid switches from single column to 12-column layout on large screens.

**Section sources**
- [HeroLaunchpad.tsx:18-36](file://components/HeroLaunchpad.tsx#L18-L36)
- [HeroLaunchpad.tsx:37-45](file://components/HeroLaunchpad.tsx#L37-L45)
- [HeroLaunchpad.tsx:47-345](file://components/HeroLaunchpad.tsx#L47-L345)

### IntelligenceGrid
A filterable bento grid rendering CEO drops, startup valuations, and builder playbooks with tabs, region lens, inline search, and deep-link highlight support.

- Props
  - `launches`: Array of CEO launch items.
  - `valuations`: Array of startup valuation items.
  - `onBookmarkLaunch`: Callback to bookmark/unbookmark a launch.
  - `onBookmarkValuation`: Callback to bookmark/unbookmark a valuation.
  - `isLaunchBookmarked`: Function returning whether a launch ID is bookmarked.
  - `isValuationBookmarked`: Function returning whether a valuation ID is bookmarked.
  - `onInspectPlaybook`: Callback to open the playbook modal for a valuation.
  - `onInjectSimulatedDrop`: Optional test hook to simulate a breaking drop.
  - `isSimulating`: Disabled state for the simulated drop button.
  - `highlightId`: Optional ID to visually highlight a card after deep-link navigation.

- Internal State
  - `activeTab`: Tab selector among all, launches, valuations, playbooks.
  - `regionFilter`: Region lens among all, India, global.
  - `searchQuery`: Inline feed filter text.
  - `copiedId`: Temporary state for share feedback per card.
  - `now`: Relative time reference for timestamps.

- Filtering Logic
  - Launches filtered by headline, executive name, company name, and breakthrough summary.
  - Valuations filtered by region lens and search across startup name, sector, city hub, and founder name.
  - Playbooks filtered similarly but only include valuations with tactical playbooks.
  - Empty state displays when no results match the active tab and filters.

- Event Handlers
  - Share handler copies card-specific text and shows success feedback.
  - Card activation supports keyboard Enter/Space for interactive cards.
  - Deep-link effect ensures highlighted card is visible and scrolls into view.

- Accessibility
  - Cards with actions have `role="button"`, `tabIndex`, and `aria-label`.
  - Tabs use `aria-pressed`.
  - Search input has `aria-label`.
  - Clear filter button has `aria-label`.

- Styling and Animation
  - Staggered card entrance using CSS custom property `--enter-delay`.
  - Highlight pulse animation applied when `highlightId` matches a card.
  - Segmented control and region lens styled with consistent borders and hover states.

**Section sources**
- [IntelligenceGrid.tsx:19-30](file://components/IntelligenceGrid.tsx#L19-L30)
- [IntelligenceGrid.tsx:35-118](file://components/IntelligenceGrid.tsx#L35-L118)
- [IntelligenceGrid.tsx:120-157](file://components/IntelligenceGrid.tsx#L120-L157)
- [IntelligenceGrid.tsx:158-649](file://components/IntelligenceGrid.tsx#L158-L649)

### LiveWireBanner
A top-center breaking news toast that auto-dismisses after a fixed duration and allows viewing or dismissing the latest drop.

- Props
  - `latestDrop`: Optional CEO launch object representing the latest breaking drop.
  - `onDismiss`: Callback to dismiss the banner.
  - `onView`: Callback to view the drop (typically scrolling to hero).

- Internal State
  - No local state beyond lifecycle timers.

- Event Handlers
  - Auto-dismiss timer resets whenever `latestDrop` changes.
  - View button calls `onView`.
  - Dismiss button calls `onDismiss`.

- Accessibility
  - Container uses `role="status"` and `aria-live="polite"` for screen readers.
  - Dismiss button includes `aria-label`.

- Styling and Animation
  - Slide-in-from-top animation on mount.
  - Countdown rail animates width over 8 seconds.
  - Backdrop blur and elevated card styling.

**Section sources**
- [LiveWireBanner.tsx:7-11](file://components/LiveWireBanner.tsx#L7-L11)
- [LiveWireBanner.tsx:15-27](file://components/LiveWireBanner.tsx#L15-L27)
- [LiveWireBanner.tsx:29-82](file://components/LiveWireBanner.tsx#L29-L82)

### PlaybookModal
A modal deep-dive into an under-30 founder playbook, including early wedge, tech stack, burn/runway, unit economics, growth loop, and copy-to-clipboard functionality.

- Props
  - `valuation`: Optional startup valuation object; modal renders only when it contains a tactical playbook.
  - `onClose`: Callback to close the modal.
  - `onBookmark`: Callback to bookmark/unbookmark the valuation.
  - `isBookmarked`: Boolean indicating whether the valuation is saved.

- Internal State
  - `copied`: Temporary state for copy feedback.
  - `isModalOpen`: Derived boolean based on presence of tactical playbook.

- Event Handlers
  - ESC key closes the modal.
  - Copy handler formats teardown brief and copies to clipboard.
  - Bookmark button toggles via `onBookmark`.

- Accessibility
  - Modal container uses `role="dialog"`, `aria-modal`, and `aria-labelledby`.
  - Body scroll lock while modal is open.
  - Close button and bookmark button include accessible titles.

- Styling and Animation
  - Fade-in overlay and zoom-in content.
  - Scrollable content area with overscroll containment.
  - Gauge bars for visual metrics.

**Section sources**
- [PlaybookModal.tsx:19-24](file://components/PlaybookModal.tsx#L19-L24)
- [PlaybookModal.tsx:26-57](file://components/PlaybookModal.tsx#L26-L57)
- [PlaybookModal.tsx:59-200](file://components/PlaybookModal.tsx#L59-L200)

### FounderVault
A slide-over drawer providing local-first dossier storage, folder filtering, export engine (Markdown, JSON), print briefing, and copy-to-clipboard for individual entries.

- Props
  - `vault`: Object returned by `useVault()` containing state and methods.

- Internal State
  - `copiedId`: Temporary state for copy feedback per vault item.
  - `now`: Relative time reference for saved timestamps.

- Event Handlers
  - ESC key closes the drawer.
  - Folder filter buttons update selected folder.
  - Copy handler formats entry text and copies to clipboard.
  - Remove button deletes an item via `vault.removeItem`.
  - Export buttons invoke `vault.exportAsMarkdown`, `vault.exportAsJSON`, and `vault.printBriefing`.

- Accessibility
  - Drawer uses `role="dialog"`, `aria-modal`, `aria-label`, and `aria-hidden`.
  - Floating trigger button includes `aria-label`.
  - Close button includes title hint.

- Styling and Animation
  - Fixed floating dock pill with scale transitions.
  - Backdrop fade-in.
  - Drawer slides in/out with transform transition.
  - Empty state with dashed border and guidance text.

**Section sources**
- [FounderVault.tsx:21-23](file://components/FounderVault.tsx#L21-L23)
- [FounderVault.tsx:25-66](file://components/FounderVault.tsx#L25-L66)
- [FounderVault.tsx:68-284](file://components/FounderVault.tsx#L68-L284)

## Architecture Overview
The root page orchestrates data flow, real-time updates, and user interactions across components.

```mermaid
sequenceDiagram
participant User as "User"
participant Page as "Root Page"
participant SSE as "SSE Stream"
participant TopBar as "ExecutiveTopBar"
participant Grid as "IntelligenceGrid"
participant Banner as "LiveWireBanner"
participant Vault as "FounderVault"
participant Modal as "PlaybookModal"
User->>Page : Open dashboard
Page->>SSE : Connect /api/stream/launches
SSE-->>Page : INITIAL_STATE / BREAKING_DROP
Page->>Page : Update launches/valuations/state
Page->>Banner : Set incomingLiveDrop
Page->>TopBar : Pass connectionStatus + data
Page->>Grid : Pass launches/valuations + highlightId
User->>TopBar : ⌘K search select
TopBar->>Page : onSearchSelect(item)
Page->>Grid : Set highlightId
User->>Grid : Click bookmark
Grid->>Page : onBookmarkLaunch/onBookmarkValuation
Page->>Vault : toggleBookmark(...)
Vault-->>Page : added/removed
Page->>Page : pushToast(...)
User->>Grid : Inspect playbook
Grid->>Page : onInspectPlaybook(val)
Page->>Modal : setSelectedPlaybook(val)
```

**Diagram sources**
- [page.tsx:80-142](file://app/page.tsx#L80-L142)
- [page.tsx:149-162](file://app/page.tsx#L149-L162)
- [page.tsx:164-209](file://app/page.tsx#L164-L209)
- [page.tsx:315-364](file://app/page.tsx#L315-L364)
- [ExecutiveTopBar.tsx:85-160](file://components/ExecutiveTopBar.tsx#L85-L160)
- [IntelligenceGrid.tsx:103-118](file://components/IntelligenceGrid.tsx#L103-L118)

## Detailed Component Analysis

### ExecutiveTopBar Analysis
The top bar combines three primary concerns:
- Real-time connection status visualization
- Command palette search across live data
- Navigation triggers for vault and mobile search

```mermaid
flowchart TD
Start(["Mount ExecutiveTopBar"]) --> InitState["Initialize search state<br/>isSearchOpen, searchQuery, activeIndex"]
InitState --> KeyListener["Attach window keydown listener"]
KeyListener --> CmdK{"⌘K/Ctrl+K pressed?"}
CmdK --> |Yes| TogglePalette["Toggle isSearchOpen"]
CmdK --> |No| CheckEsc{"ESC pressed?"}
CheckEsc --> |Yes| ClosePalette["Set isSearchOpen=false"]
CheckEsc --> |No| RenderHeader["Render marquee + header"]
RenderHeader --> PaletteTrigger{"Search button clicked?"}
PaletteTrigger --> |Yes| OpenPalette["Set isSearchOpen=true"]
OpenPalette --> BuildPalette["Build paletteItems from launches/valuations"]
BuildPalette --> FilterResults["Filter results by searchQuery"]
FilterResults --> KeyboardNav["ArrowUp/Down/Enter handling"]
KeyboardNav --> SelectItem["Invoke onSearchSelect and close palette"]
```

**Diagram sources**
- [ExecutiveTopBar.tsx:70-160](file://components/ExecutiveTopBar.tsx#L70-L160)
- [ExecutiveTopBar.tsx:308-423](file://components/ExecutiveTopBar.tsx#L308-L423)

**Section sources**
- [ExecutiveTopBar.tsx:70-160](file://components/ExecutiveTopBar.tsx#L70-L160)
- [ExecutiveTopBar.tsx:164-428](file://components/ExecutiveTopBar.tsx#L164-L428)

### HeroLaunchpad Analysis
The hero presents two main data domains side-by-side:
- Left: CEO drop dossier with metadata, specs, and market impact
- Right: Valuation radar and playbook teaser

```mermaid
classDiagram
class HeroLaunchpad {
+props : featuredLaunch
+props : featuredValuation
+props : onBookmarkLaunch
+props : onBookmarkValuation
+props : isLaunchBookmarked
+props : isValuationBookmarked
+props : onSelectPlaybook
+state : copiedLink
+state : now
+handleShare()
}
```

**Diagram sources**
- [HeroLaunchpad.tsx:18-36](file://components/HeroLaunchpad.tsx#L18-L36)
- [HeroLaunchpad.tsx:37-45](file://components/HeroLaunchpad.tsx#L37-L45)

**Section sources**
- [HeroLaunchpad.tsx:28-345](file://components/HeroLaunchpad.tsx#L28-L345)

### IntelligenceGrid Analysis
The grid implements multi-axis filtering and interaction:
- Tabs: All, CEO Drops, Valuations & Deals, Builder Playbooks
- Region Lens: All Regions, India Tech Hubs, Global Labs
- Inline Search: Filters across relevant fields
- Deep-link Highlight: Smooth-scroll and pulse animation for command palette jumps

```mermaid
flowchart TD
Input["User input:<br/>tabs, region, search"] --> ComputeFilters["Compute filteredLaunches,<br/>filteredValuations,<br/>filteredPlaybooks"]
ComputeFilters --> RenderCards["Render cards with bookmarks,<br/>share, and actions"]
RenderCards --> Interaction{"Card action?"}
Interaction --> |Bookmark| CallParent["Call onBookmarkLaunch/onBookmarkValuation"]
Interaction --> |Inspect Playbook| CallInspect["Call onInspectPlaybook"]
Interaction --> |Share| HandleShare["Copy text and show feedback"]
ComputeFilters --> DeepLink{"highlightId present?"}
DeepLink --> EnsureVisible["Reset filters if needed,<br/>scrollIntoView"]
```

**Diagram sources**
- [IntelligenceGrid.tsx:70-118](file://components/IntelligenceGrid.tsx#L70-L118)
- [IntelligenceGrid.tsx:120-157](file://components/IntelligenceGrid.tsx#L120-L157)
- [IntelligenceGrid.tsx:158-649](file://components/IntelligenceGrid.tsx#L158-L649)

**Section sources**
- [IntelligenceGrid.tsx:35-649](file://components/IntelligenceGrid.tsx#L35-L649)

### LiveWireBanner Analysis
The banner is a lightweight notification component focused on timing and dismissal.

```mermaid
flowchart TD
Mount["Mount LiveWireBanner"] --> HasDrop{"latestDrop present?"}
HasDrop --> |No| Hide["Return null"]
HasDrop --> |Yes| Timer["Start 8s auto-dismiss timer"]
Timer --> Action{"User clicks View or Dismiss"}
Action --> |View| onView["Invoke onView(latestDrop)"]
Action --> |Dismiss| onDismiss["Invoke onDismiss()"]
onView --> ClearTimer["Clear timer"]
onDismiss --> ClearTimer
```

**Diagram sources**
- [LiveWireBanner.tsx:15-27](file://components/LiveWireBanner.tsx#L15-L27)
- [LiveWireBanner.tsx:29-82](file://components/LiveWireBanner.tsx#L29-L82)

**Section sources**
- [LiveWireBanner.tsx:7-11](file://components/LiveWireBanner.tsx#L7-L11)
- [LiveWireBanner.tsx:15-82](file://components/LiveWireBanner.tsx#L15-L82)

### PlaybookModal Analysis
The modal exposes a structured breakdown of a founder’s tactical playbook.

```mermaid
classDiagram
class PlaybookModal {
+props : valuation
+props : onClose
+props : onBookmark
+props : isBookmarked
+state : copied
+state : isModalOpen
+copyPlaybook()
}
```

**Diagram sources**
- [PlaybookModal.tsx:19-24](file://components/PlaybookModal.tsx#L19-L24)
- [PlaybookModal.tsx:26-57](file://components/PlaybookModal.tsx#L26-L57)

**Section sources**
- [PlaybookModal.tsx:26-200](file://components/PlaybookModal.tsx#L26-L200)

### FounderVault Analysis
The vault drawer integrates with `useVault` to manage local-first storage and exports.

```mermaid
flowchart TD
OpenDrawer["Open FounderVault"] --> LoadData["Load items from localStorage/default"]
LoadData --> FilterByFolder["Filter items by selectedFolder"]
FilterByFolder --> RenderList["Render vault items"]
RenderList --> Actions{"User action"}
Actions --> |Copy| CopyText["Format text and copyToClipboard"]
Actions --> |Remove| RemoveItem["Call removeItem(id)"]
Actions --> |Export MD| ExportMD["exportAsMarkdown()"]
Actions --> |Export JSON| ExportJSON["exportAsJSON()"]
Actions --> |Print| PrintBriefing["printBriefing()"]
```

**Diagram sources**
- [FounderVault.tsx:25-66](file://components/FounderVault.tsx#L25-L66)
- [FounderVault.tsx:68-284](file://components/FounderVault.tsx#L68-L284)
- [useVault.ts:43-230](file://lib/useVault.ts#L43-L230)

**Section sources**
- [FounderVault.tsx:21-23](file://components/FounderVault.tsx#L21-L23)
- [FounderVault.tsx:25-284](file://components/FounderVault.tsx#L25-L284)
- [useVault.ts:43-230](file://lib/useVault.ts#L43-L230)

## Dependency Analysis
Components depend on shared types and utilities:
- `lib/types.ts` defines core data models: `CeoLaunch`, `StartupValuation`, `TacticalPlaybook`, `FounderProfile`, `VaultItem`, and `ExecutiveTickerItem`.
- `lib/format.ts` provides formatting helpers like currency, relative time, and clipboard operations.
- `lib/hooks.ts` provides `useRelativeNow` and `useLockBodyScroll`.
- `lib/useVault.ts` encapsulates vault state, persistence, and export logic.
- `app/globals.css` defines design tokens, animations, and motion preferences.

```mermaid
graph LR
Types["lib/types.ts"] --> Hero["HeroLaunchpad.tsx"]
Types --> Grid["IntelligenceGrid.tsx"]
Types --> Modal["PlaybookModal.tsx"]
Format["lib/format.ts"] --> Hero
Format --> Grid
Format --> Banner["LiveWireBanner.tsx"]
Hooks["lib/hooks.ts"] --> Hero
Hooks --> Grid
Hooks --> Banner
Hooks --> Vault["FounderVault.tsx"]
Hooks --> Modal
VaultHook["lib/useVault.ts"] --> Vault
Styles["app/globals.css"] --> Hero
Styles --> Grid
Styles --> Banner
Styles --> Vault
Styles --> Modal
Styles --> TopBar["ExecutiveTopBar.tsx"]
```

**Diagram sources**
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [HeroLaunchpad.tsx:1-16](file://components/HeroLaunchpad.tsx#L1-L16)
- [IntelligenceGrid.tsx:1-17](file://components/IntelligenceGrid.tsx#L1-L17)
- [LiveWireBanner.tsx:1-5](file://components/LiveWireBanner.tsx#L1-L5)
- [PlaybookModal.tsx:1-17](file://components/PlaybookModal.tsx#L1-L17)
- [FounderVault.tsx:1-19](file://components/FounderVault.tsx#L1-L19)
- [ExecutiveTopBar.tsx:1-8](file://components/ExecutiveTopBar.tsx#L1-L8)
- [globals.css:1-270](file://app/globals.css#L1-L270)

**Section sources**
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [HeroLaunchpad.tsx:1-16](file://components/HeroLaunchpad.tsx#L1-L16)
- [IntelligenceGrid.tsx:1-17](file://components/IntelligenceGrid.tsx#L1-L17)
- [LiveWireBanner.tsx:1-5](file://components/LiveWireBanner.tsx#L1-L5)
- [PlaybookModal.tsx:1-17](file://components/PlaybookModal.tsx#L1-L17)
- [FounderVault.tsx:1-19](file://components/FounderVault.tsx#L1-L19)
- [ExecutiveTopBar.tsx:1-8](file://components/ExecutiveTopBar.tsx#L1-L8)
- [globals.css:1-270](file://app/globals.css#L1-L270)

## Performance Considerations
- Use memoized computations where possible:
  - Palette items and results in `ExecutiveTopBar` are wrapped in `useMemo`.
  - Filtered lists in `IntelligenceGrid` are computed with `useMemo`.
- Avoid unnecessary re-renders:
  - Stable callbacks in the root page (`useCallback`) prevent child re-renders.
  - Local state in components keeps UI updates scoped.
- Animation performance:
  - CSS animations are hardware-accelerated where appropriate.
  - Reduced motion media query disables animations for users who prefer reduced motion.
- Data streaming:
  - SSE connection uses exponential backoff and cleanup on unmount.
  - Malformed messages are ignored to prevent crashes.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:

- Command palette not opening
  - Verify keyboard listeners are attached and `isSearchOpen` toggles correctly.
  - Ensure `⌘K` or `Ctrl+K` is not intercepted elsewhere.

- Live wire banner not auto-dismissing
  - Confirm `latestDrop` prop changes and timer cleanup occurs on unmount or prop change.

- Vault drawer not closing with ESC
  - Ensure ESC listener is attached when drawer is open and removed on close.

- Highlighted card not visible
  - Check that `highlightId` causes filters to reset if necessary and smooth scroll is triggered.

- SSE connection stuck in reconnecting/offline
  - Verify server route `/api/stream/launches` is available and responding.
  - Check browser console for network errors and ensure cleanup prevents memory leaks.

**Section sources**
- [ExecutiveTopBar.tsx:85-98](file://components/ExecutiveTopBar.tsx#L85-L98)
- [LiveWireBanner.tsx:21-25](file://components/LiveWireBanner.tsx#L21-L25)
- [FounderVault.tsx:45-52](file://components/FounderVault.tsx#L45-L52)
- [IntelligenceGrid.tsx:103-118](file://components/IntelligenceGrid.tsx#L103-L118)
- [page.tsx:80-142](file://app/page.tsx#L80-L142)

## Conclusion
TitanPulse’s component library follows a clear separation of concerns:
- Root page owns global state and orchestrates data flow.
- Components are declarative, typed, and accessible.
- Styling and animations are centralized in global CSS with consistent tokens.
- Vault state is encapsulated in a reusable hook with local-first persistence.

Extending or customizing components should follow these patterns:
- Add props for external behavior instead of mutating internal state.
- Use existing hooks for body scroll locking and relative time.
- Leverage shared types for data consistency.
- Maintain accessibility attributes for dialogs, inputs, and live regions.
- Reuse animation classes and design tokens from global styles.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Component Props Summary

- ExecutiveTopBar
  - `launches`, `valuations`, `connectionStatus`, `onSearchSelect`, `onOpenVault`, `vaultCount`

- HeroLaunchpad
  - `featuredLaunch`, `featuredValuation`, `onBookmarkLaunch`, `onBookmarkValuation`, `isLaunchBookmarked`, `isValuationBookmarked`, `onSelectPlaybook`

- IntelligenceGrid
  - `launches`, `valuations`, `onBookmarkLaunch`, `onBookmarkValuation`, `isLaunchBookmarked`, `isValuationBookmarked`, `onInspectPlaybook`, `onInjectSimulatedDrop`, `isSimulating`, `highlightId`

- LiveWireBanner
  - `latestDrop`, `onDismiss`, `onView`

- PlaybookModal
  - `valuation`, `onClose`, `onBookmark`, `isBookmarked`

- FounderVault
  - `vault` (from `useVault`)

**Section sources**
- [ExecutiveTopBar.tsx:20-27](file://components/ExecutiveTopBar.tsx#L20-L27)
- [HeroLaunchpad.tsx:18-36](file://components/HeroLaunchpad.tsx#L18-L36)
- [IntelligenceGrid.tsx:19-30](file://components/IntelligenceGrid.tsx#L19-L30)
- [LiveWireBanner.tsx:7-11](file://components/LiveWireBanner.tsx#L7-L11)
- [PlaybookModal.tsx:19-24](file://components/PlaybookModal.tsx#L19-L24)
- [FounderVault.tsx:21-23](file://components/FounderVault.tsx#L21-L23)

### Usage Examples

- Opening the vault from the header
  - Pass `onOpenVault={() => vault.setIsOpen(true)}` and `vaultCount={vault.itemCount}` to `ExecutiveTopBar`.

- Bookmarking a launch
  - Wrap `vault.toggleBookmark` with toast feedback and pass to `HeroLaunchpad` and `IntelligenceGrid`.

- Viewing a playbook
  - Pass `onInspectPlaybook={(val) => setSelectedPlaybook(val)}` to `IntelligenceGrid` and render `PlaybookModal` with `selectedPlaybook`.

- Handling command palette selection
  - Implement `onSearchSelect` to scroll to hero for launches or set `highlightId` for valuations/playbooks.

**Section sources**
- [page.tsx:319-326](file://app/page.tsx#L319-L326)
- [page.tsx:164-209](file://app/page.tsx#L164-L209)
- [page.tsx:330-361](file://app/page.tsx#L330-L361)
- [page.tsx:149-162](file://app/page.tsx#L149-L162)