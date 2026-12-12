# Cloud Synchronization Patterns

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [supabase.ts](file://lib/supabase.ts)
- [001_initial_schema.sql](file://supabase/migrations/001_initial_schema.sql)
- [types.ts](file://lib/types.ts)
- [useVault.ts](file://lib/useVault.ts)
- [route.ts (launches SSE)](file://app/api/stream/launches/route.ts)
- [route.ts (teardown)](file://app/api/teardown/route.ts)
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
This document explains TitanPulse’s cloud synchronization patterns with Supabase, focusing on how the application bridges local storage and the cloud database for the Founder Vault feature. It covers:
- Sync architecture: local-first design with optional Supabase persistence
- Conflict resolution strategy: local-first writes with best-effort background sync
- Bidirectional synchronization: current state and recommended enhancements
- Supabase client configuration and authentication integration
- Database schema mapping to TypeScript types
- Sync triggers, optimistic updates, and rollback mechanisms
- Implementing sync-aware components and handling network failures
- Security considerations, data privacy, and performance optimization for large datasets
- Troubleshooting common sync issues and monitoring sync status

## Project Structure
TitanPulse is a Next.js 15 App Router application with:
- API routes for real-time streaming and AI teardown generation
- A local-first vault hook that optionally persists to Supabase
- Supabase migration defining tables, indexes, Row Level Security policies, and Realtime publication
- Strict TypeScript interfaces describing domain models

```mermaid
graph TB
subgraph "Next.js App"
UI["Components<br/>FounderVault, IntelligenceGrid, HeroLaunchpad"]
Hooks["Hooks<br/>useVault, useRelativeNow"]
Types["Types<br/>CeoLaunch, StartupValuation, VaultItem"]
SSE["API Route<br/>/api/stream/launches"]
Teardown["API Route<br/>/api/teardown"]
end
subgraph "Supabase"
DB["PostgreSQL Tables<br/>ceo_launches, startup_valuations, founder_vault"]
RLS["Row Level Security Policies"]
RT["Realtime Publication"]
end
UI --> Hooks
Hooks --> Types
Hooks --> |"Optional Supabase calls"| DB
UI --> SSE
UI --> Teardown
SSE --> |"Simulated live wire"| UI
DB --> RT
```

**Diagram sources**
- [README.md:79-113](file://README.md#L79-L113)
- [001_initial_schema.sql:10-49](file://supabase/migrations/001_initial_schema.sql#L10-L49)
- [route.ts (launches SSE):11-191](file://app/api/stream/launches/route.ts#L11-L191)

**Section sources**
- [README.md:79-113](file://README.md#L79-L113)

## Core Components
- Supabase client initialization and configuration guard
- Founder Vault hook implementing local-first sync with optional Supabase persistence
- Database schema with indexes, RLS policies, and Realtime publication
- TypeScript type definitions aligned with database entities
- Real-time launch stream via Server-Sent Events (SSE)
- AI teardown route with fallback logic

Key responsibilities:
- `lib/supabase.ts`: Creates and exports a Supabase client only when environment variables are valid; enables session persistence and token refresh.
- `lib/useVault.ts`: Manages local-first vault state, optimistic updates, and background Supabase insertions.
- `supabase/migrations/001_initial_schema.sql`: Defines core tables, indexes, RLS policies, and Realtime publication.
- `lib/types.ts`: Strongly typed domain models used across the app.
- `app/api/stream/launches/route.ts`: Streams simulated breaking launches to clients.
- `app/api/teardown/route.ts`: Summarizes executive announcements using an LLM or deterministic fallback.

**Section sources**
- [supabase.ts:1-28](file://lib/supabase.ts#L1-L28)
- [useVault.ts:43-231](file://lib/useVault.ts#L43-L231)
- [001_initial_schema.sql:10-90](file://supabase/migrations/001_initial_schema.sql#L10-L90)
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [route.ts (launches SSE):11-191](file://app/api/stream/launches/route.ts#L11-L191)
- [route.ts (teardown):11-79](file://app/api/teardown/route.ts#L11-L79)

## Architecture Overview
The sync architecture follows a local-first pattern:
- Local storage (`localStorage`) is the source of truth for immediate UI responsiveness.
- Supabase operations run in the background when configured.
- Writes are optimistic: UI updates immediately, then attempts to persist to Supabase.
- Reads initially load from local storage; remote fetch can be integrated later for richer features.

```mermaid
sequenceDiagram
participant UI as "UI Components"
participant Hook as "useVault"
participant LS as "localStorage"
participant SB as "Supabase Client"
participant DB as "Supabase Database"
UI->>Hook : toggleBookmark(...)
Hook->>LS : optimistic update items
Hook->>SB : insert founder_vault row (background)
SB-->>DB : INSERT
DB-->>SB : success/error
Note over Hook,DB : Errors are swallowed; local state remains authoritative
```

**Diagram sources**
- [useVault.ts:88-116](file://lib/useVault.ts#L88-L116)
- [supabase.ts:15-26](file://lib/supabase.ts#L15-L26)
- [001_initial_schema.sql:40-49](file://supabase/migrations/001_initial_schema.sql#L40-L49)

## Detailed Component Analysis

### Supabase Client Configuration and Authentication Integration
- The client is created only if both URL and anon key are present, start with HTTP(S), and do not contain placeholder values.
- Session persistence and automatic token refresh are enabled.
- If initialization fails, it logs a warning and leaves the client null.

```mermaid
flowchart TD
Start(["Initialize Supabase"]) --> CheckEnv["Check NEXT_PUBLIC_SUPABASE_URL and KEY"]
CheckEnv --> Valid{"Valid?"}
Valid --> |No| NoClient["Export null client"]
Valid --> |Yes| CreateClient["createClient(url, key, {auth})"]
CreateClient --> TryInit{"Init success?"}
TryInit --> |No| Warn["console.warn error"]
TryInit --> |Yes| ExportClient["Export supabase client"]
```

**Diagram sources**
- [supabase.ts:3-28](file://lib/supabase.ts#L3-L28)

**Section sources**
- [supabase.ts:1-28](file://lib/supabase.ts#L1-L28)

### Database Schema Mapping
The schema defines three primary entities:
- `ceo_launches`: Breaking CEO product launches and market impact metadata.
- `startup_valuations`: Startup deal flow, valuation metrics, and founder profiles.
- `founder_vault`: User-saved intelligence entries with folder organization and notes.

TypeScript interfaces align closely with these tables:
- `CeoLaunch` maps to `ceo_launches`.
- `StartupValuation` maps to `startup_valuations`.
- `VaultItem` maps to `founder_vault`, with additional UI fields like title/subtitle/metadata.

```mermaid
erDiagram
CEO_LAUNCHES {
uuid id PK
text executive_name
text company_name
text headline
text breakthrough_summary
jsonb key_specs
text market_impact
text source_url
boolean is_breaking
timestamptz published_at
timestamptz created_at
}
STARTUP_VALUATIONS {
uuid id PK
text startup_name
text sector
text region
text stage
numeric valuation_usd
numeric amount_raised_usd
text[] lead_investors
jsonb founder_profile
text tactical_playbook
timestamptz updated_at
}
FOUNDER_VAULT {
uuid id PK
uuid user_id
text entity_type
uuid entity_id
text folder_name
text notes
timestamptz created_at
}
```

**Diagram sources**
- [001_initial_schema.sql:10-49](file://supabase/migrations/001_initial_schema.sql#L10-L49)
- [types.ts:6-66](file://lib/types.ts#L6-L66)

**Section sources**
- [001_initial_schema.sql:10-49](file://supabase/migrations/001_initial_schema.sql#L10-L49)
- [types.ts:1-77](file://lib/types.ts#L1-L77)

### Sync Triggers, Optimistic Updates, and Rollback Mechanisms
- Add item trigger: When a user bookmarks content, the hook immediately updates local state and localStorage, then attempts a background Supabase insert.
- Optimistic updates: UI reflects changes instantly without waiting for network confirmation.
- Rollback mechanism: Currently, errors from Supabase inserts are swallowed; there is no explicit retry or rollback. Local state remains authoritative.

```mermaid
flowchart TD
A["User action: bookmark/unbookmark"] --> B["Update local items array"]
B --> C["Persist to localStorage"]
C --> D{"Supabase configured?"}
D --> |Yes| E["Background insert to founder_vault"]
D --> |No| F["Skip cloud sync"]
E --> G{"Insert success?"}
G --> |Yes| H["No-op"]
G --> |No| I["Swallow error; keep local state"]
```

**Diagram sources**
- [useVault.ts:88-116](file://lib/useVault.ts#L88-L116)

**Section sources**
- [useVault.ts:43-116](file://lib/useVault.ts#L43-L116)

### Bidirectional Synchronization Strategy
Current implementation:
- Unidirectional: Local writes propagate to Supabase in the background.
- Remote reads are attempted but not merged into local state.

Recommended bidirectional approach:
- Subscribe to Realtime changes on `founder_vault` to receive server-side updates.
- Maintain a conflict-resolution policy:
  - Timestamp-based merge: prefer newer `updated_at` or `created_at`.
  - Field-level merge: preserve user notes and metadata unless explicitly overwritten.
  - Operation queue: queue local mutations during offline periods and reconcile upon reconnection.
- Introduce a sync status indicator per item: pending, synced, failed.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Local as "Local State"
participant Supabase as "Supabase"
participant Realtime as "Realtime Channel"
Client->>Local : mutate items
Local->>Supabase : enqueue mutation
Supabase-->>Realtime : publish change
Realtime-->>Client : delta update
Client->>Local : reconcile with conflict resolution
```

[No sources needed since this diagram shows conceptual workflow, not actual code structure]

### Implementing Sync-Aware Components
To implement sync-aware components:
- Use the `useVault` hook to access items and actions.
- Display sync status based on whether Supabase is configured and whether background operations have completed.
- Provide user feedback for failed syncs and allow manual retry.

Example integration points:
- Bookmark toggles in cards should call `toggleBookmark` and reflect immediate UI changes.
- Vault drawer lists should filter by folder and show export options.

**Section sources**
- [useVault.ts:127-161](file://lib/useVault.ts#L127-L161)
- [useVault.ts:163-213](file://lib/useVault.ts#L163-L213)

### Handling Network Failures Gracefully
Current behavior:
- Background Supabase inserts catch and swallow errors.
- No retry logic or exponential backoff is implemented.

Recommended improvements:
- Track operation status per mutation (pending, syncing, synced, failed).
- Implement retries with exponential backoff and jitter.
- Persist pending operations to a durable queue (e.g., IndexedDB) to survive page reloads.
- Surface user-visible errors with actionable messages and retry buttons.

**Section sources**
- [useVault.ts:101-111](file://lib/useVault.ts#L101-L111)

### Security Considerations and Data Privacy
- Row Level Security (RLS) enforces user isolation for `founder_vault`:
  - Read, insert, update, delete policies restrict access to the authenticated user’s rows.
- Public read policies allow unauthenticated access to `ceo_launches` and `startup_valuations`.
- Environment variables for Supabase URL and anon key must be managed securely; avoid committing secrets.

Recommendations:
- Validate and sanitize inputs before inserting into Supabase.
- Enforce least privilege for service roles if backend operations require them.
- Audit sensitive metadata stored in JSONB fields.

**Section sources**
- [001_initial_schema.sql:73-86](file://supabase/migrations/001_initial_schema.sql#L73-L86)

### Performance Optimization for Large Datasets
- Indexes are defined for frequently queried columns:
  - `ceo_launches`: published_at, is_breaking, executive_name, company_name.
  - `startup_valuations`: region, stage, sector, valuation_usd, updated_at.
  - `founder_vault`: user_id, entity_type+entity_id, user_id+folder_name.
- Pagination and cursor-based loading should be used for large lists.
- Debounce frequent writes and batch mutations where possible.
- Avoid unnecessary re-renders by memoizing derived data in components.

**Section sources**
- [001_initial_schema.sql:51-71](file://supabase/migrations/001_initial_schema.sql#L51-L71)

## Dependency Analysis
The following diagram illustrates dependencies between core modules:

```mermaid
graph LR
Types["lib/types.ts"] --> UseVault["lib/useVault.ts"]
Supabase["lib/supabase.ts"] --> UseVault
UseVault --> DB["Supabase DB"]
SSE["app/api/stream/launches/route.ts"] --> UI["Components"]
Teardown["app/api/teardown/route.ts"] --> UI
```

**Diagram sources**
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [useVault.ts:1-233](file://lib/useVault.ts#L1-L233)
- [supabase.ts:1-28](file://lib/supabase.ts#L1-L28)
- [route.ts (launches SSE):11-191](file://app/api/stream/launches/route.ts#L11-L191)
- [route.ts (teardown):11-79](file://app/api/teardown/route.ts#L11-L79)

**Section sources**
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [useVault.ts:1-233](file://lib/useVault.ts#L1-L233)
- [supabase.ts:1-28](file://lib/supabase.ts#L1-L28)
- [route.ts (launches SSE):11-191](file://app/api/stream/launches/route.ts#L11-L191)
- [route.ts (teardown):11-79](file://app/api/teardown/route.ts#L11-L79)

## Performance Considerations
- Prefer local-first reads to minimize latency.
- Batch Supabase writes when possible to reduce network overhead.
- Use pagination and virtualization for large lists.
- Debounce user interactions that trigger writes.
- Monitor Realtime subscription costs and limit channels to necessary tables.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common sync issues and resolutions:
- Supabase client not initialized:
  - Ensure environment variables are set correctly and non-placeholder.
  - Verify URL starts with HTTP(S) and does not include placeholder strings.
- Background inserts failing silently:
  - Inspect browser console for warnings.
  - Add logging around Supabase operations to capture errors.
- RLS policy violations:
  - Confirm user is authenticated and policies match expected user_id.
- Realtime not receiving updates:
  - Verify table is included in Supabase Realtime publication.
  - Check network connectivity and firewall rules.

Monitoring sync status:
- Expose a sync status flag in the hook to indicate connection state and operation outcomes.
- Provide UI indicators for Live/Syncing/Reconnecting/Offline states.

**Section sources**
- [supabase.ts:3-11](file://lib/supabase.ts#L3-L11)
- [useVault.ts:101-111](file://lib/useVault.ts#L101-L111)
- [001_initial_schema.sql:73-90](file://supabase/migrations/001_initial_schema.sql#L73-L90)

## Conclusion
TitanPulse implements a robust local-first sync pattern with optional Supabase persistence for the Founder Vault. While the current design prioritizes responsiveness and offline capability, enhancing bidirectional synchronization, conflict resolution, and error handling will improve reliability and scalability. With proper security policies, indexing, and performance optimizations, the system can support large datasets and real-time collaboration while maintaining a smooth user experience.