# Styling & Design System

<cite>
**Referenced Files in This Document**
- [app/globals.css](file://app/globals.css)
- [postcss.config.mjs](file://postcss.config.mjs)
- [package.json](file://package.json)
- [app/layout.tsx](file://app/layout.tsx)
- [components/LiveWireBanner.tsx](file://components/LiveWireBanner.tsx)
- [app/not-found.tsx](file://app/not-found.tsx)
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
This document explains TitanPulse’s styling architecture and design system. It covers the Tailwind CSS v4 setup, custom color palette, typography system using Inter and JetBrains Mono, terminal-inspired visual principles, CSS architecture, animation system, responsive patterns, accessibility considerations, guidelines for extending the theme, cross-browser compatibility, and performance optimization for the dark interface.

## Project Structure
TitanPulse uses a Next.js application with Tailwind CSS v4 configured via PostCSS. The global stylesheet defines the design tokens, base styles, animations, and reusable UI primitives. Fonts are loaded through next/font and injected as CSS variables.

```mermaid
graph TB
A["Next App Shell<br/>app/layout.tsx"] --> B["Global Styles<br/>app/globals.css"]
B --> C["Tailwind v4 Engine<br/>@import tailwindcss"]
C --> D["PostCSS Pipeline<br/>postcss.config.mjs"]
E["Components<br/>LiveWireBanner.tsx, not-found.tsx"] --> B
F["Package Dependencies<br/>package.json"] --> C
```

**Diagram sources**
- [app/layout.tsx:1-15](file://app/layout.tsx#L1-L15)
- [app/globals.css:1-10](file://app/globals.css#L1-L10)
- [postcss.config.mjs:1-5](file://postcss.config.mjs#L1-L5)
- [package.json:21-28](file://package.json#L21-L28)

**Section sources**
- [app/layout.tsx:1-15](file://app/layout.tsx#L1-L15)
- [app/globals.css:1-10](file://app/globals.css#L1-L10)
- [postcss.config.mjs:1-5](file://postcss.config.mjs#L1-L5)
- [package.json:21-28](file://package.json#L21-L28)

## Core Components
- Tailwind CSS v4 engine is imported directly from the global stylesheet.
- Theme tokens (colors, fonts, borders) are declared inline via `@theme` and exposed as CSS custom properties.
- Base layer sets canvas colors, text colors, focus states, scroll behavior, and selection styling.
- Motion utilities replace third-party animation packages with first-party keyframes and utility classes.
- Terminal-themed surfaces, grids, and glow effects provide a cohesive institutional look.

Key responsibilities:
- Global tokens and base styles: [app/globals.css:4-68](file://app/globals.css#L4-L68)
- Animation definitions and motion utilities: [app/globals.css:190-269](file://app/globals.css#L190-L269)
- Terminal visuals (mesh, glow, cards, gauges): [app/globals.css:107-188](file://app/globals.css#L107-L188)

**Section sources**
- [app/globals.css:4-68](file://app/globals.css#L4-L68)
- [app/globals.css:107-188](file://app/globals.css#L107-L188)
- [app/globals.css:190-269](file://app/globals.css#L190-L269)

## Architecture Overview
The styling pipeline integrates Next.js, Tailwind v4, and PostCSS. Fonts are provided by next/font and referenced via CSS variables. Components consume Tailwind utilities and global CSS classes to achieve consistent terminal aesthetics.

```mermaid
sequenceDiagram
participant Browser as "Browser"
participant Next as "Next Runtime"
participant Layout as "Root Layout<br/>layout.tsx"
participant CSS as "globals.css"
participant TW as "Tailwind v4"
participant PostCSS as "PostCSS"
Browser->>Next : Request page
Next->>Layout : Render root layout
Layout->>CSS : Import globals.css
CSS->>TW : @import "tailwindcss"
TW->>PostCSS : Process CSS
PostCSS-->>Browser : Compiled CSS
Browser->>CSS : Apply theme tokens, base styles, animations
```

**Diagram sources**
- [app/layout.tsx:1-15](file://app/layout.tsx#L1-L15)
- [app/globals.css:1-10](file://app/globals.css#L1-L10)
- [postcss.config.mjs:1-5](file://postcss.config.mjs#L1-L5)

## Detailed Component Analysis

### Color Palette and Tokens
- Canvas and surfaces use deep space-black tones with graphite panels and subtle borders.
- Accent colors include emerald, cyan, and amber for status and highlights.
- Text hierarchy uses primary, secondary, and muted variants.

Token categories:
- Canvas: base and elevated backgrounds
- Surfaces: panel layers and hover states
- Borders: subtle, medium, and focus rings
- Accents: emerald, cyan, amber
- Text: primary, secondary, muted

Usage examples across the app:
- Root background and body text: [app/layout.tsx:70-76](file://app/layout.tsx#L70-L76)
- Surface-based banner card: [components/LiveWireBanner.tsx:35](file://components/LiveWireBanner.tsx#L35)
- Terminal mesh and glow backgrounds: [app/not-found.tsx:5](file://app/not-found.tsx#L5)

**Section sources**
- [app/globals.css:10-27](file://app/globals.css#L10-L27)
- [app/layout.tsx:70-76](file://app/layout.tsx#L70-L76)
- [components/LiveWireBanner.tsx:35](file://components/LiveWireBanner.tsx#L35)
- [app/not-found.tsx:5](file://app/not-found.tsx#L5)

### Typography System
- Sans-serif typeface: Inter, loaded via next/font and exposed as a CSS variable.
- Monospace typeface: JetBrains Mono, also loaded via next/font and exposed as a CSS variable.
- Font stacks are defined in the Tailwind theme block and applied globally.

Implementation details:
- Font loading and variable assignment: [app/layout.tsx:5-15](file://app/layout.tsx#L5-L15)
- Theme font variables: [app/globals.css:4-7](file://app/globals.css#L4-L7)
- Body font application: [app/globals.css:47-55](file://app/globals.css#L47-L55)

Accessibility notes:
- Use `font-mono` for data-heavy or code-like content to improve readability.
- Maintain sufficient contrast between text and canvas/surface backgrounds.

**Section sources**
- [app/layout.tsx:5-15](file://app/layout.tsx#L5-L15)
- [app/globals.css:4-7](file://app/globals.css#L4-L7)
- [app/globals.css:47-55](file://app/globals.css#L47-L55)

### Terminal-Inspired Visual Principles
- Dark canvas with graphite panels and subtle borders.
- Subtle grid mesh and radial glow accents.
- Institutional card surfaces with refined hover and elevation.
- Micro gauge bars for progress indicators.

Visual assets and classes:
- Mesh and glow backgrounds: [app/globals.css:107-117](file://app/globals.css#L107-L117)
- Card surfaces and hover states: [app/globals.css:152-175](file://app/globals.css#L152-L175)
- Gauge bar and fill: [app/globals.css:177-188](file://app/globals.css#L177-L188)

Usage examples:
- 404 page uses mesh and glow: [app/not-found.tsx:5](file://app/not-found.tsx#L5)
- Banner uses surface and border accents: [components/LiveWireBanner.tsx:35](file://components/LiveWireBanner.tsx#L35)

**Section sources**
- [app/globals.css:107-188](file://app/globals.css#L107-L188)
- [app/not-found.tsx:5](file://app/not-found.tsx#L5)
- [components/LiveWireBanner.tsx:35](file://components/LiveWireBanner.tsx#L35)

### Animation System
The project implements a first-party motion system replacing third-party animation utilities. Keyframes define fade-in, zoom-in, slide-in, card entrance, highlight pulse, toast entry, and countdown rail. Utility classes compose these animations with consistent easing.

Animation coverage:
- Fade, zoom, slide, card entrance, highlight, toast, countdown: [app/globals.css:190-269](file://app/globals.css#L190-L269)
- Live wire banner auto-dismiss countdown: [components/LiveWireBanner.tsx:39](file://components/LiveWireBanner.tsx#L39)

Motion accessibility:
- Reduced motion preference collapses all animations and transitions: [app/globals.css:259-269](file://app/globals.css#L259-L269)

```mermaid
flowchart TD
Start(["Component mounts"]) --> CheckMotion["Check prefers-reduced-motion"]
CheckMotion --> |reduce| DisableAnimations["Disable animations/transitions"]
CheckMotion --> |no-preference| EnableAnimations["Enable motion utilities"]
EnableAnimations --> AnimateEntry["Apply enter animations<br/>fade/zoom/slide/card"]
AnimateEntry --> OptionalHighlight["Optional highlight pulse"]
OptionalHighlight --> End(["Rendered state"])
DisableAnimations --> End
```

**Diagram sources**
- [app/globals.css:259-269](file://app/globals.css#L259-L269)
- [app/globals.css:190-269](file://app/globals.css#L190-L269)

**Section sources**
- [app/globals.css:190-269](file://app/globals.css#L190-L269)
- [components/LiveWireBanner.tsx:39](file://components/LiveWireBanner.tsx#L39)

### Responsive Design Patterns
- Viewport configuration ensures proper scaling on mobile devices: [app/layout.tsx:59-63](file://app/layout.tsx#L59-L63)
- Utilities leverage Tailwind’s responsive prefixes throughout components.
- Horizontal scrolling elements hide scrollbars consistently across browsers: [app/globals.css:81-88](file://app/globals.css#L81-L88)

Guidelines:
- Prefer fluid spacing and typography scales where possible.
- Ensure interactive targets meet minimum touch sizes.
- Test horizontal rails and modals on small screens.

**Section sources**
- [app/layout.tsx:59-63](file://app/layout.tsx#L59-L63)
- [app/globals.css:81-88](file://app/globals.css#L81-L88)

### Accessibility Considerations
- Visible keyboard focus ring using cyan accent: [app/globals.css:62-67](file://app/globals.css#L62-L67)
- Selection styling improves readability: [app/globals.css:57-60](file://app/globals.css#L57-L60)
- Screen reader-friendly live regions for notifications: [components/LiveWireBanner.tsx:31-33](file://components/LiveWireBanner.tsx#L31-L33)
- Decorative icons marked as hidden: [components/LiveWireBanner.tsx:45](file://components/LiveWireBanner.tsx#L45), [components/LiveWireBanner.tsx:68](file://components/LiveWireBanner.tsx#L68), [components/LiveWireBanner.tsx:75](file://components/LiveWireBanner.tsx#L75)
- Reduced motion support: [app/globals.css:259-269](file://app/globals.css#L259-L269)

Best practices:
- Always pair interactive elements with accessible labels or roles.
- Avoid relying solely on color; use shape, text, or icons for meaning.
- Respect user preferences for reduced motion.

**Section sources**
- [app/globals.css:57-67](file://app/globals.css#L57-L67)
- [app/globals.css:259-269](file://app/globals.css#L259-L269)
- [components/LiveWireBanner.tsx:31-33](file://components/LiveWireBanner.tsx#L31-L33)
- [components/LiveWireBanner.tsx:45](file://components/LiveWireBanner.tsx#L45)
- [components/LiveWireBanner.tsx:68](file://components/LiveWireBanner.tsx#L68)
- [components/LiveWireBanner.tsx:75](file://components/LiveWireBanner.tsx#L75)

### Cross-Browser Compatibility
- Scrollbar hiding uses vendor-prefixed rules for WebKit and standard properties: [app/globals.css:81-88](file://app/globals.css#L81-L88)
- Custom scrollbar styling applies to WebKit browsers: [app/globals.css:90-105](file://app/globals.css#L90-L105)
- Focus-visible outlines ensure consistent keyboard navigation: [app/globals.css:62-67](file://app/globals.css#L62-L67)
- Smooth scrolling respects reduced motion preferences: [app/globals.css:41-45](file://app/globals.css#L41-L45)

Recommendations:
- Validate focus states on Safari and Firefox.
- Test custom scrollbars on Chromium-based browsers.
- Confirm smooth scrolling behavior on iOS.

**Section sources**
- [app/globals.css:41-45](file://app/globals.css#L41-L45)
- [app/globals.css:62-67](file://app/globals.css#L62-L67)
- [app/globals.css:81-105](file://app/globals.css#L81-L105)

## Dependency Analysis
Tailwind CSS v4 is integrated via PostCSS. The build pipeline imports Tailwind from the global stylesheet and processes it through the PostCSS plugin.

```mermaid
graph LR
Pkg["package.json<br/>devDependencies"] --> TW["@tailwindcss/postcss + tailwindcss"]
PCSS["postcss.config.mjs"] --> TW
CSS["app/globals.css"] --> TW
```

**Diagram sources**
- [package.json:21-28](file://package.json#L21-L28)
- [postcss.config.mjs:1-5](file://postcss.config.mjs#L1-L5)
- [app/globals.css:1-2](file://app/globals.css#L1-L2)

**Section sources**
- [package.json:21-28](file://package.json#L21-L28)
- [postcss.config.mjs:1-5](file://postcss.config.mjs#L1-L5)
- [app/globals.css:1-2](file://app/globals.css#L1-L2)

## Performance Considerations
- Inline theme tokens reduce runtime overhead by exposing CSS variables early.
- First-party animations avoid extra dependencies and enable precise control over timing and easing.
- Reduced motion media query prevents unnecessary compositing for users who prefer minimal motion.
- Stable scrollbar gutter prevents layout shifts when dialogs open.

Optimization tips:
- Keep animations short and GPU-accelerated (transform/opacity).
- Avoid heavy gradients or large box-shadows on frequently animated elements.
- Use tabular numerics for dense data tables to prevent layout jitter.

**Section sources**
- [app/globals.css:4-7](file://app/globals.css#L4-L7)
- [app/globals.css:259-269](file://app/globals.css#L259-L269)
- [app/globals.css:34-39](file://app/globals.css#L34-L39)
- [app/globals.css:70-73](file://app/globals.css#L70-L73)

## Troubleshooting Guide
- If Tailwind utilities do not compile, verify PostCSS configuration and that Tailwind v4 is imported in the global stylesheet.
- If fonts appear blank or swap incorrectly, confirm next/font variables are applied to the HTML element and that CSS variables are present in the theme block.
- If animations feel janky, check for expensive properties being animated and ensure reduced motion is respected.
- If focus states are missing, ensure `:focus-visible` rules are active and no overrides remove outlines.

Common checks:
- Build logs for PostCSS/Tailwind errors: [postcss.config.mjs:1-5](file://postcss.config.mjs#L1-L5)
- Verify Tailwind import presence: [app/globals.css:1-2](file://app/globals.css#L1-L2)
- Confirm font variables injection: [app/layout.tsx:5-15](file://app/layout.tsx#L5-L15)
- Review motion fallbacks: [app/globals.css:259-269](file://app/globals.css#L259-L269)

**Section sources**
- [postcss.config.mjs:1-5](file://postcss.config.mjs#L1-L5)
- [app/globals.css:1-2](file://app/globals.css#L1-L2)
- [app/layout.tsx:5-15](file://app/layout.tsx#L5-L15)
- [app/globals.css:259-269](file://app/globals.css#L259-L269)

## Conclusion
TitanPulse’s styling system centers on Tailwind CSS v4, a carefully curated dark palette, and a terminal-inspired aesthetic. The design tokens, typography, animations, and accessibility features are centralized in the global stylesheet, while components consume utilities and classes to maintain consistency. By following the extension guidelines and performance recommendations, teams can scale the design system safely and keep the interface performant and inclusive.

## Appendices

### Guidelines for Adding New Styles
- Add new tokens under the inline theme block as CSS variables to keep them discoverable and themeable.
- Place component-specific visuals in the global stylesheet under clearly labeled sections.
- Reuse existing surface, border, and text tokens rather than introducing ad-hoc values.
- For animations, add keyframes and compose utility classes that follow the established naming conventions.

Reference locations:
- Theme tokens: [app/globals.css:4-27](file://app/globals.css#L4-L27)
- Base styles and focus: [app/globals.css:29-67](file://app/globals.css#L29-L67)
- Animations and motion utilities: [app/globals.css:190-269](file://app/globals.css#L190-L269)

**Section sources**
- [app/globals.css:4-27](file://app/globals.css#L4-L27)
- [app/globals.css:29-67](file://app/globals.css#L29-L67)
- [app/globals.css:190-269](file://app/globals.css#L190-L269)

### Extending the Theme System
- Introduce new semantic tokens (e.g., status colors) and map them to accent variables.
- Extend font stacks only if necessary; prefer Inter and JetBrains Mono for consistency.
- Align new components with the terminal visual language: dark surfaces, subtle borders, and restrained glows.

Reference locations:
- Accent variables: [app/globals.css:20-22](file://app/globals.css#L20-L22)
- Font stacks: [app/globals.css:4-7](file://app/globals.css#L4-L7)
- Surface and border tokens: [app/globals.css:10-18](file://app/globals.css#L10-L18)

**Section sources**
- [app/globals.css:10-22](file://app/globals.css#L10-L22)
- [app/globals.css:4-7](file://app/globals.css#L4-L7)