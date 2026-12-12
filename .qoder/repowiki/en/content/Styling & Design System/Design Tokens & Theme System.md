# Design Tokens & Theme System

<cite>
**Referenced Files in This Document**
- [app/globals.css](file://app/globals.css)
- [app/layout.tsx](file://app/layout.tsx)
- [postcss.config.mjs](file://postcss.config.mjs)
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
This document explains TitanPulse’s design token system and CSS custom properties architecture. It covers the institutional color palette, typography system using Inter and JetBrains Mono, spacing and border conventions, CSS variable hierarchy, theme inheritance patterns, and how tokens are applied across components. It also provides guidelines for adding new tokens while maintaining consistency.

## Project Structure
TitanPulse is a Next.js application with a centralized global stylesheet that defines the design tokens and base styles. The root layout injects font variables, and Tailwind is configured via PostCSS.

```mermaid
graph TB
A["Root Layout<br/>app/layout.tsx"] --> B["Global Styles<br/>app/globals.css"]
B --> C["Tailwind Engine<br/>postcss.config.mjs"]
D["Application Pages & Components"] --> B
```

**Diagram sources**
- [app/layout.tsx:1-78](file://app/layout.tsx#L1-L78)
- [app/globals.css:1-270](file://app/globals.css#L1-L270)
- [postcss.config.mjs:1-5](file://postcss.config.mjs#L1-L5)

**Section sources**
- [app/layout.tsx:1-78](file://app/layout.tsx#L1-L78)
- [app/globals.css:1-270](file://app/globals.css#L1-L270)
- [postcss.config.mjs:1-5](file://postcss.config.mjs#L1-L5)

## Core Components
The design system is composed of:
- Color tokens (canvas, surfaces, borders, accents, text)
- Typography tokens (Inter and JetBrains Mono)
- Base layer defaults (box model, scroll behavior, focus states)
- Motion and utility classes (animations, card surfaces, gauges)

Key responsibilities:
- app/layout.tsx: Injects font variables and sets the root HTML/body context.
- app/globals.css: Defines all design tokens, base styles, animations, and reusable UI primitives.
- postcss.config.mjs: Enables Tailwind processing for the project.

**Section sources**
- [app/layout.tsx:1-78](file://app/layout.tsx#L1-L78)
- [app/globals.css:1-270](file://app/globals.css#L1-L270)
- [postcss.config.mjs:1-5](file://postcss.config.mjs#L1-L5)

## Architecture Overview
The theme system follows a clear hierarchy:
- Root-level CSS custom properties define semantic tokens.
- The base layer applies these tokens to global elements.
- Font variables from next/font are mapped into Tailwind’s theme variables.
- Components consume tokens through CSS variables or Tailwind utilities.

```mermaid
flowchart TD
Root["CSS :root Variables<br/>Canvas, Surfaces, Borders, Accents, Text"] --> Base["Base Layer<br/>html, body, *, focus-visible"]
Fonts["next/font Variables<br/>--font-inter, --font-jetbrains"] --> Theme["Tailwind @theme Inline<br/>--font-sans, --font-mono"]
Theme --> Components["Components & Utilities<br/>Cards, Gauges, Animations"]
Base --> Components
```

**Diagram sources**
- [app/globals.css:4-27](file://app/globals.css#L4-L27)
- [app/globals.css:29-68](file://app/globals.css#L29-L68)
- [app/layout.tsx:5-15](file://app/layout.tsx#L5-L15)

## Detailed Component Analysis

### Institutional Color Palette
TitanPulse uses an institutional dark terminal palette:
- Canvas
  - Deep space-black canvas: #0B0F17
  - Elevated canvas: #0D1117
- Graphite Panels
  - Surface 1: #161B22
  - Surface 2: #1F242C
  - Surface hover: #1C212A
- Borders
  - Subtle: rgba(255, 255, 255, 0.08)
  - Medium: rgba(255, 255, 255, 0.15)
  - Focus: rgba(255, 255, 255, 0.25)
- Accent Colors
  - Emerald: #10B981
  - Cyan: #06B6D4
  - Amber: #F59E0B
- Text Colors
  - Primary: #F3F4F6
  - Secondary: #9CA3AF
  - Muted: #6B7280

These values are defined as CSS custom properties under :root and used throughout the base layer and component classes.

```mermaid
classDiagram
class ColorTokens {
+canvas-base
+canvas-elevated
+surface-1
+surface-2
+surface-hover
+border-subtle
+border-medium
+border-focus
+accent-emerald
+accent-cyan
+accent-amber
+text-primary
+text-secondary
+text-muted
}
```

**Diagram sources**
- [app/globals.css:10-27](file://app/globals.css#L10-L27)

**Section sources**
- [app/globals.css:10-27](file://app/globals.css#L10-L27)

### Typography System
Typography is built on two fonts:
- Inter for editorial headlines and general UI text.
- JetBrains Mono for telemetry, timestamps, and data-heavy content.

Font variables are injected by next/font and mapped into Tailwind’s theme:
- --font-inter maps to --font-sans
- --font-jetbrains maps to --font-mono

The root layout assigns these variables to the html element, making them available globally.

```mermaid
sequenceDiagram
participant Layout as "Root Layout"
participant FontLoader as "next/font"
participant CSS as "globals.css"
participant App as "Components"
Layout->>FontLoader : Initialize Inter and JetBrains Mono
FontLoader-->>Layout : Expose --font-inter, --font-jetbrains
Layout->>App : Apply font variables to html
CSS->>CSS : Map --font-inter -> --font-sans
CSS->>CSS : Map --font-jetbrains -> --font-mono
App->>CSS : Use font families via Tailwind/theme variables
```

**Diagram sources**
- [app/layout.tsx:5-15](file://app/layout.tsx#L5-L15)
- [app/layout.tsx:70-76](file://app/layout.tsx#L70-L76)
- [app/globals.css:4-7](file://app/globals.css#L4-L7)

**Section sources**
- [app/layout.tsx:5-15](file://app/layout.tsx#L5-L15)
- [app/layout.tsx:70-76](file://app/layout.tsx#L70-L76)
- [app/globals.css:4-7](file://app/globals.css#L4-L7)

### Spacing Conventions and Border Styles
Spacing and borders follow consistent rules:
- Global box-sizing set to border-box.
- Default border color uses the subtle border token.
- Scroll behavior is smooth when motion is allowed.
- Focus-visible outlines use cyan tones for accessibility.
- Scrollbar styling aligns with the dark terminal aesthetic.

```mermaid
flowchart TD
Start(["Base Defaults"]) --> BoxModel["Set box-sizing: border-box"]
BoxModel --> Borders["Apply default border color from tokens"]
Borders --> ScrollBehavior["Enable smooth scrolling when allowed"]
ScrollBehavior --> Focus["Define accessible focus-visible outline"]
Focus --> Scrollbars["Style scrollbars to match terminal theme"]
```

**Diagram sources**
- [app/globals.css:29-68](file://app/globals.css#L29-L68)
- [app/globals.css:90-105](file://app/globals.css#L90-L105)

**Section sources**
- [app/globals.css:29-68](file://app/globals.css#L29-L68)
- [app/globals.css:90-105](file://app/globals.css#L90-L105)

### CSS Variable Hierarchy and Theme Inheritance
Token hierarchy:
- :root defines semantic tokens (colors, borders, accents).
- @layer base applies tokens to global elements.
- @theme inline maps next/font variables to Tailwind theme variables.
- Components inherit tokens through CSS variables and Tailwind utilities.

Inheritance flow:
- next/font exposes --font-inter and --font-jetbrains.
- globals.css maps these to --font-sans and --font-mono.
- Components reference Tailwind’s font-family variables.

```mermaid
graph LR
NextFont["next/font Variables<br/>--font-inter, --font-jetbrains"] --> ThemeInline["@theme Inline<br/>--font-sans, --font-mono"]
ThemeInline --> Components["Components Using Tailwind Font Variables"]
RootVars[":root Tokens<br/>Colors, Borders, Text"] --> BaseLayer["@layer base<br/>Global Styles"]
BaseLayer --> Components
```

**Diagram sources**
- [app/layout.tsx:5-15](file://app/layout.tsx#L5-L15)
- [app/globals.css:4-7](file://app/globals.css#L4-L7)
- [app/globals.css:10-27](file://app/globals.css#L10-L27)

**Section sources**
- [app/layout.tsx:5-15](file://app/layout.tsx#L5-L15)
- [app/globals.css:4-27](file://app/globals.css#L4-L27)

### Token Application Across Components
Reusable UI primitives leverage tokens:
- Card surfaces use surface colors, borders, shadows, and hover transitions.
- Gauge bars use accent gradients (emerald to cyan).
- Animations use accent colors for highlights and beacons.
- Selection and focus states use cyan tones for clarity.

```mermaid
flowchart TD
Tokens["Design Tokens<br/>Colors, Borders, Text"] --> Cards["Card Surfaces<br/>Background, Border, Shadow, Hover"]
Tokens --> Gauges["Gauge Bars<br/>Accent Gradient Fill"]
Tokens --> Motion["Animations<br/>Beacon Pulse, Highlight Glow"]
Tokens --> Accessibility["Focus & Selection<br/>Cyan Outlines & Highlights"]
```

**Diagram sources**
- [app/globals.css:152-188](file://app/globals.css#L152-L188)
- [app/globals.css:119-135](file://app/globals.css#L119-L135)
- [app/globals.css:57-67](file://app/globals.css#L57-L67)

**Section sources**
- [app/globals.css:152-188](file://app/globals.css#L152-L188)
- [app/globals.css:119-135](file://app/globals.css#L119-L135)
- [app/globals.css:57-67](file://app/globals.css#L57-L67)

## Dependency Analysis
Dependencies between core files:
- app/layout.tsx depends on next/font to provide font variables and sets the html className.
- app/globals.css imports Tailwind and defines tokens, base styles, and utilities.
- postcss.config.mjs configures Tailwind processing.

```mermaid
graph TB
L["app/layout.tsx"] --> G["app/globals.css"]
P["postcss.config.mjs"] --> G
G --> U["UI Primitives<br/>Cards, Gauges, Animations"]
```

**Diagram sources**
- [app/layout.tsx:1-78](file://app/layout.tsx#L1-L78)
- [app/globals.css:1-270](file://app/globals.css#L1-L270)
- [postcss.config.mjs:1-5](file://postcss.config.mjs#L1-L5)

**Section sources**
- [app/layout.tsx:1-78](file://app/layout.tsx#L1-L78)
- [app/globals.css:1-270](file://app/globals.css#L1-L270)
- [postcss.config.mjs:1-5](file://postcss.config.mjs#L1-L5)

## Performance Considerations
- Prefer CSS variables over inline styles to reduce runtime overhead.
- Keep animation durations short and respect prefers-reduced-motion.
- Use Tailwind utilities where possible to minimize custom CSS duplication.
- Avoid heavy gradients or large box-shadows on frequently animated elements.

## Troubleshooting Guide
Common issues and resolutions:
- Fonts not loading: Ensure next/font variables are applied to the html element and that globals.css maps them to Tailwind theme variables.
- Colors inconsistent: Verify tokens are referenced via CSS variables rather than hardcoded hex values.
- Focus state missing: Confirm :focus-visible rules are present and not overridden.
- Scroll behavior unexpected: Check media queries for prefers-reduced-motion and ensure smooth scrolling is enabled only when appropriate.

**Section sources**
- [app/layout.tsx:70-76](file://app/layout.tsx#L70-L76)
- [app/globals.css:4-7](file://app/globals.css#L4-L7)
- [app/globals.css:57-67](file://app/globals.css#L57-L67)
- [app/globals.css:41-45](file://app/globals.css#L41-L45)

## Conclusion
TitanPulse’s design token system centers on a small, well-scoped set of CSS custom properties that define the institutional dark terminal aesthetic. Typography is standardized through Inter and JetBrains Mono, with clear mapping to Tailwind theme variables. The base layer enforces consistent defaults, while reusable primitives apply tokens uniformly across cards, gauges, and animations. Following the provided guidelines ensures maintainability and visual consistency.

## Appendices

### Guidelines for Adding New Tokens
- Define semantic tokens under :root in globals.css.
- Group related tokens logically (e.g., canvas, surfaces, borders, accents, text).
- Reference tokens via CSS variables in components; avoid hardcoding values.
- Update base layer defaults if the token affects global behavior.
- Add documentation comments describing purpose and usage.
- Validate contrast and accessibility for new colors.
- Test animations and interactions with reduced motion preferences.

**Section sources**
- [app/globals.css:10-27](file://app/globals.css#L10-L27)
- [app/globals.css:29-68](file://app/globals.css#L29-L68)