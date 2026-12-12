# Data Models & Types

<cite>
**Referenced Files in This Document**
- [types.ts](file://lib/types.ts)
- [001_initial_schema.sql](file://supabase/migrations/001_initial_schema.sql)
- [initialData.ts](file://lib/initialData.ts)
- [route.ts](file://app/api/stream/launches/route.ts)
- [FounderVault.tsx](file://components/FounderVault.tsx)
- [supabase.ts](file://lib/supabase.ts)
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
This document provides comprehensive data model documentation for TitanPulse’s TypeScript interfaces and PostgreSQL schema. It focuses on the client-side models CeoLaunch, StartupValuation, VaultItem, and ExecutiveTickerItem, and maps them to the database entities defined in the initial migration. It also explains validation rules, business constraints, transformation patterns between client types and database rows, and strategies for migrations and versioning.

## Project Structure
TitanPulse is a Next.js application with:
- Client-side type definitions in lib/types.ts
- Initial database schema and security policies in supabase/migrations/001_initial_schema.sql
- Sample data and ticker payloads in lib/initialData.ts
- A Server-Sent Events (SSE) stream endpoint in app/api/stream/launches/route.ts
- A local-first Founder Vault UI component in components/FounderVault.tsx
- Supabase client configuration in lib/supabase.ts

```mermaid
graph TB
subgraph "Client"
TYPES["lib/types.ts"]
INITIAL["lib/initialData.ts"]
VAULT_UI["components/FounderVault.tsx"]
end
subgraph "Server"
STREAM["app/api/stream/launches/route.ts"]
SUPABASE_CFG["lib/supabase.ts"]
end
subgraph "Database"
SCHEMA["supabase/migrations/001_initial_schema.sql"]
end
TYPES --> STREAM
INITIAL --> STREAM
VAULT_UI --> TYPES
STREAM --> SCHEMA
SUPABASE_CFG --> SCHEMA
```

**Diagram sources**
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [initialData.ts:1-287](file://lib/initialData.ts#L1-L287)
- [route.ts:1-226](file://app/api/stream/launches/route.ts#L1-L226)
- [001_initial_schema.sql:1-92](file://supabase/migrations/001_initial_schema.sql#L1-L92)
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)

**Section sources**
- [README.md:79-113](file://README.md#L79-L113)

## Core Components
This section documents the primary TypeScript interfaces and their intended usage.

### KeySpec
A simple key-value pair used to describe technical or market specs within CEO launch cards.

- Fields:
  - label: string
  - value: string

**Section sources**
- [types.ts:1-4](file://lib/types.ts#L1-L4)

### CeoLaunch
Represents a breaking executive product announcement or technology drop.

- Fields:
  - id: string
  - executive_name: string
  - company_name: string
  - headline: string
  - breakthrough_summary: string
  - key_specs: KeySpec[]
  - market_impact: string
  - source_url: string
  - is_breaking: boolean
  - published_at: string
  - created_at: string
  - avatar_url?: string
  - verified_source?: string
  - read_time_seconds?: number

Validation and business logic constraints:
- Required fields: id, executive_name, company_name, headline, breakthrough_summary, key_specs, market_impact, source_url, is_breaking, published_at, created_at.
- Optional fields: avatar_url, verified_source, read_time_seconds.
- Business rules:
  - is_breaking indicates high-priority wire drops; typically true for live events.
  - published_at and created_at are ISO timestamps; published_at may be updated when content becomes public.
  - key_specs must be an array of label/value pairs describing technical highlights.
  - source_url should point to a verifiable source; verified_source can provide context about ingestion.

Example creation pattern:
- Use INITIAL_CEO_LAUNCHES as reference for structure and field population.
- For SSE injection, use POST /api/stream/launches to add new entries into the server-side ring buffer.

**Section sources**
- [types.ts:6-21](file://lib/types.ts#L6-L21)
- [initialData.ts:3-109](file://lib/initialData.ts#L3-L109)
- [route.ts:193-224](file://app/api/stream/launches/route.ts#L193-L224)

### FounderProfile and TacticalPlaybook
Supporting structures embedded within StartupValuation.

- FounderProfile:
  - founder_name: string
  - age_bracket: string
  - background: string
  - alma_mater?: string
  - prior_role?: string

- TacticalPlaybook:
  - early_wedge: string
  - tech_stack: string[]
  - burn_rate_runway: string
  - unit_economics: string
  - growth_loop: string

Validation and business logic constraints:
- All fields are required except optional alma_mater and prior_role in FounderProfile.
- TacticalPlaybook fields are descriptive and free-form but should follow consistent formatting conventions (e.g., metrics units).

**Section sources**
- [types.ts:23-37](file://lib/types.ts#L23-L37)

### StartupValuation
Captures startup deal flow, valuation, and founder/playbook details.

- Fields:
  - id: string
  - startup_name: string
  - sector: string
  - region: 'India' | 'Global' | 'Hybrid'
  - city_hub?: string
  - stage: string
  - valuation_usd: number
  - amount_raised_usd: number
  - implied_multiple?: string
  - lead_investors: string[]
  - founder_profile: FounderProfile
  - tactical_playbook?: TacticalPlaybook
  - updated_at: string

Validation and business logic constraints:
- Required fields: id, startup_name, sector, region, stage, valuation_usd, amount_raised_usd, lead_investors, founder_profile, updated_at.
- Optional fields: city_hub, implied_multiple, tactical_playbook.
- Business rules:
  - region must be one of India, Global, Hybrid.
  - valuation_usd and amount_raised_usd are numeric; ensure non-negative values.
  - lead_investors should be a non-empty array for deal transparency.
  - updated_at reflects the last modification timestamp.

Example creation pattern:
- Use INITIAL_STARTUP_VALUATIONS as reference for structure and field population.

**Section sources**
- [types.ts:39-53](file://lib/types.ts#L39-L53)
- [initialData.ts:111-274](file://lib/initialData.ts#L111-L274)

### VaultItem
Represents a user-saved intelligence item in the Founder Vault.

- Fields:
  - id: string
  - user_id: string
  - entity_type: 'launch' | 'valuation' | 'playbook'
  - entity_id: string
  - folder_name: 'Pitch Deck Comps' | 'AI Tech Stack' | 'Product Ideas' | 'Executive Briefings' | 'General'
  - title: string
  - subtitle: string
  - notes?: string
  - metadata?: Record<string, any>
  - created_at: string

Validation and business logic constraints:
- Required fields: id, user_id, entity_type, entity_id, folder_name, title, subtitle, created_at.
- Optional fields: notes, metadata.
- Business rules:
  - entity_type must match one of launch, valuation, playbook.
  - folder_name must be one of the predefined folders.
  - metadata is flexible but should remain serializable JSON.
  - user_id enforces per-user isolation at the application layer; RLS policies enforce it at the database layer.

Example manipulation pattern:
- The Founder Vault UI allows adding, filtering by folder, copying text, deleting items, and exporting to Markdown/JSON.

**Section sources**
- [types.ts:55-66](file://lib/types.ts#L55-L66)
- [FounderVault.tsx:54-58](file://components/FounderVault.tsx#L54-L58)
- [FounderVault.tsx:207-270](file://components/FounderVault.tsx#L207-L270)

### ExecutiveTickerItem
Represents a single ticker entry shown in the executive marquee.

- Fields:
  - id: string
  - type: 'token_cost' | 'india_deal' | 'ceo_status' | 'macro_alert'
  - label: string
  - value: string
  - delta?: string
  - is_positive?: boolean

Validation and business logic constraints:
- Required fields: id, type, label, value.
- Optional fields: delta, is_positive.
- Business rules:
  - type categorizes the ticker; consumers render accordingly.
  - delta conveys change or status; is_positive indicates directionality for color coding.

Example usage:
- EXECUTIVE_TICKER_DATA provides sample entries for token costs, India deals, CEO statuses, and macro alerts.

**Section sources**
- [types.ts:68-75](file://lib/types.ts#L68-L75)
- [initialData.ts:276-285](file://lib/initialData.ts#L276-L285)

## Architecture Overview
The data architecture connects client-side models to a PostgreSQL-backed database via Supabase, with an SSE stream serving real-time CEO launches.

```mermaid
sequenceDiagram
participant Client as "Next.js App"
participant Stream as "/api/stream/launches"
participant DB as "Supabase PostgreSQL"
participant VaultUI as "FounderVault.tsx"
Client->>Stream : GET SSE
Stream-->>Client : INITIAL_STATE + BREAKING_DROP
Client->>DB : Read ceo_launches (RLS enabled)
Client->>DB : Read startup_valuations (RLS enabled)
VaultUI->>DB : CRUD founder_vault (RLS enforced)
```

**Diagram sources**
- [route.ts:11-191](file://app/api/stream/launches/route.ts#L11-L191)
- [001_initial_schema.sql:73-90](file://supabase/migrations/001_initial_schema.sql#L73-L90)

## Detailed Component Analysis

### Database Schema
The initial migration defines three core tables: ceo_launches, startup_valuations, and founder_vault.

#### ceo_launches
Purpose: Store breaking CEO announcements and product launches.

- Columns:
  - id: UUID PK
  - executive_name: TEXT NOT NULL
  - company_name: TEXT NOT NULL
  - headline: TEXT NOT NULL
  - breakthrough_summary: TEXT NOT NULL
  - key_specs: JSONB DEFAULT []
  - market_impact: TEXT
  - source_url: TEXT NOT NULL
  - is_breaking: BOOLEAN DEFAULT false
  - published_at: TIMESTAMPTZ NOT NULL DEFAULT now()
  - created_at: TIMESTAMPTZ NOT NULL DEFAULT now()

Indexes:
- idx_ceo_launches_published_at ON published_at DESC
- idx_ceo_launches_is_breaking ON is_breaking WHERE is_breaking = true
- idx_ceo_launches_executive ON executive_name
- idx_ceo_launches_company ON company_name

Security:
- Row Level Security enabled
- Public read policy for SELECT

Realtime:
- Included in supabase_realtime publication

Mapping to CeoLaunch:
- Direct mapping from TypeScript interface to table columns.
- key_specs maps to JSONB array.
- Timestamps map to TIMESTAMPTZ.

**Section sources**
- [001_initial_schema.sql:11-23](file://supabase/migrations/001_initial_schema.sql#L11-L23)
- [001_initial_schema.sql:55-59](file://supabase/migrations/001_initial_schema.sql#L55-L59)
- [001_initial_schema.sql:74-80](file://supabase/migrations/001_initial_schema.sql#L74-L80)
- [001_initial_schema.sql:88-90](file://supabase/migrations/001_initial_schema.sql#L88-L90)

#### startup_valuations
Purpose: Track startup valuations, deal flow, and founder/playbook information.

- Columns:
  - id: UUID PK
  - startup_name: TEXT NOT NULL
  - sector: TEXT NOT NULL
  - region: TEXT NOT NULL CHECK ('India', 'Global', 'Hybrid')
  - stage: TEXT NOT NULL
  - valuation_usd: NUMERIC
  - amount_raised_usd: NUMERIC
  - lead_investors: TEXT[]
  - founder_profile: JSONB DEFAULT '{}'
  - tactical_playbook: TEXT
  - updated_at: TIMESTAMPTZ NOT NULL DEFAULT now()

Indexes:
- idx_startup_valuations_region ON region
- idx_startup_valuations_stage ON stage
- idx_startup_valuations_sector ON sector
- idx_startup_valuations_val ON valuation_usd DESC NULLS LAST
- idx_startup_valuations_updated ON updated_at DESC

Security:
- Row Level Security enabled
- Public read policy for SELECT

Realtime:
- Included in supabase_realtime publication

Mapping to StartupValuation:
- Region constraint enforced at DB level matches TypeScript union type.
- lead_investors maps to TEXT[].
- founder_profile maps to JSONB object.
- tactical_playbook stored as TEXT in DB; consider JSONB if structured queries are needed later.

**Section sources**
- [001_initial_schema.sql:26-38](file://supabase/migrations/001_initial_schema.sql#L26-L38)
- [001_initial_schema.sql:61-66](file://supabase/migrations/001_initial_schema.sql#L61-L66)
- [001_initial_schema.sql:75-80](file://supabase/migrations/001_initial_schema.sql#L75-L80)
- [001_initial_schema.sql:88-90](file://supabase/migrations/001_initial_schema.sql#L88-L90)

#### founder_vault
Purpose: User-owned saved intelligence items with strict isolation.

- Columns:
  - id: UUID PK
  - user_id: UUID NOT NULL
  - entity_type: TEXT NOT NULL CHECK ('launch', 'valuation', 'playbook')
  - entity_id: UUID NOT NULL
  - folder_name: TEXT DEFAULT 'Inbox'
  - notes: TEXT
  - created_at: TIMESTAMPTZ NOT NULL DEFAULT now()

Indexes:
- idx_founder_vault_user_id ON user_id
- idx_founder_vault_entity ON (entity_type, entity_id)
- idx_founder_vault_folder ON (user_id, folder_name)

Security:
- Row Level Security enabled
- Policies restrict SELECT/INSERT/UPDATE/DELETE to auth.uid() = user_id

Mapping to VaultItem:
- entity_type and folder_name are constrained at DB level.
- Notes and metadata are flexible; metadata is not persisted in this schema (client-only).
- user_id ensures per-user isolation.

Note: The TypeScript VaultItem includes additional fields like title, subtitle, notes, metadata, and created_at that are not fully represented in the current DB schema. The UI uses these fields locally; persistence requires schema alignment.

**Section sources**
- [001_initial_schema.sql:41-49](file://supabase/migrations/001_initial_schema.sql#L41-L49)
- [001_initial_schema.sql:68-71](file://supabase/migrations/001_initial_schema.sql#L68-L71)
- [001_initial_schema.sql:82-86](file://supabase/migrations/001_initial_schema.sql#L82-L86)
- [types.ts:55-66](file://lib/types.ts#L55-L66)

### Data Transformation Patterns
Client-to-database transformations:

- CeoLaunch:
  - Map directly to ceo_launches columns.
  - Ensure key_specs is serialized to JSONB.
  - Validate timestamps and URLs before insertion.

- StartupValuation:
  - Map region to allowed enum-like values.
  - Serialize lead_investors to TEXT[].
  - Serialize founder_profile to JSONB.
  - tactical_playbook currently stored as TEXT; consider JSONB if querying nested fields.

- VaultItem:
  - Persist only fields present in founder_vault schema (id, user_id, entity_type, entity_id, folder_name, notes, created_at).
  - Title and subtitle are UI-only unless added to schema.
  - Metadata is client-only unless extended to JSONB column.

Examples:
- Creation:
  - Use INITIAL_CEO_LAUNCHES and INITIAL_STARTUP_VALUATIONS as templates.
  - For VaultItem, construct minimal row matching DB schema and enrich locally for UI.

- Validation:
  - Enforce region and entity_type constraints at both client and DB layers.
  - Validate numeric fields (valuation_usd, amount_raised_usd) for positivity.

- Manipulation:
  - SSE stream injects new CeoLaunch entries into the server-side ring buffer and broadcasts BREAKING_DROP events.
  - Founder Vault UI filters by folder and supports export operations.

**Section sources**
- [initialData.ts:3-274](file://lib/initialData.ts#L3-L274)
- [route.ts:11-191](file://app/api/stream/launches/route.ts#L11-L191)
- [FounderVault.tsx:54-58](file://components/FounderVault.tsx#L54-L58)

### Real-Time Data Flow
The SSE endpoint streams initial state and periodic breaking drops.

```mermaid
sequenceDiagram
participant Client as "Client"
participant API as "/api/stream/launches"
participant Buffer as "dynamicLaunches"
Client->>API : GET
API-->>Client : INITIAL_STATE { launches }
loop Every 10 seconds
API->>Buffer : Pop next simulated drop
API-->>Client : BREAKING_DROP { drop }
end
```

**Diagram sources**
- [route.ts:11-191](file://app/api/stream/launches/route.ts#L11-L191)

**Section sources**
- [route.ts:11-191](file://app/api/stream/launches/route.ts#L11-L191)

## Dependency Analysis
TypeScript interfaces define the contract for client-side data handling and UI rendering. The database schema enforces structural integrity and access control.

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
class VaultItem {
+string id
+string user_id
+string entity_type
+string entity_id
+string folder_name
+string title
+string subtitle
+string notes
+Record~string,any~ metadata
+string created_at
}
class ExecutiveTickerItem {
+string id
+string type
+string label
+string value
+string delta
+boolean is_positive
}
CeoLaunch --> KeySpec : "uses"
StartupValuation --> FounderProfile : "contains"
StartupValuation --> TacticalPlaybook : "contains"
```

**Diagram sources**
- [types.ts:1-77](file://lib/types.ts#L1-L77)

**Section sources**
- [types.ts:1-77](file://lib/types.ts#L1-L77)

## Performance Considerations
- Indexes:
  - ceo_launches: published_at DESC, is_breaking partial index, executive_name, company_name.
  - startup_valuations: region, stage, sector, valuation_usd DESC, updated_at DESC.
  - founder_vault: user_id, composite (entity_type, entity_id), composite (user_id, folder_name).
- Realtime:
  - ceo_launches and startup_valuations are included in supabase_realtime publication for live updates.
- SSE:
  - Server-side ring buffer caps dynamicLaunches to 50 entries to prevent unbounded memory growth.
- JSONB:
  - key_specs and founder_profile leverage JSONB for flexible storage; query performance depends on indexing strategy.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:

- Missing Supabase configuration:
  - Ensure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set.
  - The client initialization checks environment variables and logs warnings if invalid.

- RLS policy violations:
  - founder_vault operations require auth.uid() = user_id; verify authentication state and user_id correctness.

- Schema mismatches:
  - VaultItem has fields not persisted in founder_vault (title, subtitle, metadata); align schema or treat these as client-only.

- SSE connection issues:
  - Verify Content-Type and Cache-Control headers; ensure client handles HEARTBEAT and BREAKING_DROP messages.

**Section sources**
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)
- [001_initial_schema.sql:82-86](file://supabase/migrations/001_initial_schema.sql#L82-L86)
- [route.ts:183-190](file://app/api/stream/launches/route.ts#L183-L190)

## Conclusion
TitanPulse’s data models combine strict TypeScript contracts with a robust PostgreSQL schema and security policies. The client-side interfaces define clear validation rules and business constraints, while the database enforces integrity through constraints, indexes, and RLS. Real-time capabilities are provided via SSE for CEO launches, and the Founder Vault offers local-first storage with optional Supabase integration. Migrations and versioning should account for evolving schemas, especially where client-only fields exist and need alignment with persistent storage.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Data Migration Strategies and Versioning
- Incremental migrations:
  - Add new columns or tables in separate migration files; preserve backward compatibility.
- Field deprecation:
  - Mark deprecated fields as nullable and migrate data gradually; remove in future versions after clients stop using them.
- Enum-like constraints:
  - Keep DB CHECK constraints aligned with TypeScript union types (region, entity_type).
- JSONB evolution:
  - When transitioning from TEXT to JSONB (e.g., tactical_playbook), provide migration scripts to parse and restructure existing data.
- Backfills:
  - For schema changes affecting existing records, run backfill jobs to populate new fields or normalize data.

[No sources needed since this section provides general guidance]