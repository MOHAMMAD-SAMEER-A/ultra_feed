# State Management

<cite>
**Referenced Files in This Document**
- [useVault.ts](file://lib/useVault.ts)
- [hooks.ts](file://lib/hooks.ts)
- [FounderVault.tsx](file://components/FounderVault.tsx)
- [HeroLaunchpad.tsx](file://components/HeroLaunchpad.tsx)
- [route.ts](file://app/api/stream/launches/route.ts)
- [supabase.ts](file://lib/supabase.ts)
- [types.ts](file://lib/types.ts)
- [initialData.ts](file://lib/initialData.ts)
- [001_initial_schema.sql](file://supabase/migrations/001_initial_schema.sql)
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
This document explains TitanPulse’s state management architecture with a focus on:
- Custom React hooks pattern used across the application
- The `useVault` hook for founder vault functionality
- Local-first state strategy with optional Supabase synchronization
- SSE connection state management, real-time data updates, and component state coordination
- Examples of implementing custom hooks following established patterns and best practices for persistence and synchronization

TitanPulse separates concerns between UI components, domain-specific hooks, shared utilities, server-side streaming endpoints, and optional cloud storage. The result is a resilient, offline-capable interface that can optionally sync to Supabase when configured.

## Project Structure
The state-related code spans client hooks, UI components, API routes, types, initial data, and database schema:
- Client hooks: `lib/hooks.ts`, `lib/useVault.ts`
- UI components: `components/FounderVault.tsx`, `components/HeroLaunchpad.tsx`
- Real-time server endpoint: `app/api/stream/launches/route.ts`
- Optional cloud integration: `lib/supabase.ts`
- Shared types and seed data: `lib/types.ts`, `lib/initialData.ts`
- Database schema and policies: `supabase/migrations/001_initial_schema.sql`

```mermaid
graph TB
subgraph "Client"
HV["FounderVault.tsx"]
HL["HeroLaunchpad.tsx"]
UV["useVault.ts"]
HK["hooks.ts"]
end
subgraph "Server"
SSE["stream/launches/route.ts"]
SUP["Supabase (optional)"]
end
subgraph "Shared"
T["types.ts"]
D["initialData.ts"]
SCHEMA["001_initial_schema.sql"]
end
HV --> UV
HL --> HK
UV --> SUP
SSE --> D
SSE --> T
HV --> T
HL --> T
SUP --- SCHEMA
```

**Diagram sources**
- [FounderVault.tsx:1-285](file://components/FounderVault.tsx#L1-L285)
- [HeroLaunchpad.tsx:1-346](file://components/HeroLaunchpad.tsx#L1-L346)
- [useVault.ts:1-233](file://lib/useVault.ts#L1-L233)
- [hooks.ts:1-36](file://lib/hooks.ts#L1-L36)
- [route.ts:1-226](file://app/api/stream/launches/route.ts#L1-L226)
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [initialData.ts:1-287](file://lib/initialData.ts#L1-L287)
- [001_initial_schema.sql:1-92](file://supabase/migrations/001_initial_schema.sql#L1-L92)

**Section sources**
- [useVault.ts:1-233](file://lib/useVault.ts#L1-L233)
- [hooks.ts:1-36](file://lib/hooks.ts#L1-L36)
- [FounderVault.tsx:1-285](file://components/FounderVault.tsx#L1-L285)
- [HeroLaunchpad.tsx:1-346](file://components/HeroLaunchpad.tsx#L1-L346)
- [route.ts:1-226](file://app/api/stream/launches/route.ts#L1-L226)
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [initialData.ts:1-287](file://lib/initialData.ts#L1-L287)
- [001_initial_schema.sql:1-92](file://supabase/migrations/001_initial_schema.sql#L1-L92)

## Core Components
- `useVault`: A local-first hook managing founder vault items persisted to `localStorage`, with optional background Supabase reads and writes. It exposes add/remove/toggle bookmark, export/print helpers, and UI state like drawer open/close and folder filter.
- `hooks.ts`: Shared utility hooks including `useRelativeNow` for live relative timestamps and `useLockBodyScroll` for modal/drawer scroll locking.
- `FounderVault.tsx`: Drawer UI consuming `useVault`, providing filtering, copy-to-clipboard, deletion, and export actions.
- `HeroLaunchpad.tsx`: Presentation component for featured CEO launches and startup valuations; integrates bookmarking callbacks into the vault workflow.
- `route.ts`: Server-side SSE endpoint emitting an initial state payload, periodic heartbeats, and simulated breaking drops.
- `supabase.ts`: Conditional Supabase client initialization based on environment variables.
- `types.ts`: Domain models for launches, valuations, vault items, and ticker items.
- `initialData.ts`: Seed data for CEO launches and valuations used by the SSE route and components.
- `001_initial_schema.sql`: Database schema, indexes, RLS policies, and realtime publication configuration.

**Section sources**
- [useVault.ts:43-231](file://lib/useVault.ts#L43-L231)
- [hooks.ts:10-35](file://lib/hooks.ts#L10-L35)
- [FounderVault.tsx:25-285](file://components/FounderVault.tsx#L25-L285)
- [HeroLaunchpad.tsx:18-346](file://components/HeroLaunchpad.tsx#L18-L346)
- [route.ts:11-191](file://app/api/stream/launches/route.ts#L11-L191)
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)
- [types.ts:55-66](file://lib/types.ts#L55-L66)
- [initialData.ts:3-109](file://lib/initialData.ts#L3-L109)
- [001_initial_schema.sql:40-49](file://supabase/migrations/001_initial_schema.sql#L40-L49)

## Architecture Overview
TitanPulse uses a layered approach:
- UI layer: Components render state and trigger actions via hooks or props.
- Hook layer: Encapsulates state logic, persistence, and optional network calls.
- Server layer: Provides real-time data through SSE and supports manual injection of new items.
- Storage layer: Local-first with `localStorage`; optional Supabase sync when configured.

```mermaid
sequenceDiagram
participant UI as "UI Components"
participant Vault as "useVault"
participant LS as "localStorage"
participant SB as "Supabase (optional)"
participant SSE as "SSE Route"
UI->>Vault : toggleBookmark(...)
Vault->>LS : saveToStorage(newItems)
alt Supabase configured
Vault->>SB : insert founder_vault item
SB-->>Vault : async result (ignored)
end
SSE-->>UI : INITIAL_STATE + BREAKING_DROP + HEARTBEAT
```

**Diagram sources**
- [useVault.ts:88-116](file://lib/useVault.ts#L88-L116)
- [route.ts:14-191](file://app/api/stream/launches/route.ts#L14-L191)
- [supabase.ts:15-28](file://lib/supabase.ts#L15-L28)

**Section sources**
- [useVault.ts:43-231](file://lib/useVault.ts#L43-L231)
- [route.ts:11-191](file://app/api/stream/launches/route.ts#L11-L191)
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)

## Detailed Component Analysis

### useVault Hook: Local-First Founder Vault
Responsibilities:
- Initialize vault items from `localStorage` or default seed data
- Persist changes to `localStorage` immediately
- Optionally read remote items from Supabase in background without replacing local state
- Provide CRUD operations and convenience toggles for bookmarking
- Export vault contents as JSON or Markdown and support printing

Key behaviors:
- Local-first: Local storage is always updated first; Supabase writes are fire-and-forget
- Offline support: UI remains functional without network connectivity
- Conflict handling: No automatic conflict resolution; local state remains authoritative; remote fetch does not overwrite local items
- Performance: Uses `useCallback` for stable function references and minimal re-renders

```mermaid
flowchart TD
Start(["useVault init"]) --> LoadLocal["Load from localStorage"]
LoadLocal --> HasLocal{"Has stored items?"}
HasLocal --> |Yes| UseLocal["Use stored items"]
HasLocal --> |No| UseDefault["Use DEFAULT_ITEMS"]
UseLocal --> SetLoaded["Set isLoaded = true"]
UseDefault --> SaveDefault["Save defaults to localStorage"]
SaveDefault --> SetLoaded
SetLoaded --> CheckSupa{"Supabase configured?"}
CheckSupa --> |Yes| FetchRemote["Fetch remote founder_vault rows"]
CheckSupa --> |No| End(["Ready"])
FetchRemote --> RemoteResult{"Remote available?"}
RemoteResult --> |Yes| KeepLocal["Keep local as source of truth"]
RemoteResult --> |No| End
KeepLocal --> End
```

**Diagram sources**
- [useVault.ts:49-76](file://lib/useVault.ts#L49-L76)

Add/remove/bookmark flow:
```mermaid
flowchart TD
Action["User action (add/remove/toggle)"] --> UpdateLocal["Update local items array"]
UpdateLocal --> Persist["saveToStorage() -> localStorage"]
Persist --> SyncCheck{"Supabase configured?"}
SyncCheck --> |Yes| AsyncWrite["Async write to founder_vault"]
SyncCheck --> |No| Done(["Done"])
AsyncWrite --> Done
```

**Diagram sources**
- [useVault.ts:78-116](file://lib/useVault.ts#L78-L116)

Export/print flow:
```mermaid
flowchart TD
Export["exportAsJSON/exportAsMarkdown/printBriefing"] --> Generate["Generate payload/markdown"]
Generate --> Download["Create anchor and trigger download"]
Download --> Cleanup["Remove anchor element"]
Cleanup --> Done(["Done"])
```

**Diagram sources**
- [useVault.ts:164-213](file://lib/useVault.ts#L164-L213)

Best practices demonstrated:
- Stable callback functions via `useCallback`
- Defensive error handling around storage and network calls
- Clear separation of local persistence and optional remote sync
- Exposing both data and UI state (`isOpen`, `selectedFolder`) for component control

**Section sources**
- [useVault.ts:43-231](file://lib/useVault.ts#L43-L231)

### Shared Hooks Pattern: Relative Time and Scroll Lock
- `useRelativeNow(intervalMs)`: Returns a ticking timestamp after mount to avoid hydration mismatch while keeping relative time labels live.
- `useLockBodyScroll(locked)`: Locks body scroll when a dialog/drawer is open and restores previous overflow state on cleanup.

Usage examples:
- `FounderVault.tsx` uses `useLockBodyScroll(isOpen)` to prevent background scrolling while the drawer is open.
- Both `FounderVault.tsx` and `HeroLaunchpad.tsx` use `useRelativeNow` to display relative timestamps consistently.

```mermaid
classDiagram
class Hooks {
+useRelativeNow(intervalMs) number | null
+useLockBodyScroll(locked) void
}
```

**Diagram sources**
- [hooks.ts:10-35](file://lib/hooks.ts#L10-L35)

**Section sources**
- [hooks.ts:1-36](file://lib/hooks.ts#L1-36)
- [FounderVault.tsx:40-52](file://components/FounderVault.tsx#L40-L52)
- [HeroLaunchpad.tsx:38-45](file://components/HeroLaunchpad.tsx#L38-L45)

### SSE Connection State Management and Real-Time Updates
The SSE endpoint:
- Emits an initial state payload containing current launches
- Periodically emits heartbeats and simulated breaking drops
- Supports manual injection of new drops via POST

Client-side coordination:
- Consumers should connect to `/api/stream/launches`, parse event payloads, and update their own state
- Deduplicate incoming drops by id to avoid duplicates
- Treat heartbeats as liveness signals and reconnect if needed

```mermaid
sequenceDiagram
participant Client as "Client App"
participant SSE as "SSE Route"
participant Buffer as "In-memory Launches"
Client->>SSE : GET /api/stream/launches
SSE-->>Client : INITIAL_STATE {launches}
loop Every ~10s
SSE-->>Client : HEARTBEAT {timestamp, activeConnections}
opt Every 3rd tick
SSE-->>Client : BREAKING_DROP {drop}
end
end
Client->>Buffer : Merge drop by id (dedupe)
```

**Diagram sources**
- [route.ts:14-191](file://app/api/stream/launches/route.ts#L14-L191)

Manual injection:
```mermaid
sequenceDiagram
participant Admin as "Admin Tool"
participant SSE as "SSE Route"
participant Buffer as "In-memory Launches"
Admin->>SSE : POST /api/stream/launches {payload}
SSE->>Buffer : unshift(newLaunch), cap at 50
SSE-->>Admin : {success, launch}
```

**Diagram sources**
- [route.ts:194-224](file://app/api/stream/launches/route.ts#L194-L224)

**Section sources**
- [route.ts:11-226](file://app/api/stream/launches/route.ts#L11-L226)

### Component State Coordination: HeroLaunchpad and FounderVault
- `HeroLaunchpad.tsx` receives bookmark callbacks and boolean flags indicating whether items are already saved. It delegates persistence to parent state managed by `useVault`.
- `FounderVault.tsx` consumes `useVault` directly to manage drawer visibility, folder filtering, and item operations.

Integration points:
- Bookmark buttons call provided handlers which ultimately invoke `useVault.toggleBookmark`
- Relative timestamps are rendered using `useRelativeNow`
- Drawer UX includes keyboard handling (ESC to close) and body scroll lock

```mermaid
sequenceDiagram
participant HL as "HeroLaunchpad"
participant Parent as "Parent Component"
participant UV as "useVault"
participant FV as "FounderVault"
HL->>Parent : onBookmarkLaunch(featuredLaunch)
Parent->>UV : toggleBookmark(entityId, entityType, title, subtitle, folderName, metadata)
UV-->>Parent : 'added' | 'removed'
Parent->>FV : pass vault state (items, isOpen, etc.)
FV->>UV : removeItem(id) / exportAsJSON() / exportAsMarkdown()
```

**Diagram sources**
- [HeroLaunchpad.tsx:105-116](file://components/HeroLaunchpad.tsx#L105-L116)
- [useVault.ts:136-161](file://lib/useVault.ts#L136-L161)
- [FounderVault.tsx:25-37](file://components/FounderVault.tsx#L25-L37)

**Section sources**
- [HeroLaunchpad.tsx:18-346](file://components/HeroLaunchpad.tsx#L18-L346)
- [FounderVault.tsx:1-285](file://components/FounderVault.tsx#L1-L285)
- [useVault.ts:136-161](file://lib/useVault.ts#L136-L161)

### Data Models and Schema Alignment
- `VaultItem` defines the shape of saved intelligence entries, including entity type, folder name, notes, and metadata.
- The Supabase schema defines the `founder_vault` table with user isolation via RLS policies and indexes for efficient queries.
- Types ensure consistent contracts between client components and server payloads.

```mermaid
erDiagram
VAULT_ITEM {
string id PK
string user_id
enum entity_type
string entity_id
string folder_name
string title
string subtitle
text notes
json metadata
timestamp created_at
}
FOUNDERS_VAULT_TABLE {
uuid id PK
uuid user_id FK
text entity_type
uuid entity_id
text folder_name
text notes
timestamptz created_at
}
VAULT_ITEM ||--o{ FOUNDERS_VAULT_TABLE : "maps to"
```

**Diagram sources**
- [types.ts:55-66](file://lib/types.ts#L55-L66)
- [001_initial_schema.sql:40-49](file://supabase/migrations/001_initial_schema.sql#L40-L49)

**Section sources**
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [001_initial_schema.sql:40-49](file://supabase/migrations/001_initial_schema.sql#L40-L49)

## Dependency Analysis
- `useVault` depends on:
  - `types.ts` for `VaultItem`
  - `supabase.ts` for optional remote sync
  - `localStorage` for persistence
- `FounderVault.tsx` depends on:
  - `useVault` for state and actions
  - `hooks.ts` for relative time and scroll lock
  - `types.ts` for `VaultItem`
- `HeroLaunchpad.tsx` depends on:
  - `hooks.ts` for relative time
  - `types.ts` for `CeoLaunch` and `StartupValuation`
- `route.ts` depends on:
  - `initialData.ts` for seed launches
  - `types.ts` for `CeoLaunch`
- `supabase.ts` conditionally creates a client based on environment variables.

```mermaid
graph LR
UV["useVault.ts"] --> T["types.ts"]
UV --> SB["supabase.ts"]
FV["FounderVault.tsx"] --> UV
FV --> HK["hooks.ts"]
HL["HeroLaunchpad.tsx"] --> HK
HL --> T
SSE["route.ts"] --> ID["initialData.ts"]
SSE --> T
```

**Diagram sources**
- [useVault.ts:1-6](file://lib/useVault.ts#L1-L6)
- [FounderVault.tsx:1-19](file://components/FounderVault.tsx#L1-L19)
- [HeroLaunchpad.tsx:1-16](file://components/HeroLaunchpad.tsx#L1-L16)
- [route.ts:1-3](file://app/api/stream/launches/route.ts#L1-L3)
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)

**Section sources**
- [useVault.ts:1-6](file://lib/useVault.ts#L1-L6)
- [FounderVault.tsx:1-19](file://components/FounderVault.tsx#L1-L19)
- [HeroLaunchpad.tsx:1-16](file://components/HeroLaunchpad.tsx#L1-L16)
- [route.ts:1-3](file://app/api/stream/launches/route.ts#L1-L3)
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)

## Performance Considerations
- Local-first persistence avoids unnecessary network calls and ensures instant UI updates.
- Background Supabase reads do not block rendering; they run asynchronously and do not replace local state.
- Fire-and-forget writes to Supabase reduce latency on user actions.
- SSE heartbeats provide lightweight liveness checks; deduplication by id prevents redundant processing.
- In-memory ring buffer caps at 50 items to bound memory usage.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Supabase not initialized:
  - Ensure environment variables `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set correctly.
  - Verify URL starts with http and is not a placeholder.
- Local storage errors:
  - If `localStorage.setItem` fails, the hook catches and logs errors; fallback behavior preserves app stability.
- SSE disconnections:
  - Implement client-side reconnection logic on heartbeat failures or abort events.
  - Re-send last known cursor or sequence if backend supports it.
- Duplicate drops:
  - Deduplicate incoming SSE drops by id before updating state.
- Hydration mismatches:
  - Use `useRelativeNow` to delay live timers until after mount to avoid SSR/client differences.

**Section sources**
- [supabase.ts:3-11](file://lib/supabase.ts#L3-L11)
- [useVault.ts:78-86](file://lib/useVault.ts#L78-L86)
- [route.ts:171-179](file://app/api/stream/launches/route.ts#L171-L179)
- [hooks.ts:10-20](file://lib/hooks.ts#L10-L20)

## Conclusion
TitanPulse’s state management combines a robust local-first pattern with optional cloud synchronization and real-time updates. The `useVault` hook encapsulates persistence, UI state, and optional Supabase interactions, while shared hooks standardize common behaviors like relative time and scroll locking. The SSE endpoint delivers live data with predictable payloads, enabling clients to maintain consistent state and handle disconnections gracefully. Following these patterns ensures reliable offline support, clear separation of concerns, and scalable integration points for future enhancements.

[No sources needed since this section summarizes without analyzing specific files]