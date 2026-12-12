# Tailwind CSS Configuration

<cite>
**Referenced Files in This Document**
- [postcss.config.mjs](file://postcss.config.mjs)
- [next.config.mjs](file://next.config.mjs)
- [package.json](file://package.json)
- [app/globals.css](file://app/globals.css)
- [app/layout.tsx](file://app/layout.tsx)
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
This document explains how TitanPulse configures Tailwind CSS v4 with PostCSS and Next.js. It covers the PostCSS pipeline, App Router integration, server and client rendering considerations, theme and dark-mode architecture, component-based styling patterns, and build-time optimizations. The project uses Tailwind v4’s new PostCSS-first setup and a global stylesheet for design tokens, animations, and base styles.

## Project Structure
The Tailwind and PostCSS configuration is minimal by design:
- PostCSS is configured to use the Tailwind v4 PostCSS plugin.
- Next.js is set up with standard React Strict Mode and output tracing.
- Global styles define the design system, including CSS variables, base resets, animations, and utility classes.
- Fonts are injected via Next.js fonts and exposed as CSS variables consumed by Tailwind’s inline theme.

```mermaid
graph TB
A["Next.js (App Router)"] --> B["PostCSS Pipeline"]
B --> C["@tailwindcss/postcss"]
C --> D["Tailwind CSS v4"]
D --> E["app/globals.css"]
E --> F["Design Tokens<br/>Base Styles<br/>Animations"]
A --> G["app/layout.tsx"]
G --> E
```

**Diagram sources**
- [postcss.config.mjs:1-7](file://postcss.config.mjs#L1-L7)
- [next.config.mjs:1-14](file://next.config.mjs#L1-L14)
- [app/globals.css:1-270](file://app/globals.css#L1-L270)
- [app/layout.tsx:1-78](file://app/layout.tsx#L1-L78)

**Section sources**
- [postcss.config.mjs:1-7](file://postcss.config.mjs#L1-L7)
- [next.config.mjs:1-14](file://next.config.mjs#L1-L14)
- [app/globals.css:1-270](file://app/globals.css#L1-L270)
- [app/layout.tsx:1-78](file://app/layout.tsx#L1-L78)

## Core Components
- PostCSS configuration: Uses the Tailwind v4 PostCSS plugin only. No legacy Tailwind CLI or classic config file is present.
- Next.js configuration: Enables React Strict Mode and sets the output tracing root.
- Package dependencies: Tailwind v4 and its PostCSS integration are installed as devDependencies; runtime utilities like tailwind-merge are included for class composition.
- Global stylesheet: Imports Tailwind, defines an inline theme block for font variables, and establishes base styles, color tokens, animations, and custom utilities.

Key responsibilities:
- Build-time CSS processing is delegated to PostCSS and Tailwind v4.
- Theme tokens and base styles live in the global stylesheet.
- Fonts are provided by Next.js fonts and integrated into Tailwind via CSS variables.

**Section sources**
- [postcss.config.mjs:1-7](file://postcss.config.mjs#L1-L7)
- [next.config.mjs:1-14](file://next.config.mjs#L1-L14)
- [package.json:1-32](file://package.json#L1-L32)
- [app/globals.css:1-270](file://app/globals.css#L1-L270)

## Architecture Overview
The application follows a modern Next.js App Router pattern with Tailwind v4 processing through PostCSS. The global stylesheet acts as the single source of truth for design tokens and base styles. Client-side components consume these tokens and utilities directly via Tailwind classes and custom CSS classes defined in globals.

```mermaid
sequenceDiagram
participant Dev as "Developer"
participant Next as "Next.js Build"
participant PostCSS as "PostCSS"
participant Tailwind as "Tailwind v4"
participant CSS as "globals.css"
Dev->>Next : next build / next dev
Next->>PostCSS : Process CSS assets
PostCSS->>Tailwind : Apply @tailwindcss/postcss
Tailwind->>CSS : Read imports and @theme
Tailwind-->>PostCSS : Generated CSS
PostCSS-->>Next : Final CSS bundle
Next-->>Dev : App ready
```

**Diagram sources**
- [postcss.config.mjs:1-7](file://postcss.config.mjs#L1-L7)
- [app/globals.css:1-270](file://app/globals.css#L1-L270)

## Detailed Component Analysis

### PostCSS Configuration
- Plugin usage: The configuration registers the Tailwind v4 PostCSS plugin.
- No additional plugins are configured, keeping the pipeline simple and fast.

Implications:
- All Tailwind processing happens at build time via PostCSS.
- There is no need for a separate Tailwind config file in this setup.

**Section sources**
- [postcss.config.mjs:1-7](file://postcss.config.mjs#L1-L7)

### Next.js Integration
- React Strict Mode is enabled.
- Output tracing root is set to the project directory.
- The App Router layout imports the global stylesheet, ensuring Tailwind and design tokens are available across all routes.

Integration notes:
- Server components automatically receive the global CSS.
- Client components can safely use Tailwind utilities and custom classes from globals.

**Section sources**
- [next.config.mjs:1-14](file://next.config.mjs#L1-L14)
- [app/layout.tsx:1-78](file://app/layout.tsx#L1-L78)

### Global Stylesheet and Design System
- Tailwind import: The stylesheet imports Tailwind to enable utilities and theme features.
- Inline theme: Font variables from Next.js fonts are mapped to Tailwind’s font families using an inline theme block.
- Base layer: Defines CSS variables for canvas, surfaces, borders, accents, and text colors; applies consistent box-sizing, border defaults, scroll behavior, and focus styles.
- Custom utilities: Provides terminal-themed cards, gauge bars, marquee animation, accessibility-focused motion controls, and reduced-motion support.

Dark theme architecture:
- The design system is built around CSS variables under :root, establishing a dark-first palette.
- Components compose these variables via Tailwind utilities and custom classes, enabling consistent dark UI without explicit dark mode toggles in CSS.

Component-based styling approach:
- Reusable visual primitives (e.g., card-terminal, gauge-bar) encapsulate complex styling and transitions.
- Animation keyframes and helper classes provide a consistent motion system aligned with the terminal aesthetic.

**Section sources**
- [app/globals.css:1-270](file://app/globals.css#L1-L270)
- [app/layout.tsx:1-78](file://app/layout.tsx#L1-L78)

### Fonts and Theme Variables
- Fonts are loaded via Next.js fonts and exposed as CSS variables.
- The inline theme maps those variables to Tailwind’s font-sans and font-mono, allowing Tailwind classes to reference them consistently.

**Section sources**
- [app/layout.tsx:1-78](file://app/layout.tsx#L1-L78)
- [app/globals.css:1-20](file://app/globals.css#L1-L20)

## Dependency Analysis
Tailwind v4 and its PostCSS integration are installed as development dependencies. Runtime utilities such as tailwind-merge are included for composing dynamic class names in components.

```mermaid
graph LR
Pkg["package.json"] --> TW["tailwindcss ^4.0.6"]
Pkg --> PC["@tailwindcss/postcss ^4.0.6"]
Pkg --> PM["postcss ^8.5.2"]
Pkg --> TM["tailwind-merge ^3.0.1"]
Pkg --> NX["next ^15.1.7"]
```

**Diagram sources**
- [package.json:1-32](file://package.json#L1-L32)

**Section sources**
- [package.json:1-32](file://package.json#L1-L32)

## Performance Considerations
- Minimal PostCSS pipeline: Only the Tailwind v4 PostCSS plugin is used, reducing build overhead.
- Tailwind v4 benefits: Faster processing and smaller outputs compared to earlier versions when used with PostCSS.
- Global stylesheet strategy: Centralizing design tokens and animations avoids duplication and keeps generated CSS lean.
- Reduced motion: A media query disables animations for users who prefer reduced motion, improving performance and accessibility.
- Font loading: Using Next.js fonts with display swap improves perceived performance and avoids layout shifts.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Missing Tailwind utilities: Ensure the global stylesheet is imported in the root layout so Tailwind is processed and available app-wide.
- Class conflicts: Use tailwind-merge in components to merge dynamic class lists reliably.
- Animations not applying: Verify that custom animation classes exist in the global stylesheet and that they are not overridden elsewhere.
- Dark theme inconsistencies: Confirm that components rely on the CSS variables defined in the base layer rather than hard-coded colors.

**Section sources**
- [app/layout.tsx:1-78](file://app/layout.tsx#L1-L78)
- [app/globals.css:1-270](file://app/globals.css#L1-L270)
- [package.json:1-32](file://package.json#L1-L32)

## Conclusion
TitanPulse leverages Tailwind v4 with a streamlined PostCSS setup and a comprehensive global stylesheet to establish a cohesive, dark-first design system. The configuration integrates cleanly with Next.js App Router, supports both server and client components, and emphasizes performance through a minimal build pipeline and thoughtful CSS architecture. The design tokens, animations, and component primitives in the global stylesheet provide a scalable foundation for building consistent, accessible interfaces.