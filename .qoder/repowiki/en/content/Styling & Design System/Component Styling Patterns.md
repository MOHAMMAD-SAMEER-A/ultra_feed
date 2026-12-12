# Component Styling Patterns

<cite>
**Referenced Files in This Document**
- [globals.css](file://app/globals.css)
- [layout.tsx](file://app/layout.tsx)
- [README.md](file://README.md)
- [IntelligenceGrid.tsx](file://components/IntelligenceGrid.tsx)
- [HeroLaunchpad.tsx](file://components/HeroLaunchpad.tsx)
- [LiveWireBanner.tsx](file://components/LiveWireBanner.tsx)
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
This document explains TitanPulse’s component styling patterns and reusable CSS classes with a focus on the institutional dark terminal aesthetic. It covers:
- Terminal-inspired card surfaces: `.card-terminal` and `.card-terminal-glow`
- Live status indicators: `.beacon-emerald`
- Utility classes: `.tabular-nums`, `.no-scrollbar`
- Interactive states, hover behavior, focus management, and responsive layout
- Accessibility patterns including keyboard navigation, screen reader support, and motion preferences
- Guidelines for creating new styled components while maintaining consistency

The design system is built around a deep canvas background, elevated graphite panels, hairline borders, subtle depth shadows, cyan/emerald accents, and monospaced telemetry typography.

**Section sources**
- [README.md:39-44](file://README.md#L39-L44)
- [layout.tsx:1-15](file://app/layout.tsx#L1-L15)
- [layout.tsx:59-77](file://app/layout.tsx#L59-L77)

## Project Structure
TitanPulse uses a Next.js App Router structure with global styles centralized in `app/globals.css`. The terminal visual language is applied across shared components such as the Hero Launchpad, Intelligence Grid, and Live Wire Banner.

```mermaid
graph TB
A["Root Layout<br/>app/layout.tsx"] --> B["Global Styles<br/>app/globals.css"]
B --> C["Terminal Cards<br/>.card-terminal / .card-terminal-glow"]
B --> D["Status Beacon<br/>.beacon-emerald"]
B --> E["Utilities<br/>.tabular-nums / .no-scrollbar"]
F["HeroLaunchpad.tsx"] --> C
G["IntelligenceGrid.tsx"] --> C
H["LiveWireBanner.tsx"] --> D
```

**Diagram sources**
- [layout.tsx:1-15](file://app/layout.tsx#L1-L15)
- [globals.css:109-188](file://app/globals.css#L109-L188)
- [HeroLaunchpad.tsx:207-275](file://components/HeroLaunchpad.tsx#L207-L275)
- [IntelligenceGrid.tsx:287-430](file://components/IntelligenceGrid.tsx#L287-L430)
- [LiveWireBanner.tsx:29-41](file://components/LiveWireBanner.tsx#L29-L41)

**Section sources**
- [README.md:79-113](file://README.md#L79-L113)
- [layout.tsx:1-15](file://app/layout.tsx#L1-L15)
- [globals.css:1-7](file://app/globals.css#L1-L7)

## Core Components
This section documents the core styling primitives that power TitanPulse’s terminal UI.

### Terminal Card Surfaces
- `.card-terminal`: Elevated panel with dark surface, hairline border, soft shadow, and smooth hover lift.
- `.card-terminal:hover`: Increases border brightness, shifts background to a lighter graphite tone, deepens shadow, and lifts the card slightly.
- `.card-terminal-glow`: Adds a subtle top-to-bottom gradient overlay and stronger glow-like shadow for emphasis.

These classes are used throughout cards in the Hero Launchpad and Intelligence Grid to maintain consistent elevation and interaction feedback.

**Section sources**
- [globals.css:152-175](file://app/globals.css#L152-L175)
- [HeroLaunchpad.tsx:207-275](file://components/HeroLaunchpad.tsx#L207-L275)
- [HeroLaunchpad.tsx:278-340](file://components/HeroLaunchpad.tsx#L278-L340)
- [IntelligenceGrid.tsx:304-305](file://components/IntelligenceGrid.tsx#L304-L305)
- [IntelligenceGrid.tsx:430-431](file://components/IntelligenceGrid.tsx#L430-L431)

### Live Status Beacon
- `.beacon-emerald`: Applies an infinite pulsing animation using emerald tones to indicate live or active telemetry.
- Used alongside small circular dots to signal “live wire” status in the Hero Launchpad.

**Section sources**
- [globals.css:119-135](file://app/globals.css#L119-L135)
- [HeroLaunchpad.tsx:74-81](file://components/HeroLaunchpad.tsx#L74-L81)

### Utility Classes
- `.tabular-nums`: Enables tabular numerals for aligned numeric columns (valuations, timestamps, metrics).
- `.no-scrollbar`: Hides scrollbars on horizontal filter rails while preserving scrolling behavior.

**Section sources**
- [globals.css:70-88](file://app/globals.css#L70-L88)
- [IntelligenceGrid.tsx:163-163](file://components/IntelligenceGrid.tsx#L163-L163)
- [HeroLaunchpad.tsx:154-167](file://components/HeroLaunchpad.tsx#L154-L167)

### Motion System and Reduced Motion
- Custom keyframes provide fade-in, zoom-in, slide-in, card entrance, highlight pulse, toast entrance, and countdown animations.
- A reduced-motion media query collapses all animations and transitions for users who prefer reduced motion.

**Section sources**
- [globals.css:190-269](file://app/globals.css#L190-L269)

## Architecture Overview
The styling architecture layers Tailwind utilities over a curated set of global CSS classes. Global variables define the color palette, typography tokens, and focus ring colors. Components compose these primitives to create consistent cards, badges, gauges, and status indicators.

```mermaid
graph TB
subgraph "Design Tokens"
Vars["CSS Variables<br/>canvas, surfaces, borders, accents, text"]
Fonts["Fonts via next/font<br/>Inter + JetBrains Mono"]
end
subgraph "Global Primitives"
Cards[".card-terminal<br/>.card-terminal-glow"]
Beacon[".beacon-emerald"]
Utilities[".tabular-nums<br/>.no-scrollbar"]
Motion["Animations & Reduced Motion"]
end
subgraph "Components"
Hero["HeroLaunchpad.tsx"]
Grid["IntelligenceGrid.tsx"]
Banner["LiveWireBanner.tsx"]
end
Vars --> Cards
Vars --> Beacon
Vars --> Utilities
Fonts --> Hero
Fonts --> Grid
Fonts --> Banner
Cards --> Hero
Cards --> Grid
Beacon --> Hero
Utilities --> Grid
Motion --> Hero
Motion --> Grid
Motion --> Banner
```

**Diagram sources**
- [globals.css:10-27](file://app/globals.css#L10-L27)
- [globals.css:152-188](file://app/globals.css#L152-L188)
- [globals.css:119-135](file://app/globals.css#L119-L135)
- [globals.css:70-88](file://app/globals.css#L70-L88)
- [globals.css:190-269](file://app/globals.css#L190-L269)
- [layout.tsx:1-15](file://app/layout.tsx#L1-L15)
- [HeroLaunchpad.tsx:207-275](file://components/HeroLaunchpad.tsx#L207-L275)
- [IntelligenceGrid.tsx:287-430](file://components/IntelligenceGrid.tsx#L287-L430)
- [LiveWireBanner.tsx:29-41](file://components/LiveWireBanner.tsx#L29-L41)

## Detailed Component Analysis

### Terminal Card Pattern (.card-terminal, .card-terminal-glow)
- Purpose: Provide a consistent, elevated surface for data-rich cards across the dashboard.
- Visuals: Dark graphite background, hairline white borders, rounded corners, layered shadows.
- Interaction: Hover increases border opacity, shifts background tone, deepens shadow, and applies a slight upward transform.
- Glow variant: Adds a subtle gradient overlay and enhanced shadow for featured or highlighted cards.

```mermaid
flowchart TD
Start(["Card Rendered"]) --> Base["Apply .card-terminal base styles"]
Base --> Variant{"Glow variant?"}
Variant --> |Yes| Glow["Apply .card-terminal-glow overlay"]
Variant --> |No| Idle["Remain at base state"]
Idle --> Hover{"User hovers?"}
Glow --> Hover
Hover --> |Yes| HoverState["Brighter border, darker surface, deeper shadow, lift"]
Hover --> |No| End(["Idle"])
HoverState --> End
```

**Diagram sources**
- [globals.css:152-175](file://app/globals.css#L152-L175)

**Section sources**
- [globals.css:152-175](file://app/globals.css#L152-L175)
- [HeroLaunchpad.tsx:207-275](file://components/HeroLaunchpad.tsx#L207-L275)
- [HeroLaunchpad.tsx:278-340](file://components/HeroLaunchpad.tsx#L278-L340)
- [IntelligenceGrid.tsx:304-305](file://components/IntelligenceGrid.tsx#L304-L305)
- [IntelligenceGrid.tsx:430-431](file://components/IntelligenceGrid.tsx#L430-L431)

### Live Status Indicator (.beacon-emerald)
- Purpose: Communicate live telemetry and breaking updates.
- Behavior: Infinite pulse animation with emerald glow; scales and fades subtly to draw attention without overwhelming.
- Usage: Small dot inside a badge to indicate “LIVE WIRE”.

```mermaid
sequenceDiagram
participant UI as "HeroBadge"
participant CSS as ".beacon-emerald"
participant User as "User"
UI->>CSS : Apply pulsing class
CSS-->>UI : Pulse animation loop
User->>UI : Observe indicator
Note over UI,CSS : Animation respects prefers-reduced-motion
```

**Diagram sources**
- [globals.css:119-135](file://app/globals.css#L119-L135)
- [HeroLaunchpad.tsx:74-81](file://components/HeroLaunchpad.tsx#L74-L81)

**Section sources**
- [globals.css:119-135](file://app/globals.css#L119-L135)
- [HeroLaunchpad.tsx:74-81](file://components/HeroLaunchpad.tsx#L74-L81)

### Utility Classes (.tabular-nums, .no-scrollbar)
- `.tabular-nums`: Ensures numbers align vertically in tables, spec sheets, and metric grids.
- `.no-scrollbar`: Hides native scrollbars on horizontally scrollable controls like filter rails.

```mermaid
flowchart TD
A["Horizontal Filter Rail"] --> B["Apply .no-scrollbar"]
B --> C["Scroll remains functional"]
D["Numeric Metrics"] --> E["Apply .tabular-nums"]
E --> F["Aligned columns"]
```

**Diagram sources**
- [globals.css:70-88](file://app/globals.css#L70-L88)
- [IntelligenceGrid.tsx:163-163](file://components/IntelligenceGrid.tsx#L163-L163)
- [HeroLaunchpad.tsx:154-167](file://components/HeroLaunchpad.tsx#L154-L167)

**Section sources**
- [globals.css:70-88](file://app/globals.css#L70-L88)
- [IntelligenceGrid.tsx:163-163](file://components/IntelligenceGrid.tsx#L163-L163)
- [HeroLaunchpad.tsx:154-167](file://components/HeroLaunchpad.tsx#L154-L167)

### Interactive Elements, Hover States, and Focus Management
- Focus visibility: A global `:focus-visible` rule provides a visible cyan outline with offset and rounded corners for keyboard navigation.
- Hover states: Cards and buttons transition border colors, backgrounds, and shadows; links shift accent colors.
- Keyboard activation: Cards with actionable roles implement Enter/Space handlers to trigger actions.
- Screen reader support: Buttons include descriptive `aria-label` attributes; status banners use `role="status"` and `aria-live="polite"`.

```mermaid
sequenceDiagram
participant User as "Keyboard User"
participant Card as "Interactive Card"
participant Handler as "Activation Handler"
User->>Card : Tab to card
Card-->>User : : focus-visible ring
User->>Card : Press Enter/Space
Card->>Handler : Trigger action
Handler-->>Card : Update state / navigate
```

**Diagram sources**
- [globals.css:62-67](file://app/globals.css#L62-L67)
- [IntelligenceGrid.tsx:136-141](file://components/IntelligenceGrid.tsx#L136-L141)
- [IntelligenceGrid.tsx:294-305](file://components/IntelligenceGrid.tsx#L294-L305)
- [IntelligenceGrid.tsx:416-431](file://components/IntelligenceGrid.tsx#L416-L431)

**Section sources**
- [globals.css:62-67](file://app/globals.css#L62-L67)
- [IntelligenceGrid.tsx:136-141](file://components/IntelligenceGrid.tsx#L136-L141)
- [IntelligenceGrid.tsx:294-305](file://components/IntelligenceGrid.tsx#L294-L305)
- [IntelligenceGrid.tsx:416-431](file://components/IntelligenceGrid.tsx#L416-L431)
- [LiveWireBanner.tsx:29-41](file://components/LiveWireBanner.tsx#L29-L41)

### Responsive Behavior
- Grid layouts adapt from single-column on mobile to multi-column on larger screens.
- Typography and spacing scale using Tailwind utilities.
- Horizontal filters hide scrollbars but remain fully usable on narrow viewports.

```mermaid
flowchart TD
Mobile["Mobile Viewport"] --> SingleCol["Single Column Cards"]
Tablet["Tablet Viewport"] --> TwoCol["Two Column Cards"]
Desktop["Desktop Viewport"] --> ThreeCol["Three Column Cards"]
Filters["Filter Rails"] --> HideScrollbar["Hide Scrollbar<br/>.no-scrollbar"]
```

**Diagram sources**
- [IntelligenceGrid.tsx:287-287](file://components/IntelligenceGrid.tsx#L287-L287)
- [globals.css:82-88](file://app/globals.css#L82-L88)

**Section sources**
- [IntelligenceGrid.tsx:287-287](file://components/IntelligenceGrid.tsx#L287-L287)
- [globals.css:82-88](file://app/globals.css#L82-L88)

## Dependency Analysis
Styling dependencies flow from global tokens to component usage:
- Global variables define canvas, surfaces, borders, accents, and text colors.
- Global classes define reusable UI primitives (cards, beacons, utilities).
- Components import and compose these primitives through Tailwind utility classes and custom class names.

```mermaid
graph LR
Vars["CSS Variables<br/>globals.css"] --> Cards[".card-terminal<br/>.card-terminal-glow"]
Vars --> Beacon[".beacon-emerald"]
Vars --> Utilities[".tabular-nums<br/>.no-scrollbar"]
Cards --> Hero["HeroLaunchpad.tsx"]
Cards --> Grid["IntelligenceGrid.tsx"]
Beacon --> Hero
Utilities --> Grid
```

**Diagram sources**
- [globals.css:10-27](file://app/globals.css#L10-L27)
- [globals.css:152-188](file://app/globals.css#L152-L188)
- [globals.css:119-135](file://app/globals.css#L119-L135)
- [globals.css:70-88](file://app/globals.css#L70-L88)
- [HeroLaunchpad.tsx:207-275](file://components/HeroLaunchpad.tsx#L207-L275)
- [IntelligenceGrid.tsx:287-430](file://components/IntelligenceGrid.tsx#L287-L430)

**Section sources**
- [globals.css:10-27](file://app/globals.css#L10-L27)
- [globals.css:152-188](file://app/globals.css#L152-L188)
- [globals.css:119-135](file://app/globals.css#L119-L135)
- [globals.css:70-88](file://app/globals.css#L70-L88)
- [HeroLaunchpad.tsx:207-275](file://components/HeroLaunchpad.tsx#L207-L275)
- [IntelligenceGrid.tsx:287-430](file://components/IntelligenceGrid.tsx#L287-L430)

## Performance Considerations
- Animations: Prefer lightweight transforms and opacity changes; avoid expensive layout thrashing.
- Reduced motion: Respect `prefers-reduced-motion` to minimize jank and cognitive load.
- Scroll performance: Use stable scrollbar gutters and avoid forced reflows when opening dialogs.
- Font loading: Use `display: swap` for Inter and JetBrains Mono to prevent FOIT and improve perceived performance.

**Section sources**
- [globals.css:259-269](file://app/globals.css#L259-L269)
- [globals.css:34-45](file://app/globals.css#L34-L45)
- [layout.tsx:5-15](file://app/layout.tsx#L5-L15)

## Troubleshooting Guide
- Missing focus rings: Ensure elements are focusable (`tabIndex`) and rely on the global `:focus-visible` rule.
- Inconsistent card hover: Verify that hover rules are not overridden by more specific selectors; check for conflicting Tailwind classes.
- Beacon not pulsing: Confirm the element has the `.beacon-emerald` class and that animations are not blocked by reduced motion settings.
- Numbers misaligned: Add `.tabular-nums` to numeric containers.
- Hidden scrollbars still blocking content: Ensure `.no-scrollbar` is applied only to containers where hiding scrollbars is intentional.

**Section sources**
- [globals.css:62-67](file://app/globals.css#L62-L67)
- [globals.css:119-135](file://app/globals.css#L119-L135)
- [globals.css:70-88](file://app/globals.css#L70-L88)

## Conclusion
TitanPulse’s styling system centers on a cohesive terminal aesthetic: dark canvases, elevated graphite surfaces, hairline borders, subtle glows, and precise motion. By composing `.card-terminal`, `.card-terminal-glow`, `.beacon-emerald`, `.tabular-nums`, and `.no-scrollbar` within a disciplined accessibility and motion framework, the platform delivers a consistent, performant, and inclusive user experience.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Accessibility Checklist
- Keyboard navigation: All interactive cards and buttons respond to Enter/Space.
- Screen reader support: Descriptive `aria-label` attributes on actionable elements; status regions use `role="status"` and `aria-live="polite"`.
- Focus management: Global `:focus-visible` ensures visible focus outlines.
- Motion preferences: Reduced motion media query disables animations and transitions.

**Section sources**
- [IntelligenceGrid.tsx:136-141](file://components/IntelligenceGrid.tsx#L136-L141)
- [IntelligenceGrid.tsx:294-305](file://components/IntelligenceGrid.tsx#L294-L305)
- [IntelligenceGrid.tsx:416-431](file://components/IntelligenceGrid.tsx#L416-L431)
- [LiveWireBanner.tsx:29-41](file://components/LiveWireBanner.tsx#L29-L41)
- [globals.css:62-67](file://app/globals.css#L62-L67)
- [globals.css:259-269](file://app/globals.css#L259-L269)

### Creating New Styled Components
Follow these guidelines to maintain consistency:
- Use existing tokens: Canvas, surface, border, accent, and text variables from global CSS.
- Compose cards: Apply `.card-terminal` or `.card-terminal-glow` for consistent elevation and hover behavior.
- Indicate live state: Use `.beacon-emerald` for active telemetry indicators.
- Align numbers: Apply `.tabular-nums` to numeric displays.
- Control scrollbars: Use `.no-scrollbar` for horizontal rails where scrollbars should be hidden.
- Respect motion: Avoid adding new animations unless necessary; if added, ensure they respect `prefers-reduced-motion`.
- Maintain accessibility: Provide `aria-label` for icons and actions; ensure keyboard operability and visible focus states.

**Section sources**
- [globals.css:10-27](file://app/globals.css#L10-L27)
- [globals.css:152-188](file://app/globals.css#L152-L188)
- [globals.css:119-135](file://app/globals.css#L119-L135)
- [globals.css:70-88](file://app/globals.css#L70-L88)
- [globals.css:259-269](file://app/globals.css#L259-L269)