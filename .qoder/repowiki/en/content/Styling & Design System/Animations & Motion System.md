# Animations & Motion System

<cite>
**Referenced Files in This Document**
- [globals.css](file://app/globals.css)
- [HeroLaunchpad.tsx](file://components/HeroLaunchpad.tsx)
- [IntelligenceGrid.tsx](file://components/IntelligenceGrid.tsx)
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
8. [Accessibility Guidelines](#accessibility-guidelines)
9. [Framer Motion Integration Notes](#framer-motion-integration-notes)
10. [Guidelines for Creating New Animations](#guidelines-for-creating-new-animations)
11. [Troubleshooting Guide](#troubleshooting-guide)
12. [Conclusion](#conclusion)

## Introduction
This document explains TitanPulse’s custom animation system and motion design principles. It covers the keyframe animations used across the application, including:
- `emerald-pulse` for live status indicators
- `marquee-scroll` for ticker elements
- `card-enter` for staggered grid item entrances
- Motion utilities such as `fade-in`, `zoom-in`, `slide-in-from-top`, and highlight effects

It also documents accessibility considerations with `prefers-reduced-motion`, performance optimization techniques, how animations integrate with React components, and guidelines for maintaining consistent motion patterns.

## Project Structure
The animation system is primarily defined in the global stylesheet and applied through utility classes on React components. The main files involved are:
- Global styles and keyframes: `app/globals.css`
- Live indicator usage: `components/HeroLaunchpad.tsx`
- Staggered card entrance and deep-link highlighting: `components/IntelligenceGrid.tsx`
- Slide-in banner and countdown rail: `components/LiveWireBanner.tsx`

```mermaid
graph TB
CSS["Global Styles<br/>app/globals.css"] --> Hero["Hero Launchpad<br/>components/HeroLaunchpad.tsx"]
CSS --> Grid["Intelligence Grid<br/>components/IntelligenceGrid.tsx"]
CSS --> Banner["Live Wire Banner<br/>components/LiveWireBanner.tsx"]
Hero --> Beacon["beacon-emerald<br/>emerald-pulse"]
Grid --> CardEnter["card-enter<br/>staggered --enter-delay"]
Grid --> Highlight["card-highlight<br/>deep-link pulse"]
Banner --> SlideIn["animate-in slide-in-from-top-4"]
Banner --> Countdown["countdown-bar<br/>kf-countdown"]
```

**Diagram sources**
- [globals.css:119-150](file://app/globals.css#L119-L150)
- [globals.css:194-257](file://app/globals.css#L194-L257)
- [HeroLaunchpad.tsx:76-81](file://components/HeroLaunchpad.tsx#L76-L81)
- [IntelligenceGrid.tsx:303-304](file://components/IntelligenceGrid.tsx#L303-L304)
- [IntelligenceGrid.tsx:429-430](file://components/IntelligenceGrid.tsx#L429-L430)
- [LiveWireBanner.tsx:33-40](file://components/LiveWireBanner.tsx#L33-L40)

**Section sources**
- [globals.css:1-270](file://app/globals.css#L1-L270)
- [HeroLaunchpad.tsx:1-346](file://components/HeroLaunchpad.tsx#L1-L346)
- [IntelligenceGrid.tsx:1-651](file://components/IntelligenceGrid.tsx#L1-L651)
- [LiveWireBanner.tsx:1-83](file://components/LiveWireBanner.tsx#L1-L83)

## Core Components
TitanPulse’s motion system is built around reusable CSS keyframes and utility classes. The core building blocks include:

- **Keyframes**
  - `emerald-pulse`: A pulsing beacon effect for live indicators.
  - `marquee-scroll`: Continuous horizontal scrolling for ticker content.
  - `kf-fade-in`, `kf-zoom-in`, `kf-slide-top`, `kf-card-enter`, `kf-highlight`, `kf-toast-in`, `kf-countdown`: Motion primitives used by component-level utilities.

- **Utility Classes**
  - `.beacon-emerald`: Applies `emerald-pulse` to a small dot or badge.
  - `.animate-ticker`: Applies marquee behavior to a flex container; pauses on hover.
  - `.animate-in.fade-in`, `.animate-in.zoom-in-95`, `.animate-in.slide-in-from-top-4`: First-party replacements for common Tailwind animate utilities.
  - `.card-enter`: Staggered entrance for grid cards using a CSS variable `--enter-delay`.
  - `.card-highlight`: Deep-link highlight pulse for focused items.
  - `.toast-enter`: Toast entry animation.
  - `.countdown-bar`: Auto-dismiss countdown rail for notifications.

These utilities are consumed by UI components to provide consistent motion without JavaScript animation libraries.

**Section sources**
- [globals.css:119-150](file://app/globals.css#L119-L150)
- [globals.css:194-257](file://app/globals.css#L194-L257)

## Architecture Overview
The animation architecture separates concerns between:
- **CSS layer**: Defines keyframes and utility classes in `app/globals.css`.
- **Component layer**: Applies utility classes and inline style variables (e.g., `--enter-delay`) to trigger animations.
- **Data-driven timing**: Uses index-based calculations to compute stagger delays for lists.

```mermaid
sequenceDiagram
participant User as "User"
participant Grid as "IntelligenceGrid"
participant CSS as "globals.css"
participant DOM as "DOM Elements"
User->>Grid : Render list of launches/valuations/playbooks
Grid->>Grid : Compute per-item "--enter-delay" from index
Grid->>DOM : Apply "card-enter" class + inline delay
DOM->>CSS : Resolve ".card-enter" animation
CSS-->>DOM : Play kf-card-enter with computed delay
User->>Grid : Trigger deep-link highlightId
Grid->>DOM : Add "card-highlight" class to target
DOM->>CSS : Play kf-highlight twice
```

**Diagram sources**
- [IntelligenceGrid.tsx:303-304](file://components/IntelligenceGrid.tsx#L303-L304)
- [IntelligenceGrid.tsx:429-430](file://components/IntelligenceGrid.tsx#L429-L430)
- [IntelligenceGrid.tsx:133-134](file://components/IntelligenceGrid.tsx#L133-L134)
- [globals.css:239-248](file://app/globals.css#L239-L248)

## Detailed Component Analysis

### Emerald-Pulse Live Status Indicator
The live status indicator uses a pulsing emerald beacon to signal real-time activity.

- Keyframe: `emerald-pulse`
- Utility: `.beacon-emerald`
- Usage: Applied to a small dot inside a “LIVE WIRE” badge in the hero section.

Behavior:
- Cycles opacity and scale while emitting a soft shadow ring.
- Infinite loop with a smooth cubic-bezier easing.

```mermaid
flowchart TD
Start(["Badge renders"]) --> ApplyClass["Apply 'beacon-emerald' class"]
ApplyClass --> Keyframe["Play 'emerald-pulse' keyframes"]
Keyframe --> Cycle["Repeat indefinitely"]
Cycle --> End(["Live indicator visible"])
```

**Diagram sources**
- [globals.css:119-135](file://app/globals.css#L119-L135)
- [HeroLaunchpad.tsx:76-81](file://components/HeroLaunchpad.tsx#L76-L81)

**Section sources**
- [globals.css:119-135](file://app/globals.css#L119-L135)
- [HeroLaunchpad.tsx:76-81](file://components/HeroLaunchpad.tsx#L76-L81)

### Marquee-Scroll Ticker
The marquee provides continuous horizontal scrolling for ticker content.

- Keyframe: `marquee-scroll`
- Utility: `.animate-ticker`
- Behavior:
  - Translates horizontally from 0% to -50%, creating an infinite scroll illusion when content is duplicated.
  - Pauses on hover via `animation-play-state: paused`.

Usage pattern:
- Wrap ticker items in a container with `.animate-ticker`.
- Ensure content width is sufficient for seamless looping.

```mermaid
flowchart TD
Start(["Ticker container renders"]) --> ApplyClass["Apply 'animate-ticker' class"]
ApplyClass --> Keyframe["Play 'marquee-scroll' keyframes"]
Keyframe --> Hover{"Hovered?"}
Hover --> |Yes| Pause["Pause animation"]
Hover --> |No| Continue["Continue scrolling"]
Pause --> Continue
Continue --> End(["Continuous ticker"])
```

**Diagram sources**
- [globals.css:137-150](file://app/globals.css#L137-L150)

**Section sources**
- [globals.css:137-150](file://app/globals.css#L137-L150)

### Card-Enter Animations for Grid Items
Grid items use a staggered entrance animation to improve perceived performance and visual hierarchy.

- Keyframe: `kf-card-enter`
- Utility: `.card-enter`
- Stagger mechanism: Inline CSS variable `--enter-delay` computed from item index.

Implementation highlights:
- Each card applies `.card-enter` and sets `style={{ '--enter-delay': ... }}`.
- Delay is capped to avoid excessive staggering for large lists.

```mermaid
flowchart TD
Start(["List item renders"]) --> ComputeDelay["Compute '--enter-delay' from index"]
ComputeDelay --> ApplyClasses["Apply 'card-enter' + inline delay"]
ApplyClasses --> Animate["Play 'kf-card-enter' with delay"]
Animate --> End(["Staggered entrance complete"])
```

**Diagram sources**
- [IntelligenceGrid.tsx:303-304](file://components/IntelligenceGrid.tsx#L303-L304)
- [IntelligenceGrid.tsx:429-430](file://components/IntelligenceGrid.tsx#L429-L430)
- [globals.css:239-243](file://app/globals.css#L239-L243)

**Section sources**
- [IntelligenceGrid.tsx:303-304](file://components/IntelligenceGrid.tsx#L303-L304)
- [IntelligenceGrid.tsx:429-430](file://components/IntelligenceGrid.tsx#L429-L430)
- [globals.css:239-243](file://app/globals.css#L239-L243)

### Motion Utilities: Fade-In, Zoom-In, Slide-In, Highlight
The system includes first-party replacements for common motion utilities:

- `.animate-in.fade-in`: Fades elements in.
- `.animate-in.zoom-in-95`: Scales up slightly while fading in.
- `.animate-in.slide-in-from-top-4`: Slides down from above.
- `.card-highlight`: Highlights a card with a cyan glow pulse for deep-link navigation.
- `.toast-enter`: Toast entry animation.
- `.countdown-bar`: Auto-dismiss countdown rail for notifications.

Usage examples:
- Banner slide-in: `animate-in slide-in-from-top-4`
- Countdown rail: `countdown-bar`

```mermaid
classDiagram
class MotionUtilities {
"+fade-in"
"+zoom-in-95"
"+slide-in-from-top-4"
"+card-highlight"
"+toast-enter"
"+countdown-bar"
}
class Keyframes {
"+kf-fade-in"
"+kf-zoom-in"
"+kf-slide-top"
"+kf-card-enter"
"+kf-highlight"
"+kf-toast-in"
"+kf-countdown"
}
MotionUtilities --> Keyframes : "applies"
```

**Diagram sources**
- [globals.css:194-257](file://app/globals.css#L194-L257)
- [LiveWireBanner.tsx:33-40](file://components/LiveWireBanner.tsx#L33-L40)

**Section sources**
- [globals.css:194-257](file://app/globals.css#L194-L257)
- [LiveWireBanner.tsx:33-40](file://components/LiveWireBanner.tsx#L33-L40)

### Live Wire Banner Animation Flow
The Live Wire banner demonstrates a combination of slide-in and countdown rail animations.

Sequence:
1. Banner mounts with `animate-in slide-in-from-top-4`.
2. Countdown rail animates over 8 seconds using `.countdown-bar`.
3. Banner auto-dismisses after timeout.

```mermaid
sequenceDiagram
participant Banner as "LiveWireBanner"
participant DOM as "DOM"
participant CSS as "globals.css"
Banner->>DOM : Mount banner with "animate-in slide-in-from-top-4"
DOM->>CSS : Play kf-slide-top
Banner->>DOM : Render countdown bar
DOM->>CSS : Play kf-countdown (8s)
Banner->>Banner : setTimeout(onDismiss, 8000)
Banner->>DOM : Remove banner
```

**Diagram sources**
- [LiveWireBanner.tsx:21-25](file://components/LiveWireBanner.tsx#L21-L25)
- [LiveWireBanner.tsx:33-40](file://components/LiveWireBanner.tsx#L33-L40)
- [globals.css:254-257](file://app/globals.css#L254-L257)

**Section sources**
- [LiveWireBanner.tsx:21-25](file://components/LiveWireBanner.tsx#L21-L25)
- [LiveWireBanner.tsx:33-40](file://components/LiveWireBanner.tsx#L33-L40)
- [globals.css:254-257](file://app/globals.css#L254-L257)

## Dependency Analysis
The animation system has clear dependencies:
- Components depend on CSS utilities defined in `app/globals.css`.
- Staggered entrances rely on computed inline styles (`--enter-delay`).
- Deep-link highlighting relies on a shared `highlightId` prop passed to the grid.

```mermaid
graph LR
Globals["app/globals.css"] --> Hero["HeroLaunchpad.tsx"]
Globals --> Grid["IntelligenceGrid.tsx"]
Globals --> Banner["LiveWireBanner.tsx"]
Grid --> GridStyles["Inline '--enter-delay'"]
Grid --> Highlight["highlightId prop"]
```

**Diagram sources**
- [globals.css:119-257](file://app/globals.css#L119-L257)
- [HeroLaunchpad.tsx:76-81](file://components/HeroLaunchpad.tsx#L76-L81)
- [IntelligenceGrid.tsx:303-304](file://components/IntelligenceGrid.tsx#L303-L304)
- [IntelligenceGrid.tsx:429-430](file://components/IntelligenceGrid.tsx#L429-L430)
- [IntelligenceGrid.tsx:133-134](file://components/IntelligenceGrid.tsx#L133-L134)

**Section sources**
- [globals.css:119-257](file://app/globals.css#L119-L257)
- [HeroLaunchpad.tsx:76-81](file://components/HeroLaunchpad.tsx#L76-L81)
- [IntelligenceGrid.tsx:133-134](file://components/IntelligenceGrid.tsx#L133-L134)
- [IntelligenceGrid.tsx:303-304](file://components/IntelligenceGrid.tsx#L303-L304)
- [IntelligenceGrid.tsx:429-430](file://components/IntelligenceGrid.tsx#L429-L430)

## Performance Considerations
- Prefer CSS animations and transitions over JavaScript-driven animations where possible.
- Use `transform` and `opacity` for GPU-accelerated animations.
- Cap stagger delays to prevent long-running animation queues.
- Avoid heavy box-shadow animations on frequently updated elements.
- Leverage `prefers-reduced-motion` to minimize motion for users who prefer it.

[No sources needed since this section provides general guidance]

## Accessibility Guidelines
- Respect `prefers-reduced-motion`:
  - Global styles collapse animation durations and iteration counts.
  - Smooth scrolling is disabled for reduced motion preferences.
- Provide meaningful ARIA attributes:
  - Use `aria-live="polite"` for dynamic banners.
  - Use `aria-label` for interactive controls.
- Ensure keyboard operability:
  - Cards are focusable and activatable via Enter/Space.
- Maintain visible focus rings:
  - Global focus styles ensure visibility across the interface.

**Section sources**
- [globals.css:41-45](file://app/globals.css#L41-L45)
- [globals.css:259-269](file://app/globals.css#L259-L269)
- [LiveWireBanner.tsx:31-33](file://components/LiveWireBanner.tsx#L31-L33)
- [IntelligenceGrid.tsx:136-141](file://components/IntelligenceGrid.tsx#L136-L141)

## Framer Motion Integration Notes
The current codebase does not import or use Framer Motion. All animations are implemented with CSS keyframes and utility classes. If integrating Framer Motion in the future:
- Keep CSS utilities for simple, non-interactive animations.
- Use Framer Motion for complex choreography, gestures, or layout transitions.
- Respect `prefers-reduced-motion` in motion configurations.
- Avoid conflicting animation sources (CSS vs JS) on the same element.

[No sources needed since this section provides general guidance]

## Guidelines for Creating New Animations
Follow these steps to maintain consistency:
1. Define a new keyframe in `app/globals.css` with a descriptive name.
2. Create a utility class that applies the keyframe with appropriate duration and easing.
3. Use semantic class names (e.g., `.animate-*`, `.card-*`, `.beacon-*`).
4. For staggered lists, expose a CSS variable like `--enter-delay` and compute it from index.
5. Test with `prefers-reduced-motion` enabled.
6. Document the utility class and its intended usage in component code comments.

Recommended patterns:
- Use `.animate-in.*` for entrance animations.
- Use `.card-*` for card-specific behaviors.
- Use `.beacon-*` for status indicators.
- Use `.countdown-*` for timed progress bars.

**Section sources**
- [globals.css:194-257](file://app/globals.css#L194-L257)
- [IntelligenceGrid.tsx:303-304](file://components/IntelligenceGrid.tsx#L303-L304)
- [IntelligenceGrid.tsx:429-430](file://components/IntelligenceGrid.tsx#L429-L430)

## Troubleshooting Guide
Common issues and resolutions:
- Animation not playing:
  - Verify the element has the correct utility class.
  - Check for conflicting CSS rules overriding animation properties.
- Stagger not working:
  - Ensure `--enter-delay` is set inline and computed correctly.
  - Confirm the element has the `.card-enter` class.
- Reduced motion not respected:
  - Confirm `prefers-reduced-motion` media query is active.
  - Check for `!important` overrides in custom styles.
- Ticker not looping:
  - Ensure content width is sufficient and duplicated for seamless looping.
  - Verify `.animate-ticker` is applied to the container.

**Section sources**
- [globals.css:137-150](file://app/globals.css#L137-L150)
- [globals.css:239-243](file://app/globals.css#L239-L243)
- [globals.css:259-269](file://app/globals.css#L259-L269)

## Conclusion
TitanPulse’s animation system emphasizes simplicity, performance, and accessibility. By centralizing keyframes and utilities in global styles and applying them consistently across components, the team maintains a cohesive motion language. The system respects user preferences, avoids unnecessary JavaScript overhead, and provides clear patterns for extending animations safely.

[No sources needed since this section summarizes without analyzing specific files]