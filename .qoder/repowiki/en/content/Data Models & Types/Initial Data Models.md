# Initial Data Models

<cite>
**Referenced Files in This Document**
- [initialData.ts](file://lib/initialData.ts)
- [types.ts](file://lib/types.ts)
- [001_initial_schema.sql](file://supabase/migrations/001_initial_schema.sql)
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

## Introduction
This document explains TitanPulse’s initial data models and seed data structures, focusing on the `initialData` module that provides sample data for development and testing. It documents how the application transforms between model representations, how seed data is structured and validated through TypeScript interfaces, and how it integrates into the application state. It also covers data seeding strategies, mock data generation patterns, and environment-specific configuration considerations.

TitanPulse is a production-grade executive intelligence terminal that tracks breaking CEO product launches, startup valuations, and tactical growth teardowns. The initial data layer supplies realistic, high-signal sample records so the UI can render immediately without requiring live backend data.

**Section sources**
- [README.md:1-10](file://README.md#L1-L10)
- [README.md:100-113](file://README.md#L100-L113)

## Project Structure
The initial data and type definitions are centralized under `lib`:
- `lib/types.ts` defines strict TypeScript interfaces for domain entities.
- `lib/initialData.ts` exports arrays of sample records typed against those interfaces.
- `supabase/migrations/001_initial_schema.sql` defines the persistent schema used when Supabase is enabled.

```mermaid
graph TB
subgraph "lib"
types_ts["types.ts"]
initial_data_ts["initialData.ts"]
end
subgraph "supabase/migrations"
schema_sql["001_initial_schema.sql"]
end
components["components/*"] --> initial_data_ts
app_page["app/page.tsx"] --> initial_data_ts
initial_data_ts --> types_ts
schema_sql -.-> app_api_routes["app/api/* routes"]
```

**Diagram sources**
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [initialData.ts:1-287](file://lib/initialData.ts#L1-L287)
- [001_initial_schema.sql:1-92](file://supabase/migrations/001_initial_schema.sql#L1-L92)

**Section sources**
- [README.md:100-113](file://README.md#L100-L113)

## Core Components
TitanPulse’s initial data layer centers around three primary datasets:
- CEO Launches: Breaking product announcements from top executives.
- Startup Valuations: Funding rounds, implied multiples, founder profiles, and tactical playbooks.
- Executive Ticker Items: Short-lived telemetry entries such as token costs, deal updates, CEO status, and macro alerts.

These datasets are exported from `initialData.ts` and strongly typed by `types.ts`. They provide the default state for UI components and can be replaced or extended with live data when Supabase is configured.

Key responsibilities:
- Provide deterministic, well-structured sample data for local development and tests.
- Enforce shape constraints via TypeScript interfaces.
- Offer a stable contract for components to consume without runtime validation overhead.

**Section sources**
- [initialData.ts:1-287](file://lib/initialData.ts#L1-L287)
- [types.ts:1-77](file://lib/types.ts#L1-L77)

## Architecture Overview
At runtime, the application can source its data from two places:
- Local seed data from `initialData.ts` (default).
- Live data from Supabase tables defined in the migration script.

```mermaid
sequenceDiagram
participant App as "Application State"
participant Seed as "initialData.ts"
participant Types as "types.ts"
participant DB as "Supabase Tables"
App->>Seed : Import INITIAL_CEO_LAUNCHES / INITIAL_STARTUP_VALUATIONS / EXECUTIVE_TICKER_DATA
Seed-->>App : Typed sample arrays
App->>Types : Validate shapes at compile time
Note over App,Types : TypeScript enforces contracts before runtime
App->>DB : Optional : fetch live data when Supabase is configured
DB-->>App : Real-time or cached records
App->>App : Merge or replace seed data with live data
```

**Diagram sources**
- [initialData.ts:1-287](file://lib/initialData.ts#L1-L287)
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [001_initial_schema.sql:10-38](file://supabase/migrations/001_initial_schema.sql#L10-L38)

## Detailed Component Analysis

### CeoLaunch Model and Seed Records
The `CeoLaunch` model represents a breaking CEO announcement with rich metadata:
- Identity and attribution: `id`, `executive_name`, `company_name`.
- Editorial content: `headline`, `breakthrough_summary`, `market_impact`.
- Structured specs: `key_specs` array of label-value pairs.
- Source provenance: `source_url`, `verified_source`.
- Temporal fields: `published_at`, `created_at`.
- Flags and UX hints: `is_breaking`, optional avatar and read time.

Seed records include multiple entries with varied timestamps and flags to exercise sorting, filtering, and highlighting logic in the UI.

```mermaid
classDiagram
class KeySpec {
+string label
+string value
}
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
CeoLaunch --> KeySpec : "contains"
```

**Diagram sources**
- [types.ts:1-21](file://lib/types.ts#L1-L21)
- [initialData.ts:3-109](file://lib/initialData.ts#L3-L109)

**Section sources**
- [types.ts:1-21](file://lib/types.ts#L1-L21)
- [initialData.ts:3-109](file://lib/initialData.ts#L3-L109)

### StartupValuation Model and Seed Records
The `StartupValuation` model captures funding and strategic details:
- Identity and classification: `id`, `startup_name`, `sector`, `region`, `city_hub`, `stage`.
- Financials: `valuation_usd`, `amount_raised_usd`, `implied_multiple`.
- Investor syndicate: `lead_investors`.
- Founder profile: nested object with background and credentials.
- Tactical playbook: optional structured strategy including wedge, tech stack, burn/runway, unit economics, and growth loop.
- Update timestamp: `updated_at`.

Seed records span India and Global ecosystems, providing diverse examples for dual-lens views and comparative analysis.

```mermaid
classDiagram
class FounderProfile {
+string founder_name
+string age_bracket
+string background
+string alma_mater
+string prior_role
}
class TacticalPlaybook {
+string early_wedge
+string[] tech_stack
+string burn_rate_runway
+string unit_economics
+string growth_loop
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
StartupValuation --> FounderProfile : "has"
StartupValuation --> TacticalPlaybook : "has"
```

**Diagram sources**
- [types.ts:23-53](file://lib/types.ts#L23-L53)
- [initialData.ts:111-274](file://lib/initialData.ts#L111-L274)

**Section sources**
- [types.ts:23-53](file://lib/types.ts#L23-L53)
- [initialData.ts:111-274](file://lib/initialData.ts#L111-L274)

### ExecutiveTickerItem Model and Seed Records
The `ExecutiveTickerItem` model represents short-lived telemetry entries:
- Identity: `id`.
- Category: `type` enum covering token cost, India deal, CEO status, and macro alert.
- Display fields: `label`, `value`, optional `delta`, and optional `is_positive`.

Seed records populate the marquee ticker and command palette search results with realistic signals.

```mermaid
classDiagram
class ExecutiveTickerItem {
+string id
+string type
+string label
+string value
+string delta
+boolean is_positive
}
```

**Diagram sources**
- [types.ts:68-75](file://lib/types.ts#L68-L75)
- [initialData.ts:276-285](file://lib/initialData.ts#L276-L285)

**Section sources**
- [types.ts:68-75](file://lib/types.ts#L68-L75)
- [initialData.ts:276-285](file://lib/initialData.ts#L276-L285)

### Data Transformation Patterns
TitanPulse uses TypeScript interfaces as the canonical contract between seed data and UI components. The transformation pattern is straightforward:
- Seed arrays are declared with literal objects matching the interface shapes.
- Components import these arrays directly, relying on compile-time checks rather than runtime validation.
- When integrating with Supabase, server-side code maps database rows to the same TypeScript interfaces, ensuring consistent consumption across local and live data paths.

```mermaid
flowchart TD
Start(["Import seed data"]) --> UseInterfaces["Use TypeScript interfaces for shape"]
UseInterfaces --> RenderUI["Render UI with typed data"]
RenderUI --> OptionalLive["Optional: Replace with live data from Supabase"]
OptionalLive --> MapRows["Map DB rows to interfaces"]
MapRows --> RenderUI
```

**Diagram sources**
- [initialData.ts:1-287](file://lib/initialData.ts#L1-L287)
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [001_initial_schema.sql:10-38](file://supabase/migrations/001_initial_schema.sql#L10-L38)

**Section sources**
- [initialData.ts:1-287](file://lib/initialData.ts#L1-L287)
- [types.ts:1-77](file://lib/types.ts#L1-L77)

### Validation Strategy
Validation is primarily enforced at compile time through TypeScript:
- Required fields are non-optional; optional fields use `?`.
- Enumerated values are represented as union types (e.g., `type` field in `ExecutiveTickerItem`).
- Region values are constrained to specific strings (`India`, `Global`, `Hybrid`).

Runtime validation is not implemented in the seed module; instead, the design assumes correct data entry and relies on type safety to prevent mismatches.

**Section sources**
- [types.ts:1-77](file://lib/types.ts#L1-L77)

### Integration Into Application State
Components import the seed arrays and bind them to local state or React context. Typical integration steps:
- Import `INITIAL_CEO_LAUNCHES`, `INITIAL_STARTUP_VALUATIONS`, and `EXECUTIVE_TICKER_DATA`.
- Initialize component state with these arrays.
- Optionally merge or replace with live data fetched from API routes or Supabase.

```mermaid
sequenceDiagram
participant Page as "Page Component"
participant Seed as "initialData.ts"
participant State as "Component State"
Page->>Seed : Import seed arrays
Seed-->>Page : Typed arrays
Page->>State : Initialize state with seed arrays
State-->>Page : Rendered UI using typed data
```

**Diagram sources**
- [initialData.ts:1-287](file://lib/initialData.ts#L1-L287)

**Section sources**
- [initialData.ts:1-287](file://lib/initialData.ts#L1-L287)

## Dependency Analysis
The seed module depends only on the type definitions. There are no runtime dependencies beyond standard JavaScript features.

```mermaid
graph LR
initialData_ts["initialData.ts"] --> types_ts["types.ts"]
```

**Diagram sources**
- [initialData.ts:1-2](file://lib/initialData.ts#L1-L2)
- [types.ts:1-77](file://lib/types.ts#L1-L77)

**Section sources**
- [initialData.ts:1-2](file://lib/initialData.ts#L1-L2)

## Performance Considerations
- Static seed arrays are lightweight and suitable for local development and small test suites.
- Avoid mutating large seed arrays frequently; prefer immutable updates in component state to minimize re-renders.
- When replacing seed data with live data, paginate or filter aggressively to reduce payload size.
- Keep timestamp computations simple; avoid heavy calculations during render.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Type errors after editing seed data: Ensure all required fields match the interface definitions. Add optional fields where appropriate.
- Missing images or links: Verify URLs in `avatar_url` and `source_url` are valid and accessible.
- Timestamp anomalies: Confirm ISO string formatting for `published_at`, `created_at`, and `updated_at`.
- Supabase integration gaps: If live data does not appear, verify environment variables and run the migration script.

Environment setup tips:
- For local-only mode, omit Supabase keys; the app runs with seed data.
- For live mode, set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` and apply the migration.

**Section sources**
- [README.md:136-142](file://README.md#L136-L142)
- [001_initial_schema.sql:1-92](file://supabase/migrations/001_initial_schema.sql#L1-L92)

## Conclusion
TitanPulse’s initial data layer provides a robust, type-safe foundation for development and testing. The `initialData` module exports well-structured sample datasets aligned with strict TypeScript interfaces, enabling immediate UI rendering and predictable behavior. When Supabase is configured, the same interfaces serve as the contract for mapping live database records, ensuring consistency across environments. By following the documented patterns for seeding, transforming, and validating data, teams can extend the system confidently while maintaining clarity and performance.

[No sources needed since this section summarizes without analyzing specific files]