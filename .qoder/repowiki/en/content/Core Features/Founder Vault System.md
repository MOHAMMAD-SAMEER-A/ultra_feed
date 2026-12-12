# Founder Vault System

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [FounderVault.tsx](file://components/FounderVault.tsx)
- [useVault.ts](file://lib/useVault.ts)
- [supabase.ts](file://lib/supabase.ts)
- [types.ts](file://lib/types.ts)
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
The Founder Vault is a local-first bookmarking and intelligence storage system embedded in the TitanPulse executive terminal. It lets users save CEO launches, startup valuations, and founder playbooks into categorized folders, then export curated dossiers as JSON, Markdown, or print-ready memos. Cloud synchronization with Supabase is optional: when configured, the vault remains locally authoritative while attempting background sync to a remote PostgreSQL database.

Key capabilities include:
- Local-first persistence using browser localStorage
- Optional cloud sync via Supabase
- Folder-based categorization for organizing intelligence
- Export engine supporting JSON, Markdown, and printing
- Bookmark toggling and duplicate prevention
- Accessible drawer UI with keyboard support

**Section sources**
- [README.md:66-75](file://README.md#L66-L75)

## Project Structure
The vault spans a small set of focused files:
- UI drawer and actions: components/FounderVault.tsx
- State and persistence logic: lib/useVault.ts
- Supabase client configuration: lib/supabase.ts
- Data models: lib/types.ts
- Database schema and policies: supabase/migrations/001_initial_schema.sql

```mermaid
graph TB
subgraph "UI Layer"
FV["FounderVault.tsx"]
end
subgraph "State & Persistence"
UV["useVault.ts"]
end
subgraph "Cloud Sync"
SB["supabase.ts"]
end
subgraph "Data Model"
T["types.ts"]
end
subgraph "Database"
SQL["001_initial_schema.sql"]
end
FV --> UV
UV --> SB
UV --> T
SB --> SQL
```

**Diagram sources**
- [FounderVault.tsx:1-285](file://components/FounderVault.tsx#L1-L285)
- [useVault.ts:1-233](file://lib/useVault.ts#L1-L233)
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)
- [types.ts:55-66](file://lib/types.ts#L55-L66)
- [001_initial_schema.sql:40-49](file://supabase/migrations/001_initial_schema.sql#L40-L49)

**Section sources**
- [README.md:79-113](file://README.md#L79-L113)

## Core Components
- FounderVault component: Renders the slide-over drawer, folder filters, item list, copy/delete actions, and export buttons (JSON, Markdown, Print). It consumes state from useVault and provides user interactions.
- useVault hook: Manages items, folder selection, open/close state, adds/removes/toggles bookmarks, persists to localStorage, attempts Supabase sync, and exports data.
- Supabase client: Initializes the Supabase client only when environment variables are valid; exposes an isSupabaseConfigured flag and the client instance.
- Types: Defines strict TypeScript interfaces including VaultItem used across the vault.
- Schema: Defines the founder_vault table, indexes, and Row Level Security policies for user isolation.

**Section sources**
- [FounderVault.tsx:21-37](file://components/FounderVault.tsx#L21-L37)
- [useVault.ts:43-230](file://lib/useVault.ts#L43-L230)
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)
- [types.ts:55-66](file://lib/types.ts#L55-L66)
- [001_initial_schema.sql:40-86](file://supabase/migrations/001_initial_schema.sql#L40-L86)

## Architecture Overview
The vault follows a local-first architecture:
- On load, it reads from localStorage; if empty, seeds default items and persists them.
- If Supabase is configured, it performs a background read of remote items but does not replace local state.
- All mutations (add/remove/toggle) update local state and persist to localStorage immediately.
- Mutations also attempt to insert into Supabase; failures are swallowed to keep the UI responsive.
- Exports operate on the current local items array.

```mermaid
sequenceDiagram
participant UI as "FounderVault.tsx"
participant Hook as "useVault.ts"
participant LS as "localStorage"
participant SB as "supabase.ts"
participant DB as "PostgreSQL"
UI->>Hook : toggleBookmark(...)
Hook->>LS : setItems + persist
Hook->>SB : insert({entity_type, entity_id, folder_name, notes})
SB->>DB : INSERT founder_vault
DB-->>SB : success/error
SB-->>Hook : ignore error
Hook-->>UI : return 'added' | 'removed'
```

**Diagram sources**
- [useVault.ts:88-116](file://lib/useVault.ts#L88-L116)
- [supabase.ts:15-28](file://lib/supabase.ts#L15-L28)
- [001_initial_schema.sql:40-49](file://supabase/migrations/001_initial_schema.sql#L40-L49)

## Detailed Component Analysis

### useVault Hook
Responsibilities:
- Initialize state and load from localStorage or seed defaults
- Persist changes to localStorage on every mutation
- Attempt background sync to Supabase on add
- Provide bookmark checks, toggles, and removals
- Export to JSON, Markdown, and trigger print

Local storage strategy:
- Key: a stable string identifier for the vault dataset
- Atomic updates: new array created and persisted together
- Error handling: try/catch around parsing and persistence

Sync behavior:
- Conditional initialization based on environment variables
- Background fetch on mount (read-only)
- Insert on add; errors are ignored to preserve local-first UX

Export behavior:
- JSON: serializes current items and triggers download
- Markdown: builds a structured dossier grouped by folder and triggers download
- Print: invokes window.print for print-friendly output

```mermaid
flowchart TD
Start([Hook Mount]) --> Load["Read localStorage<br/>or seed defaults"]
Load --> SetState["Set items state"]
SetState --> CheckSupa{"Supabase configured?"}
CheckSupa --> |Yes| FetchRemote["Background SELECT founder_vault"]
CheckSupa --> |No| Idle["Idle (local-only)"]
FetchRemote --> Idle
AddItem["addItem(...)"] --> UpdateLocal["Update state + localStorage"]
UpdateLocal --> TrySync["INSERT to Supabase"]
TrySync --> ReturnNew["Return new item"]
RemoveItem["removeItem(id)"] --> FilterLocal["Filter out item"]
FilterLocal --> SaveLocal["Persist updated list"]
Toggle["toggleBookmark(...)"] --> Exists{"Already bookmarked?"}
Exists --> |Yes| RemoveItem
Exists --> |No| AddItem
```

**Diagram sources**
- [useVault.ts:49-76](file://lib/useVault.ts#L49-L76)
- [useVault.ts:78-116](file://lib/useVault.ts#L78-L116)
- [useVault.ts:118-161](file://lib/useVault.ts#L118-L161)

**Section sources**
- [useVault.ts:7-41](file://lib/useVault.ts#L7-L41)
- [useVault.ts:49-76](file://lib/useVault.ts#L49-L76)
- [useVault.ts:78-116](file://lib/useVault.ts#L78-L116)
- [useVault.ts:118-161](file://lib/useVault.ts#L118-L161)
- [useVault.ts:163-213](file://lib/useVault.ts#L163-L213)

### FounderVault UI Component
Responsibilities:
- Render floating trigger button with item count badge
- Manage drawer open/close and ESC key handling
- Render folder filter bar with counts
- Display saved items with metadata, notes, timestamps, and actions
- Trigger exports (Markdown, JSON, Print)

User interactions:
- Copy item text to clipboard with visual feedback
- Delete items by ID
- Filter by folder (All or predefined categories)

Accessibility:
- ARIA attributes for dialog role and modal behavior
- Keyboard navigation with ESC to close
- Body scroll lock while drawer is open

```mermaid
classDiagram
class FounderVault {
+isOpen : boolean
+selectedFolder : string
+setIsOpen(open : boolean) : void
+setSelectedFolder(folder : string) : void
+removeItem(id : string) : void
+exportAsJSON() : void
+exportAsMarkdown() : void
+printBriefing() : void
}
class useVault {
+items : VaultItem[]
+itemCount : number
+addItem(item) : VaultItem
+toggleBookmark(entityId, entityType, title, subtitle, folderName, metadata) : 'added'|'removed'
+isBookmarked(entityId) : boolean
}
FounderVault --> useVault : "consumes"
```

**Diagram sources**
- [FounderVault.tsx:21-37](file://components/FounderVault.tsx#L21-L37)
- [useVault.ts:215-230](file://lib/useVault.ts#L215-L230)

**Section sources**
- [FounderVault.tsx:25-58](file://components/FounderVault.tsx#L25-L58)
- [FounderVault.tsx:60-66](file://components/FounderVault.tsx#L60-L66)
- [FounderVault.tsx:140-171](file://components/FounderVault.tsx#L140-L171)
- [FounderVault.tsx:173-194](file://components/FounderVault.tsx#L173-L194)
- [FounderVault.tsx:196-271](file://components/FounderVault.tsx#L196-L271)

### Supabase Client Configuration
Behavior:
- Reads environment variables for URL and anon key
- Validates presence and format before creating the client
- Exposes isSupabaseConfigured and the client instance
- Gracefully handles initialization errors

Implications:
- When not configured, the app runs fully offline with local state
- When configured, the app attempts background reads and writes to Supabase

**Section sources**
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)

### Data Model and Database Schema
Types:
- VaultItem defines the shape of saved items, including identifiers, categorization, notes, and metadata.

Schema:
- founder_vault table stores user-isolated vault entries with indexes for performance and RLS policies for security.

```mermaid
erDiagram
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
- [001_initial_schema.sql:40-49](file://supabase/migrations/001_initial_schema.sql#L40-L49)

**Section sources**
- [types.ts:55-66](file://lib/types.ts#L55-L66)
- [001_initial_schema.sql:40-86](file://supabase/migrations/001_initial_schema.sql#L40-L86)

## Dependency Analysis
- FounderVault depends on useVault for all state and actions.
- useVault depends on types for VaultItem and on supabase for optional cloud operations.
- supabase depends on environment variables and initializes conditionally.
- The database schema enforces constraints and access controls that align with the application’s usage patterns.

```mermaid
graph LR
FV["components/FounderVault.tsx"] --> UV["lib/useVault.ts"]
UV --> T["lib/types.ts"]
UV --> SB["lib/supabase.ts"]
SB --> SQL["supabase/migrations/001_initial_schema.sql"]
```

**Diagram sources**
- [FounderVault.tsx:1-20](file://components/FounderVault.tsx#L1-L20)
- [useVault.ts:1-6](file://lib/useVault.ts#L1-L6)
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)
- [001_initial_schema.sql:40-86](file://supabase/migrations/001_initial_schema.sql#L40-L86)

**Section sources**
- [FounderVault.tsx:1-20](file://components/FounderVault.tsx#L1-L20)
- [useVault.ts:1-6](file://lib/useVault.ts#L1-L6)
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)

## Performance Considerations
- Local-first persistence avoids network latency for common operations and ensures instant UI updates.
- Background Supabase reads do not block rendering; they run after initial state is set.
- Writes to Supabase are fire-and-forget; errors are suppressed to prevent UI jank.
- For large vaults:
  - Keep the items array in memory; avoid unnecessary re-renders by memoizing derived lists where possible.
  - Use folder filtering at render time; consider virtualization if the list grows significantly.
  - Debounce frequent saves if needed, though current implementation writes per mutation.
- Indexes on the database side improve query performance for user-scoped and folder-based queries.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Supabase not connecting:
  - Ensure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set and valid.
  - The client will not initialize if keys are missing or invalid; the app still works offline.
- Items not appearing remotely:
  - Adds attempt to insert into founder_vault; check network tab and Supabase logs for errors.
  - Verify RLS policies allow inserts for the authenticated user.
- Duplicate bookmarks:
  - toggleBookmark prevents duplicates by checking entity_id; ensure unique entity IDs across content sources.
- Export not downloading:
  - Browser may block downloads; allow pop-ups or check console for permission errors.
- Large vault performance:
  - Consider pagination or virtualization for very large item sets.
  - Avoid heavy computations during render; precompute derived values.

**Section sources**
- [supabase.ts:6-11](file://lib/supabase.ts#L6-L11)
- [useVault.ts:101-111](file://lib/useVault.ts#L101-L111)
- [001_initial_schema.sql:82-86](file://supabase/migrations/001_initial_schema.sql#L82-L86)

## Conclusion
The Founder Vault delivers a robust, local-first bookmarking experience with optional cloud synchronization. Its design prioritizes responsiveness and reliability: local state is always available, while Supabase provides optional persistence and collaboration features. The folder-based organization and multi-format export engine make it practical for building executive intelligence reports. With clear type definitions, secure database policies, and graceful fallbacks, the system scales from solo use to team workflows.

[No sources needed since this section summarizes without analyzing specific files]