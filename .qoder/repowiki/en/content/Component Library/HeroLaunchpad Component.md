# HeroLaunchpad Component

<cite>
**Referenced Files in This Document**
- [HeroLaunchpad.tsx](file://components/HeroLaunchpad.tsx)
- [page.tsx](file://app/page.tsx)
- [types.ts](file://lib/types.ts)
- [format.ts](file://lib/format.ts)
- [hooks.ts](file://lib/hooks.ts)
- [globals.css](file://app/globals.css)
- [README.md](file://README.md)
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
HeroLaunchpad is the featured content display area at the top of the TitanPulse dashboard. It presents a breaking executive launch and an adjacent valuation radar with founder playbook insights using an asymmetric split layout: a large left card for the CEO drop and two stacked right cards for valuation and builder playbook data. The component is a client-side React component that renders rich metadata, interactive bookmarking, share-to-clipboard feedback, relative timestamps, and responsive Tailwind-based layouts.

It does not use Framer Motion directly; instead, it relies on Tailwind CSS utilities and project-level CSS animations for visual effects. Smooth scrolling into the hero section is handled by the parent page when navigating from other parts of the application.

## Project Structure
The HeroLaunchpad component lives under `components/` and is consumed by the main dashboard page. It depends on shared types, formatting helpers, and a relative-time hook.

```mermaid
graph TB
Page["app/page.tsx"] --> Hero["components/HeroLaunchpad.tsx"]
Hero --> Types["lib/types.ts"]
Hero --> Format["lib/format.ts"]
Hero --> Hooks["lib/hooks.ts"]
Page --> Globals["app/globals.css"]
```

**Diagram sources**
- [page.tsx:10-14](file://app/page.tsx#L10-L14)
- [HeroLaunchpad.tsx:3-16](file://components/HeroLaunchpad.tsx#L3-L16)
- [types.ts:1-53](file://lib/types.ts#L1-L53)
- [globals.css:190-237](file://app/globals.css#L190-L237)

**Section sources**
- [HeroLaunchpad.tsx:1-45](file://components/HeroLaunchpad.tsx#L1-L45)
- [page.tsx:303-338](file://app/page.tsx#L303-L338)
- [types.ts:1-53](file://lib/types.ts#L1-L53)

## Core Components
HeroLaunchpad renders three primary areas:
- Left column: Elevated featured dossier card showing the CEO launch headline, breakthrough specification, key specs grid, market shockwave analysis, read time, and source link.
- Right column: Two stacked cards:
  - Live Valuation Radar: startup name, valuation, stage, implied multiple, lead investors, total raised, and cap table comps link.
  - Under-30 Founder Playbook: founder profile, early wedge quote, unit economics, burn rate runway, and growth loop inspection action.

Key behaviors:
- Share to clipboard with temporary success state.
- Bookmark/unbookmark launches and valuations via callbacks.
- Relative timestamp updates through a polling hook.
- Responsive grid layout switching from single-column on small screens to asymmetric split on large screens.

**Section sources**
- [HeroLaunchpad.tsx:47-343](file://components/HeroLaunchpad.tsx#L47-L343)

## Architecture Overview
HeroLaunchpad is a presentational component. Stateful logic (data fetching, vault sync, SSE stream, smooth scroll) lives in the parent page. HeroLaunchpad receives props for data and actions, keeping it focused on rendering and local UI state such as copy feedback.

```mermaid
sequenceDiagram
participant Parent as "Page (app/page.tsx)"
participant Hero as "HeroLaunchpad"
participant Vault as "useVault()"
participant Format as "format.ts"
participant Hooks as "hooks.ts"
Parent->>Hero : Render with featuredLaunch, featuredValuation, callbacks, flags
Hero->>Hooks : useRelativeNow(30000)
Hooks-->>Hero : now timestamp
Hero->>Format : formatRelativeTime(featuredLaunch.published_at, now)
Format-->>Hero : humanized time string
Hero->>Parent : onBookmarkLaunch(launch)
Parent->>Vault : toggleBookmark(...)
Vault-->>Parent : added | removed
Parent-->>Hero : updated bookmark flags
Hero->>Format : copyToClipboard(window.location.href)
Format-->>Hero : boolean result
Hero->>Hero : setCopiedLink(true) then false after timeout
```

**Diagram sources**
- [page.tsx:164-209](file://app/page.tsx#L164-L209)
- [HeroLaunchpad.tsx:37-45](file://components/HeroLaunchpad.tsx#L37-L45)
- [HeroLaunchpad.tsx:105-116](file://components/HeroLaunchpad.tsx#L105-L116)
- [HeroLaunchpad.tsx:218-229](file://components/HeroLaunchpad.tsx#L218-L229)

## Detailed Component Analysis

### Props Interface
HeroLaunchpad accepts the following props:

| Prop | Type | Required | Description |
|---|---|---:|---|
| `featuredLaunch` | `CeoLaunch` | Yes | Featured CEO launch data displayed in the left card. |
| `featuredValuation` | `StartupValuation` | Yes | Featured valuation and founder playbook data displayed in the right cards. |
| `onBookmarkLaunch` | `(launch: CeoLaunch) => void` | Yes | Callback invoked when toggling bookmark for the launch. |
| `onBookmarkValuation` | `(valuation: StartupValuation) => void` | Yes | Callback invoked when toggling bookmark for the valuation/playbook. |
| `isLaunchBookmarked` | `boolean` | Yes | Current bookmarked state for the launch. |
| `isValuationBookmarked` | `boolean` | Yes | Current bookmarked state for the valuation/playbook. |
| `onSelectPlaybook` | `(valuation: StartupValuation) => void` | No | Optional callback to open the playbook modal or deep dive. |

These props allow full control over content display, interaction outcomes, and optional navigation to deeper views.

**Section sources**
- [HeroLaunchpad.tsx:18-36](file://components/HeroLaunchpad.tsx#L18-L36)
- [types.ts:6-53](file://lib/types.ts#L6-L53)

### Layout and Responsive Behavior
- Asymmetric split grid:
  - Mobile: single column.
  - Desktop (`lg:`): 7/12 width for the launch card and 5/12 for the stacked valuation and playbook cards.
- Cards use elevated surfaces with subtle borders, hover states, and internal spacing tuned for dense information density.
- Metric grids adapt from two columns to four columns based on screen size.

```mermaid
flowchart TD
Start(["Render HeroLaunchpad"]) --> CheckScreen["Check viewport width"]
CheckScreen --> Small["Small screens<br/>Single column layout"]
CheckScreen --> Large["Large screens<br/>Asymmetric 7/12 + 5/12 split"]
Small --> LeftCard["Left: Launch Dossier Card"]
Large --> LeftCard
Large --> RightCards["Right: Valuation Radar + Playbook"]
LeftCard --> Metrics["Specs Grid: 2-col -> 4-col"]
RightCards --> Valuation["Valuation Radar Card"]
RightCards --> Playbook["Founder Playbook Card"]
```

**Diagram sources**
- [HeroLaunchpad.tsx:64-67](file://components/HeroLaunchpad.tsx#L64-L67)
- [HeroLaunchpad.tsx:154-168](file://components/HeroLaunchpad.tsx#L154-L168)

**Section sources**
- [HeroLaunchpad.tsx:64-67](file://components/HeroLaunchpad.tsx#L64-L67)
- [HeroLaunchpad.tsx:154-168](file://components/HeroLaunchpad.tsx#L154-L168)

### Interactive Elements and Visual Effects
- Share button: copies current URL to clipboard and shows a transient check icon.
- Bookmark buttons: toggle state via parent-managed callbacks; visual state reflects whether items are saved.
- Source dispatch link: opens external source in a new tab with security attributes.
- Relative time label: updates periodically via a polling hook.
- Ambient glow and gradient rims: decorative background elements using absolute positioning and opacity.

No Framer Motion is used in this component. Animations and transitions rely on Tailwind classes and global CSS keyframes defined elsewhere in the project.

**Section sources**
- [HeroLaunchpad.tsx:37-45](file://components/HeroLaunchpad.tsx#L37-L45)
- [HeroLaunchpad.tsx:96-117](file://components/HeroLaunchpad.tsx#L96-L117)
- [HeroLaunchpad.tsx:191-199](file://components/HeroLaunchpad.tsx#L191-L199)
- [HeroLaunchpad.tsx:67-70](file://components/HeroLaunchpad.tsx#L67-L70)
- [globals.css:190-237](file://app/globals.css#L190-L237)

### Smooth Scrolling Integration
Smooth scrolling into the hero section is implemented in the parent page. When users navigate from search results or banners, the page scrolls to the element with id `hero`.

```mermaid
sequenceDiagram
participant User as "User"
participant Page as "Page (app/page.tsx)"
participant Hero as "HeroLaunchpad"
User->>Page : Trigger search/select or banner view
Page->>Page : scrollToHero()
Page->>Page : document.getElementById('hero').scrollIntoView({ behavior : 'smooth' })
Note over Page,Hero : Hero section becomes visible with smooth scroll
```

**Diagram sources**
- [page.tsx:144-147](file://app/page.tsx#L144-L147)
- [HeroLaunchpad.tsx:48](file://components/HeroLaunchpad.tsx#L48)

**Section sources**
- [page.tsx:144-147](file://app/page.tsx#L144-L147)
- [HeroLaunchpad.tsx:48](file://components/HeroLaunchpad.tsx#L48)

### Data Models and Content Types
HeroLaunchpad consumes two core data models:

- `CeoLaunch`: Represents a breaking executive launch with fields like executive name, company, headline, breakthrough summary, key specs, market impact, source URL, timestamps, and optional verified source/read time.
- `StartupValuation`: Represents valuation data including startup name, sector, region, city hub, stage, valuation, amount raised, implied multiple, lead investors, founder profile, optional tactical playbook, and update timestamp.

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
+string avatar_url?
+string verified_source?
+number read_time_seconds?
}
class KeySpec {
+string label
+string value
}
class StartupValuation {
+string id
+string startup_name
+string sector
+string region
+string city_hub?
+string stage
+number valuation_usd
+number amount_raised_usd
+string implied_multiple?
+string[] lead_investors
+FounderProfile founder_profile
+TacticalPlaybook tactical_playbook?
+string updated_at
}
class FounderProfile {
+string founder_name
+string age_bracket
+string background
+string alma_mater?
+string prior_role?
}
class TacticalPlaybook {
+string early_wedge
+string[] tech_stack
+string burn_rate_runway
+string unit_economics
+string growth_loop
}
CeoLaunch --> KeySpec : "has many"
StartupValuation --> FounderProfile : "has one"
StartupValuation --> TacticalPlaybook : "optional"
```

**Diagram sources**
- [types.ts:1-53](file://lib/types.ts#L1-L53)

**Section sources**
- [types.ts:1-53](file://lib/types.ts#L1-L53)

### Customization Examples

- Customize hero section layout:
  - Adjust the asymmetric split by changing the grid column spans (e.g., `lg:col-span-7` and `lg:col-span-5`) to balance space differently.
  - Modify padding, border colors, and background gradients to match brand guidelines.
  - Swap metric grid breakpoints to change how many columns appear at different widths.

- Integrate different content types:
  - Replace `featuredLaunch` with any object conforming to `CeoLaunch`, including custom `key_specs` labels/values.
  - Extend `StartupValuation` with additional metadata and render them in the right-side cards.
  - Use `onSelectPlaybook` to integrate with modals, side drawers, or routing to detailed pages.

- Adapt to various screen sizes:
  - Use Tailwind’s responsive prefixes (`sm:`, `md:`, `lg:`) to adjust typography, spacing, and grid layouts.
  - Ensure interactive elements remain accessible and tappable on touch devices by increasing hit areas and contrast.

[No sources needed since this section provides general guidance]

### Accessibility Compliance
- Semantic structure:
  - Section uses `<section>` with an `id="hero"` anchor for navigation.
  - Headings (`h1`, `h3`, `h4`) provide clear hierarchy for assistive technologies.
- ARIA attributes:
  - Buttons include descriptive `aria-label` values for share and bookmark actions.
  - Decorative icons use `aria-hidden="true"` where appropriate.
- Keyboard navigation:
  - All interactive controls are native buttons and links, ensuring focusability and keyboard operability.
- Screen reader support:
  - Relative time labels and status indicators are text-based and readable.
  - External links include `target="_blank"` and `rel="noopener noreferrer"` for security and clarity.

**Section sources**
- [HeroLaunchpad.tsx:48](file://components/HeroLaunchpad.tsx#L48)
- [HeroLaunchpad.tsx:97-116](file://components/HeroLaunchpad.tsx#L97-L116)
- [HeroLaunchpad.tsx:191-199](file://components/HeroLaunchpad.tsx#L191-L199)

## Dependency Analysis
HeroLaunchpad has minimal direct dependencies:
- Shared types define strict contracts for launch and valuation data.
- Formatting utilities handle currency, relative time, and clipboard operations.
- A relative-time hook drives periodic updates for live wire timestamps.
- The parent page manages data flow, vault integration, and smooth scrolling.

```mermaid
graph LR
Hero["HeroLaunchpad.tsx"] --> Types["types.ts"]
Hero --> Format["format.ts"]
Hero --> Hooks["hooks.ts"]
Page["page.tsx"] --> Hero
Page --> Globals["globals.css"]
```

**Diagram sources**
- [HeroLaunchpad.tsx:3-16](file://components/HeroLaunchpad.tsx#L3-L16)
- [page.tsx:10-14](file://app/page.tsx#L10-L14)
- [globals.css:190-237](file://app/globals.css#L190-L237)

**Section sources**
- [HeroLaunchpad.tsx:3-16](file://components/HeroLaunchpad.tsx#L3-L16)
- [page.tsx:303-338](file://app/page.tsx#L303-L338)

## Performance Considerations
- Animation performance:
  - Avoid heavy per-frame animations inside the hero section. Prefer CSS transitions and transforms for smoothness.
  - Limit blur and large gradient overlays; keep ambient glows subtle to reduce repaint cost.
- Image optimization:
  - If adding images (e.g., executive avatars), use Next.js image optimization to serve appropriately sized formats and lazy-load offscreen assets.
- Re-render control:
  - Memoize expensive computations outside HeroLaunchpad if derived from frequently updating data.
  - Keep local state minimal; prefer prop-driven UI where possible.
- Clipboard operations:
  - Debounce or guard repeated clipboard calls to avoid unnecessary work.
- Relative time updates:
  - Polling interval should be balanced between freshness and CPU usage; 30 seconds is reasonable for most dashboards.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Bookmark state not updating:
  - Verify that `isLaunchBookmarked` and `isValuationBookmarked` reflect the current vault state.
  - Ensure `onBookmarkLaunch` and `onBookmarkValuation` are stable callbacks and correctly call the vault toggle function.
- Share button not copying:
  - Confirm clipboard permissions and browser support.
  - Check that `copyToClipboard` returns true only on successful copy.
- Relative time not updating:
  - Validate that the relative-time hook is active and the interval is configured.
  - Ensure the component remains mounted during polling.
- Smooth scroll not working:
  - Confirm the hero section has `id="hero"`.
  - Verify the parent page’s `scrollToHero` function is called and the DOM element exists before scrolling.

**Section sources**
- [HeroLaunchpad.tsx:37-45](file://components/HeroLaunchpad.tsx#L37-L45)
- [HeroLaunchpad.tsx:105-116](file://components/HeroLaunchpad.tsx#L105-L116)
- [HeroLaunchpad.tsx:218-229](file://components/HeroLaunchpad.tsx#L218-L229)
- [page.tsx:144-147](file://app/page.tsx#L144-L147)

## Conclusion
HeroLaunchpad delivers a high-density, responsive featured content area tailored for executive intelligence. It cleanly separates presentation from state management, relying on the parent page for data orchestration and smooth scrolling. Its props interface enables flexible customization of content, interactions, and navigation. While it does not use Framer Motion, it integrates well with the project’s Tailwind-based motion system and accessibility practices.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### API Surface Summary
- Component: `HeroLaunchpad`
- Props:
  - `featuredLaunch: CeoLaunch`
  - `featuredValuation: StartupValuation`
  - `onBookmarkLaunch(launch)`
  - `onBookmarkValuation(valuation)`
  - `isLaunchBookmarked: boolean`
  - `isValuationBookmarked: boolean`
  - `onSelectPlaybook?(valuation)`

**Section sources**
- [HeroLaunchpad.tsx:18-36](file://components/HeroLaunchpad.tsx#L18-L36)