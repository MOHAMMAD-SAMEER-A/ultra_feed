# State Management Patterns

<cite>
**Referenced Files in This Document**
- [useVault.ts](file://lib/useVault.ts)
- [hooks.ts](file://lib/hooks.ts)
- [types.ts](file://lib/types.ts)
- [supabase.ts](file://lib/supabase.ts)
- [FounderVault.tsx](file://components/FounderVault.tsx)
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
This document explains TitanPulse’s state management architecture, which combines multiple patterns:
- A custom hook-based local-first state engine for the Founder Vault with optional Supabase synchronization.
- Shared hooks for common UI behaviors such as relative timestamps and body scroll locking.
- Strict TypeScript types that enforce consistency across components and data layers.
- Clear separation between transient UI state, persistent user data, and server-synced data.

The goal is to make the system resilient offline, fast during frequent updates, and type-safe across the application.

## Project Structure
TitanPulse organizes state-related logic under lib and consumes it from components:
- lib/useVault.ts: Custom hook implementing local-first state, persistence, and optional sync.
- lib/hooks.ts: Shared UI hooks for relative time and scroll locking.
- lib/types.ts: Centralized TypeScript interfaces for domain models and vault items.
- lib/supabase.ts: Optional Supabase client initialization and configuration guard.
- components/FounderVault.tsx: UI layer consuming useVault and shared hooks.

```mermaid
graph TB
subgraph "UI Layer"
FV["FounderVault.tsx"]
end
subgraph "State Layer"
UV["useVault.ts"]
HK["hooks.ts"]
end
subgraph "Types"
TP["types.ts"]
end
subgraph "Optional Sync"
SB["supabase.ts"]
end
FV --> UV
FV --> HK
UV --> TP
UV --> SB
HK --> TP
```

**Diagram sources**
- [FounderVault.tsx:1-20](file://components/FounderVault.tsx#L1-L20)
- [useVault.ts:1-10](file://lib/useVault.ts#L1-L10)
- [hooks.ts:1-10](file://lib/hooks.ts#L1-L10)
- [types.ts:1-10](file://lib/types.ts#L1-L10)
- [supabase.ts:1-10](file://lib/supabase.ts#L1-L10)

**Section sources**
- [README.md:79-113](file://README.md#L79-L113)

## Core Components
- useVault: Implements a local-first state model for founder vault items, persists to localStorage, and optionally syncs to Supabase. It exposes actions like add/remove/toggle bookmark and export utilities.
- hooks: Provides reusable UI hooks for relative timestamps and body scroll locking.
- types: Defines strict interfaces for launches, valuations, playbooks, vault items, and ticker items.
- supabase: Conditionally initializes the Supabase client based on environment variables.

Key responsibilities:
- Local-first persistence ensures immediate UI responsiveness and offline availability.
- Optional server sync decouples network operations from core state mutations.
- Type safety prevents runtime mismatches across components and data flows.

**Section sources**
- [useVault.ts:43-231](file://lib/useVault.ts#L43-L231)
- [hooks.ts:5-35](file://lib/hooks.ts#L5-L35)
- [types.ts:55-66](file://lib/types.ts#L55-L66)
- [supabase.ts:3-28](file://lib/supabase.ts#L3-L28)

## Architecture Overview
TitanPulse uses a layered state architecture:
- UI state (transient): Drawer open/close, selected folder, clipboard feedback.
- Persistent user data (local-first): Vault items stored in localStorage; primary source of truth.
- Server-synced data (optional): Supabase table used for cross-device persistence when configured.

```mermaid
sequenceDiagram
participant UI as "FounderVault.tsx"
participant Hook as "useVault.ts"
participant LS as "localStorage"
participant SB as "Supabase Client"
UI->>Hook : toggleBookmark(entityId, entityType, title, subtitle, folderName, metadata)
Hook->>Hook : isBookmarked(entityId)
alt Not bookmarked
Hook->>LS : saveToStorage(newItems)
Hook->>SB : insert([item]) if configured
SB-->>Hook : async result (ignored)
Hook-->>UI : return 'added'
else Already bookmarked
Hook->>LS : saveToStorage(updatedItems)
Hook-->>UI : return 'removed'
end
```

**Diagram sources**
- [useVault.ts:127-161](file://lib/useVault.ts#L127-L161)
- [useVault.ts:78-86](file://lib/useVault.ts#L78-L86)
- [useVault.ts:101-111](file://lib/useVault.ts#L101-L111)
- [supabase.ts:6-28](file://lib/supabase.ts#L6-L28)

## Detailed Component Analysis

### useVault: Local-First State Engine
Responsibilities:
- Initialize state from localStorage or default seed data.
- Persist changes immediately to localStorage.
- Optionally fetch remote items and attempt background writes to Supabase.
- Provide typed CRUD-like operations and convenience helpers.

Initialization flow:
- On mount, read from localStorage; if absent, seed default items and persist them.
- If Supabase is configured, perform a background select query without replacing local state.

Update patterns:
- addItem generates a unique id, sets user_id and created_at, prepends to list, persists locally, and attempts an async insert to Supabase.
- removeItem filters by id and persists.
- toggleBookmark checks existence via isBookmarked and either adds or removes accordingly.

Cleanup procedures:
- No explicit cleanup is required beyond React’s standard unmount behavior.
- The hook does not set up timers or event listeners that need teardown.

Export utilities:
- exportAsJSON and exportAsMarkdown generate downloadable files from current state.
- printBriefing triggers browser printing.

```mermaid
flowchart TD
Start(["useVault init"]) --> ReadLS["Read localStorage"]
ReadLS --> HasData{"Has stored data?"}
HasData --> |Yes| SetItems["Set items from storage"]
HasData --> |No| Seed["Seed DEFAULT_ITEMS<br/>and persist to localStorage"]
SetItems --> CheckSupa["Check Supabase configured?"]
Seed --> CheckSupa
CheckSupa --> |Yes| FetchRemote["Background fetch from Supabase"]
CheckSupa --> |No| Ready["Ready"]
FetchRemote --> Ready
```

**Diagram sources**
- [useVault.ts:49-76](file://lib/useVault.ts#L49-L76)

**Section sources**
- [useVault.ts:43-231](file://lib/useVault.ts#L43-L231)

### Shared Hooks: Relative Time and Scroll Lock
- useRelativeNow: Returns a ticking timestamp after mount to render relative times consistently without hydration mismatch. Cleans up interval on unmount.
- useLockBodyScroll: Locks body scroll while a modal/drawer is open and restores previous overflow state on cleanup.

Usage examples:
- FounderVault uses useRelativeNow to display “Saved X ago” labels.
- FounderVault uses useLockBodyScroll(isOpen) to prevent background scrolling when the drawer is open.

```mermaid
sequenceDiagram
participant UI as "FounderVault.tsx"
participant HK as "hooks.ts"
UI->>HK : useRelativeNow(intervalMs=30000)
HK->>HK : useEffect(() => { setNow(Date.now()); timer = setInterval(...) })
HK-->>UI : now (null until mounted, then number)
UI->>HK : useLockBodyScroll(locked=isOpen)
HK->>HK : useEffect(() => { lock/unlock body overflow })
HK-->>UI : void
```

**Diagram sources**
- [hooks.ts:10-19](file://lib/hooks.ts#L10-L19)
- [hooks.ts:26-35](file://lib/hooks.ts#L26-L35)
- [FounderVault.tsx:39-43](file://components/FounderVault.tsx#L39-L43)

**Section sources**
- [hooks.ts:5-35](file://lib/hooks.ts#L5-L35)
- [FounderVault.tsx:39-43](file://components/FounderVault.tsx#L39-L43)

### Types: Type-Safe Data Contracts
Central interfaces ensure consistent shapes across the app:
- KeySpec: Label-value pairs for structured specs.
- CeoLaunch: CEO drop card model.
- StartupValuation: Valuation comp model including founder profile and tactical playbook.
- TacticalPlaybook: Playbook fields describing growth and unit economics.
- FounderProfile: Founders’ background details.
- VaultItem: Core entity for saved items in the Founder Vault.
- ExecutiveTickerItem: Ticker feed item model.

These types are consumed by both UI components and the state engine to maintain strong contracts.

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
+Record~string, any~ metadata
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
StartupValuation --> FounderProfile : "has"
StartupValuation --> TacticalPlaybook : "has"
```

**Diagram sources**
- [types.ts:1-77](file://lib/types.ts#L1-L77)

**Section sources**
- [types.ts:1-77](file://lib/types.ts#L1-L77)

### Optional Supabase Synchronization
Behavior:
- Configuration check: The client is only created when environment variables are present and valid.
- Background fetch: On vault initialization, a background select query runs but does not replace local state.
- Async write: When adding items, an insert call is attempted; errors are swallowed to keep UI responsive.

Implications:
- Local state remains authoritative; server sync is best-effort.
- Offline mode works fully without Supabase.

```mermaid
flowchart TD
Env["Environment Variables"] --> Check["isSupabaseConfigured"]
Check --> |true| Init["createClient(url, anonKey)"]
Check --> |false| NoClient["supabase = null"]
Init --> Client["supabase client available"]
NoClient --> Client
```

**Diagram sources**
- [supabase.ts:3-28](file://lib/supabase.ts#L3-L28)

**Section sources**
- [supabase.ts:3-28](file://lib/supabase.ts#L3-L28)

### UI Integration: FounderVault Component
Responsibilities:
- Consumes useVault for state and actions.
- Uses shared hooks for relative time and scroll locking.
- Renders drawer UI, folder filtering, copy-to-clipboard, delete, and export actions.

State usage:
- isOpen, setIsOpen: Transient UI state managed by the component.
- selectedFolder, setSelectedFolder: Transient filter state.
- items, itemCount, removeItem, exportAsJSON, exportAsMarkdown, printBriefing: Provided by useVault.

```mermaid
sequenceDiagram
participant Comp as "FounderVault.tsx"
participant Hook as "useVault.ts"
participant HK as "hooks.ts"
Comp->>HK : useRelativeNow(30000)
Comp->>HK : useLockBodyScroll(isOpen)
Comp->>Hook : toggleBookmark(...)
Hook-->>Comp : 'added' | 'removed'
Comp->>Hook : removeItem(id)
Comp->>Hook : exportAsJSON() / exportAsMarkdown() / printBriefing()
```

**Diagram sources**
- [FounderVault.tsx:25-43](file://components/FounderVault.tsx#L25-L43)
- [useVault.ts:136-161](file://lib/useVault.ts#L136-L161)
- [useVault.ts:164-213](file://lib/useVault.ts#L164-L213)

**Section sources**
- [FounderVault.tsx:25-43](file://components/FounderVault.tsx#L25-L43)
- [FounderVault.tsx:54-66](file://components/FounderVault.tsx#L54-L66)
- [FounderVault.tsx:140-170](file://components/FounderVault.tsx#L140-L170)

## Dependency Analysis
Coupling and cohesion:
- FounderVault depends on useVault for business logic and on hooks for UI concerns.
- useVault depends on types for shape validation and on supabase for optional sync.
- hooks are independent and reusable across UI features.

Potential circular dependencies:
- None observed; imports are one-directional from UI to state and types.

External integration points:
- Supabase client is conditionally initialized and used asynchronously.

```mermaid
graph LR
FV["FounderVault.tsx"] --> UV["useVault.ts"]
FV --> HK["hooks.ts"]
UV --> TP["types.ts"]
UV --> SB["supabase.ts"]
```

**Diagram sources**
- [FounderVault.tsx:1-20](file://components/FounderVault.tsx#L1-L20)
- [useVault.ts:1-10](file://lib/useVault.ts#L1-L10)
- [hooks.ts:1-10](file://lib/hooks.ts#L1-L10)
- [types.ts:1-10](file://lib/types.ts#L1-L10)
- [supabase.ts:1-10](file://lib/supabase.ts#L1-L10)

**Section sources**
- [README.md:79-113](file://README.md#L79-L113)

## Performance Considerations
For large datasets and frequent updates:
- Batch updates: Prefer batching multiple mutations before re-rendering to reduce re-renders.
- Memoization: Use useMemo for derived lists (e.g., filtered folders) and useCallback for handlers passed to child components.
- Virtualization: For very large item lists, consider virtualized rendering to limit DOM nodes.
- Debounced persistence: Throttle localStorage writes to avoid excessive I/O during rapid edits.
- Selective sync: Only send changed records to Supabase rather than full dataset resyncs.
- Avoid unnecessary re-renders: Keep transient UI state separate from persistent data; lift minimal state into components where needed.
- Offload heavy work: Move expensive formatting/export generation off the main thread using Web Workers if necessary.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Hydration mismatch with timestamps: Ensure relative time hooks initialize to null on server and update after mount.
- Body scroll bleed: Confirm useLockBodyScroll is applied when drawers/modals are open and cleaned up on close.
- Supabase not syncing: Verify environment variables are set and valid; confirm isSupabaseConfigured evaluates to true.
- LocalStorage quota exceeded: Handle JSON.stringify failures gracefully and warn users; consider limiting persisted size.
- Duplicate bookmarks: Ensure toggleBookmark checks existing entries by entity_id before adding.

Operational tips:
- Validate Supabase client initialization and log warnings when missing keys.
- Wrap localStorage access in try/catch to handle permission or quota errors.
- Add error boundaries around heavy export functions to prevent UI crashes.

**Section sources**
- [hooks.ts:10-19](file://lib/hooks.ts#L10-L19)
- [hooks.ts:26-35](file://lib/hooks.ts#L26-L35)
- [supabase.ts:6-28](file://lib/supabase.ts#L6-L28)
- [useVault.ts:78-86](file://lib/useVault.ts#L78-L86)

## Conclusion
TitanPulse’s state management blends local-first persistence, optional server sync, and reusable UI hooks behind strict TypeScript contracts. This design delivers:
- Fast, responsive UI with immediate local updates.
- Resilience offline and graceful degradation when Supabase is unavailable.
- Consistent data shapes across components and services.
- Clean separation between transient UI state, persistent user data, and server-synced data.

Adopting the recommended performance optimizations will further improve scalability for large datasets and high-frequency interactions.