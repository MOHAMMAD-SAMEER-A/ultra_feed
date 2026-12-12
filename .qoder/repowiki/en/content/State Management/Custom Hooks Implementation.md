# Custom Hooks Implementation

<cite>
**Referenced Files in This Document**
- [useVault.ts](file://lib/useVault.ts)
- [hooks.ts](file://lib/hooks.ts)
- [supabase.ts](file://lib/supabase.ts)
- [types.ts](file://lib/types.ts)
- [FounderVault.tsx](file://components/FounderVault.tsx)
- [HeroLaunchpad.tsx](file://components/HeroLaunchpad.tsx)
- [route.ts](file://app/api/stream/launches/route.ts)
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
This document explains TitanPulse’s custom hooks implementation with a focus on the `useVault` hook. It covers state initialization, local storage persistence, Supabase synchronization patterns, and the public API surface including `addItem`, `removeItem`, `updateItem` (via toggle semantics), and related utilities. It also documents connection management patterns used elsewhere in the application, including Server-Sent Events (SSE) for real-time data updates, and provides practical guidance for implementing similar custom hooks, error handling strategies, performance optimizations, common pitfalls, and debugging approaches.

## Project Structure
TitanPulse organizes client-side logic under `lib/` and UI components under `components/`. The vault feature is implemented as:
- A React hook (`lib/useVault.ts`) that owns vault state, persistence, and optional remote sync.
- A drawer component (`components/FounderVault.tsx`) that consumes the hook and exposes user actions.
- Shared types (`lib/types.ts`) defining the shape of vault items and other domain models.
- A lightweight utility hooks module (`lib/hooks.ts`) providing reusable primitives like relative time ticking and scroll locking.
- A Supabase client wrapper (`lib/supabase.ts`) that conditionally initializes the client based on environment configuration.
- An SSE route (`app/api/stream/launches/route.ts`) demonstrating real-time event streaming patterns used elsewhere in the app.

```mermaid
graph TB
subgraph "Client"
UI_FounderVault["FounderVault.tsx"]
UI_HeroLaunchpad["HeroLaunchpad.tsx"]
Hook_useVault["useVault.ts"]
Hook_hooks["hooks.ts"]
Types_types["types.ts"]
Client_supabase["supabase.ts"]
end
subgraph "Server"
SSE_route["stream/launches/route.ts"]
end
UI_FounderVault --> Hook_useVault
UI_HeroLaunchpad --> Hook_hooks
Hook_useVault --> Types_types
Hook_useVault --> Client_supabase
UI_FounderVault --> Types_types
UI_HeroLaunchpad --> Types_types
SSE_route --> UI_FounderVault
```

**Diagram sources**
- [useVault.ts:1-233](file://lib/useVault.ts#L1-L233)
- [hooks.ts:1-36](file://lib/hooks.ts#L1-L36)
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [FounderVault.tsx:1-285](file://components/FounderVault.tsx#L1-L285)
- [HeroLaunchpad.tsx:1-346](file://components/HeroLaunchpad.tsx#L1-L346)
- [route.ts:1-226](file://app/api/stream/launches/route.ts#L1-L226)

**Section sources**
- [useVault.ts:1-233](file://lib/useVault.ts#L1-L233)
- [hooks.ts:1-36](file://lib/hooks.ts#L1-L36)
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [FounderVault.tsx:1-285](file://components/FounderVault.tsx#L1-L285)
- [HeroLaunchpad.tsx:1-346](file://components/HeroLaunchpad.tsx#L1-L346)
- [route.ts:1-226](file://app/api/stream/launches/route.ts#L1-L226)

## Core Components
- `useVault`: A client-only React hook that manages a local-first vault of saved intelligence items. It persists to `localStorage`, optionally attempts Supabase sync, and exposes methods for adding, removing, toggling bookmarks, exporting, and printing.
- `hooks.ts`: Utility hooks such as `useRelativeNow` for live timestamps and `useLockBodyScroll` for modal/drawer UX.
- `supabase.ts`: Conditional Supabase client initialization guarded by environment variables.
- `types.ts`: Domain interfaces including `VaultItem`, `CeoLaunch`, and others consumed by both hooks and components.
- `FounderVault.tsx`: Drawer UI consuming `useVault` and integrating with clipboard, export, and print features.
- `HeroLaunchpad.tsx`: Example consumer of bookmarking flows and relative time utilities.
- `route.ts`: SSE endpoint demonstrating server-driven real-time events and heartbeat patterns.

**Section sources**
- [useVault.ts:43-230](file://lib/useVault.ts#L43-L230)
- [hooks.ts:5-35](file://lib/hooks.ts#L5-L35)
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)
- [types.ts:55-66](file://lib/types.ts#L55-L66)
- [FounderVault.tsx:21-37](file://components/FounderVault.tsx#L21-L37)
- [HeroLaunchpad.tsx:18-36](file://components/HeroLaunchpad.tsx#L18-L36)
- [route.ts:11-191](file://app/api/stream/launches/route.ts#L11-L191)

## Architecture Overview
The vault architecture follows a local-first pattern:
- On mount, the hook loads from `localStorage`; if absent, it seeds default items and persists them.
- If Supabase is configured, it performs a background fetch but does not replace local state; local remains source of truth.
- Mutations update local state and persist immediately; Supabase writes are attempted asynchronously without blocking UI.
- Export utilities generate downloadable JSON or Markdown dossiers.

```mermaid
sequenceDiagram
participant UI as "FounderVault.tsx"
participant Hook as "useVault.ts"
participant LS as "localStorage"
participant SB as "Supabase Client"
UI->>Hook : initialize()
Hook->>LS : read("titanpulse_founder_vault_v1")
alt LocalStorage has data
LS-->>Hook : items
Hook->>UI : setItems(items)
else No data
Hook->>LS : write(DEFAULT_ITEMS)
Hook->>UI : setItems(DEFAULT_ITEMS)
end
UI->>Hook : addItem(payload)
Hook->>Hook : create newItem with id/user_id/timestamp
Hook->>LS : write(updatedItems)
Hook->>SB : insert([item]) (fire-and-forget)
SB-->>Hook : success/error (ignored)
Hook-->>UI : return newItem
```

**Diagram sources**
- [useVault.ts:49-76](file://lib/useVault.ts#L49-L76)
- [useVault.ts:88-116](file://lib/useVault.ts#L88-L116)
- [supabase.ts:15-28](file://lib/supabase.ts#L15-L28)

**Section sources**
- [useVault.ts:49-76](file://lib/useVault.ts#L49-L76)
- [useVault.ts:88-116](file://lib/useVault.ts#L88-L116)
- [supabase.ts:15-28](file://lib/supabase.ts#L15-L28)

## Detailed Component Analysis

### useVault Hook
Responsibilities:
- State initialization from `localStorage` or defaults.
- Local persistence via `saveToStorage`.
- Optional Supabase sync on add.
- Public API: `addItem`, `removeItem`, `isBookmarked`, `toggleBookmark`, `exportAsJSON`, `exportAsMarkdown`, `printBriefing`, plus UI state (`isOpen`, `selectedFolder`).

Key behaviors:
- Local-first: all mutations update local state immediately.
- Background Supabase reads do not overwrite local state.
- Add operation generates a temporary id and sets a placeholder user_id; Supabase insert omits some fields intentionally.

Public API summary:
- `addItem(item)`: Accepts an object omitting `id`, `created_at`, and `user_id`. Returns the newly created item.
- `removeItem(id)`: Removes an item by id and persists changes.
- `toggleBookmark(entityId, entityType, title, subtitle, folderName?, metadata?)`: Adds or removes a bookmark depending on existing state; returns `'added' | 'removed'`.
- `isBookmarked(entityId)`: Boolean check for existing bookmark.
- `exportAsJSON()` / `exportAsMarkdown()`: Trigger downloads of vault contents.
- `printBriefing()`: Invokes browser print.

Error handling:
- LocalStorage operations are wrapped in try/catch; errors are logged and do not crash the UI.
- Supabase calls are fire-and-forget; errors are swallowed to keep UI responsive.

Performance considerations:
- `useCallback` memoizes handlers to avoid unnecessary re-renders.
- Local persistence is synchronous after state update.
- Supabase operations are non-blocking.

```mermaid
flowchart TD
Start(["useVault Mount"]) --> LoadLocal["Load from localStorage"]
LoadLocal --> HasData{"Has stored data?"}
HasData --> |Yes| SetItems["setItems(stored)"]
HasData --> |No| SeedDefaults["Seed DEFAULT_ITEMS<br/>and persist"]
SeedDefaults --> SetDefaultItems["setItems(DEFAULT_ITEMS)"]
SetItems --> CheckSupabase["If Supabase configured<br/>fetch remote items (background)"]
SetDefaultItems --> CheckSupabase
CheckSupabase --> Ready(["Ready"])
Ready --> AddItem["addItem(payload)"]
AddItem --> CreateNew["Create new item with id/user_id/timestamp"]
CreateNew --> UpdateLocal["Update local state + persist"]
UpdateLocal --> TrySync["Try Supabase insert (fire-and-forget)"]
TrySync --> ReturnNew["Return newItem"]
Ready --> RemoveItem["removeItem(id)"]
RemoveItem --> FilterItems["Filter out item"]
FilterItems --> PersistRemove["Persist updated list"]
PersistRemove --> Done(["Done"])
```

**Diagram sources**
- [useVault.ts:49-76](file://lib/useVault.ts#L49-L76)
- [useVault.ts:88-116](file://lib/useVault.ts#L88-L116)
- [useVault.ts:118-125](file://lib/useVault.ts#L118-L125)

**Section sources**
- [useVault.ts:43-230](file://lib/useVault.ts#L43-L230)

### Vault Item Data Model
The vault stores structured records representing saved intelligence items.

```mermaid
classDiagram
class VaultItem {
+string id
+string user_id
+string entity_type
+string entity_id
+string folder_name
+string title
+string subtitle
+string notes
+Record~string, any~ metadata
+string created_at
}
```

**Diagram sources**
- [types.ts:55-66](file://lib/types.ts#L55-L66)

**Section sources**
- [types.ts:55-66](file://lib/types.ts#L55-L66)

### Supabase Connection Management
The Supabase client is initialized only when environment variables provide a valid URL and anon key. A guard flag indicates whether the client is configured.

Behavior:
- `isSupabaseConfigured` evaluates environment variables and basic sanity checks.
- If configured, a Supabase client is created with session persistence and token refresh enabled.
- Errors during client creation are caught and logged.

Usage in `useVault`:
- Remote reads are attempted in the background on mount.
- Writes are attempted on add, but failures are ignored to preserve local-first UX.

```mermaid
flowchart TD
EnvCheck["Read NEXT_PUBLIC_SUPABASE_URL & ANON_KEY"] --> Validate{"Valid URL & Key?"}
Validate --> |Yes| InitClient["createClient(url, key, options)"]
Validate --> |No| SkipClient["client = null"]
InitClient --> Exported["Export supabase + isSupabaseConfigured"]
SkipClient --> Exported
```

**Diagram sources**
- [supabase.ts:3-28](file://lib/supabase.ts#L3-L28)

**Section sources**
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)

### Real-Time SSE Event Handling Pattern
Although not directly used by `useVault`, the application demonstrates SSE patterns in the server route:
- Initial state payload sent on connection.
- Heartbeat messages at regular intervals.
- Periodic “breaking drop” events with stable IDs to prevent duplicates.
- Proper cleanup on client disconnect.

```mermaid
sequenceDiagram
participant Client as "Browser"
participant SSE as "route.ts GET"
Client->>SSE : Connect to /api/stream/launches
SSE-->>Client : INITIAL_STATE payload
loop Every 10 seconds
SSE-->>Client : HEARTBEAT
alt Every 3rd tick and pool available
SSE-->>Client : BREAKING_DROP (unique id)
end
end
Client->>SSE : Disconnect
SSE-->>SSE : Cleanup interval and close stream
```

**Diagram sources**
- [route.ts:14-191](file://app/api/stream/launches/route.ts#L14-L191)

**Section sources**
- [route.ts:11-191](file://app/api/stream/launches/route.ts#L11-L191)

### UI Integration Examples
- `FounderVault.tsx` consumes `useVault` to render the drawer, handle copy-to-clipboard, remove items, and trigger exports/printing. It also uses `useRelativeNow` for live timestamps and `useLockBodyScroll` for drawer UX.
- `HeroLaunchpad.tsx` shows how to integrate bookmarking into content cards using callbacks and relative time formatting.

Practical usage patterns:
- Pass `vault` instance from `useVault` into components.
- Use `toggleBookmark` to switch between add/remove states.
- Render counts and filtered lists based on `items` and `selectedFolder`.

**Section sources**
- [FounderVault.tsx:21-37](file://components/FounderVault.tsx#L21-L37)
- [HeroLaunchpad.tsx:18-36](file://components/HeroLaunchpad.tsx#L18-L36)

## Dependency Analysis
- `useVault` depends on:
  - React hooks (`useState`, `useEffect`, `useCallback`)
  - `VaultItem` type from `types.ts`
  - Supabase client from `supabase.ts`
- `FounderVault.tsx` depends on:
  - `useVault`
  - `VaultItem` type
  - `useRelativeNow`, `useLockBodyScroll` from `hooks.ts`
  - Formatting utilities from `format.ts`
- `HeroLaunchpad.tsx` depends on:
  - `CeoLaunch`, `StartupValuation` types
  - `useRelativeNow`
  - Formatting utilities

```mermaid
graph LR
useVault["useVault.ts"] --> types_ts["types.ts"]
useVault --> supabase_ts["supabase.ts"]
FounderVault["FounderVault.tsx"] --> useVault
FounderVault --> hooks_ts["hooks.ts"]
HeroLaunchpad["HeroLaunchpad.tsx"] --> hooks_ts
HeroLaunchpad --> types_ts
```

**Diagram sources**
- [useVault.ts:1-6](file://lib/useVault.ts#L1-L6)
- [FounderVault.tsx:1-20](file://components/FounderVault.tsx#L1-L20)
- [HeroLaunchpad.tsx:1-16](file://components/HeroLaunchpad.tsx#L1-L16)
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)
- [hooks.ts:1-36](file://lib/hooks.ts#L1-L36)

**Section sources**
- [useVault.ts:1-6](file://lib/useVault.ts#L1-L6)
- [FounderVault.tsx:1-20](file://components/FounderVault.tsx#L1-L20)
- [HeroLaunchpad.tsx:1-16](file://components/HeroLaunchpad.tsx#L1-L16)
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)
- [hooks.ts:1-36](file://lib/hooks.ts#L1-L36)

## Performance Considerations
- Prefer local-first state updates to avoid network latency on user actions.
- Memoize expensive callbacks with `useCallback` to reduce child re-renders.
- Avoid heavy computations inside render paths; offload to effects or worker threads where appropriate.
- For real-time streams, deduplicate incoming events by stable IDs to prevent redundant renders.
- Debounce frequent UI interactions (e.g., search/filter) to limit re-renders.
- Keep localStorage payloads small; consider chunking or pagination for large datasets.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- LocalStorage quota exceeded:
  - Symptom: Persistence fails silently; items may not survive reload.
  - Resolution: Monitor size, compress metadata, or migrate to IndexedDB for larger datasets.
- Supabase not configured:
  - Symptom: Remote sync never occurs.
  - Resolution: Ensure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set and valid.
- Hydration mismatch with timestamps:
  - Symptom: Initial server render differs from client render.
  - Resolution: Use `useRelativeNow` to defer live time until mounted.
- SSE connection drops:
  - Symptom: Missing events or stale feed.
  - Resolution: Implement reconnect logic, heartbeat monitoring, and idempotent event processing.

Debugging tips:
- Log mutation flows in `useVault` to verify local-first behavior.
- Inspect localStorage keys and values during development.
- Use browser DevTools Network tab to validate SSE events and heartbeats.
- Wrap external calls (Supabase, clipboard) in try/catch and log errors.

**Section sources**
- [useVault.ts:78-86](file://lib/useVault.ts#L78-L86)
- [hooks.ts:5-20](file://lib/hooks.ts#L5-L20)
- [route.ts:137-191](file://app/api/stream/launches/route.ts#L137-L191)

## Conclusion
TitanPulse’s `useVault` hook exemplifies a robust local-first architecture with optional cloud sync, clear public APIs, and resilient error handling. By combining immediate local persistence, asynchronous remote operations, and well-defined types, it delivers a responsive user experience while remaining extensible. The SSE route demonstrates best practices for real-time event streaming, which can be adapted across the application for live updates. Following the patterns outlined here will help you implement reliable custom hooks, manage connections effectively, and maintain high performance and usability.

[No sources needed since this section summarizes without analyzing specific files]