# Local Storage Strategy

<cite>
**Referenced Files in This Document**
- [useVault.ts](file://lib/useVault.ts)
- [FounderVault.tsx](file://components/FounderVault.tsx)
- [types.ts](file://lib/types.ts)
- [supabase.ts](file://lib/supabase.ts)
- [001_initial_schema.sql](file://supabase/migrations/001_initial_schema.sql)
- [format.ts](file://lib/format.ts)
- [hooks.ts](file://lib/hooks.ts)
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
This document explains TitanPulse’s local-first storage strategy for the Founder Vault. The system persists user-saved intelligence items directly in the browser using localStorage, ensuring full functionality without network connectivity. It also integrates an optional Supabase backend for future synchronization while keeping the client-side vault as the source of truth.

Key goals:
- Offline-first persistence with deterministic data shapes and clear schema boundaries
- Safe serialization and error handling around localStorage
- Extensible foldering and metadata model for diverse intelligence types
- Export capabilities (JSON, Markdown) and print support
- Optional background sync to a remote database when configured

## Project Structure
The local-first storage logic is centered around a React hook that encapsulates state, persistence, and operations. A UI component renders the drawer and exposes actions like add/remove/export. Types define the data contract, and Supabase configuration enables optional remote integration.

```mermaid
graph TB
subgraph "Client"
UI["FounderVault.tsx"]
Hook["useVault.ts"]
Types["types.ts"]
Format["format.ts"]
Hooks["hooks.ts"]
end
subgraph "Optional Backend"
Supabase["supabase.ts"]
DB["001_initial_schema.sql"]
end
UI --> Hook
Hook --> Types
UI --> Format
UI --> Hooks
Hook --> Supabase
Supabase --> DB
```

**Diagram sources**
- [FounderVault.tsx:1-285](file://components/FounderVault.tsx#L1-L285)
- [useVault.ts:1-233](file://lib/useVault.ts#L1-L233)
- [types.ts:55-66](file://lib/types.ts#L55-L66)
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)
- [001_initial_schema.sql:40-49](file://supabase/migrations/001_initial_schema.sql#L40-L49)

**Section sources**
- [useVault.ts:1-233](file://lib/useVault.ts#L1-L233)
- [FounderVault.tsx:1-285](file://components/FounderVault.tsx#L1-L285)
- [types.ts:55-66](file://lib/types.ts#L55-L66)
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)
- [001_initial_schema.sql:40-49](file://supabase/migrations/001_initial_schema.sql#L40-L49)

## Core Components
- useVault hook: Manages local state, localStorage persistence, item CRUD, bookmark toggling, and export utilities. It optionally attempts Supabase operations but does not require them.
- FounderVault UI: Renders the drawer, folder filtering, copy-to-clipboard, delete, and export buttons.
- Types: Define the VaultItem shape used by both UI and storage.
- Supabase module: Provides a guarded client instance and environment checks.
- Schema: Defines the remote table structure for founder_vault.

**Section sources**
- [useVault.ts:43-233](file://lib/useVault.ts#L43-L233)
- [FounderVault.tsx:25-285](file://components/FounderVault.tsx#L25-L285)
- [types.ts:55-66](file://lib/types.ts#L55-L66)
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)
- [001_initial_schema.sql:40-49](file://supabase/migrations/001_initial_schema.sql#L40-L49)

## Architecture Overview
TitanPulse uses a local-first architecture:
- Primary persistence: localStorage under a versioned key.
- In-memory state: React state managed by the useVault hook.
- Optional sync: Background Supabase calls are attempted when configured; they do not block or alter local behavior.

```mermaid
sequenceDiagram
participant User as "User"
participant UI as "FounderVault.tsx"
participant Hook as "useVault.ts"
participant LS as "localStorage"
participant SB as "Supabase Client"
User->>UI : Open Drawer / Interact
UI->>Hook : addItem(...) / removeItem(...)
Hook->>LS : setItem(VAULT_STORAGE_KEY, JSON.stringify(items))
Hook->>SB : insert(...)? (optional)
SB-->>Hook : success/error (ignored)
Hook-->>UI : updated items
UI-->>User : Render updated list
```

**Diagram sources**
- [useVault.ts:88-116](file://lib/useVault.ts#L88-L116)
- [useVault.ts:118-125](file://lib/useVault.ts#L118-L125)
- [supabase.ts:15-26](file://lib/supabase.ts#L15-L26)

## Detailed Component Analysis

### Data Model and Schema Versioning
- VaultItem type defines the persisted entity shape, including identifiers, categorization, content, notes, arbitrary metadata, and timestamps.
- The localStorage key includes a version suffix to allow future migrations.
- Default seed data is provided if no stored items exist.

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
- [useVault.ts:7-41](file://lib/useVault.ts#L7-L41)

### Persistence and Serialization
- Loading: On initialization, the hook reads from localStorage. If present, it parses JSON into state; otherwise, it seeds default items and writes them to storage.
- Saving: All mutations update in-memory state and then serialize to localStorage. Errors during write are caught and logged.
- Error resilience: Initialization wraps parsing in try/catch to avoid crashes on corrupted data.

```mermaid
flowchart TD
Start(["Initialize useVault"]) --> Read["Read localStorage key"]
Read --> HasData{"Has valid JSON?"}
HasData --> |Yes| Parse["Parse JSON to items"]
HasData --> |No| Seed["Set DEFAULT_ITEMS"]
Seed --> WriteDefault["Write defaults to localStorage"]
Parse --> SetState["setItems(parsed)"]
WriteDefault --> SetState
SetState --> Loaded["isLoaded = true"]
```

**Diagram sources**
- [useVault.ts:49-76](file://lib/useVault.ts#L49-L76)
- [useVault.ts:78-86](file://lib/useVault.ts#L78-L86)

**Section sources**
- [useVault.ts:49-86](file://lib/useVault.ts#L49-L86)

### CRUD Operations and Bookmarking
- Add: Generates a unique id, assigns a user_id placeholder, sets created_at, prepends to items, persists, and optionally inserts into Supabase.
- Remove: Filters out the target id and persists.
- Toggle bookmark: Adds if missing, removes if already present, returning a status string.
- Check bookmark: Efficiently checks existence by entity_id.

```mermaid
sequenceDiagram
participant UI as "FounderVault.tsx"
participant Hook as "useVault.ts"
participant LS as "localStorage"
participant SB as "Supabase Client"
UI->>Hook : toggleBookmark(entityId, entityType, title, subtitle, folderName, metadata?)
alt Already bookmarked
Hook->>Hook : find item by entity_id
Hook->>Hook : removeItem(item.id)
Hook->>LS : persist updated items
Hook-->>UI : "removed"
else Not bookmarked
Hook->>Hook : addItem({...})
Hook->>LS : persist updated items
Hook->>SB : insert(...)? (optional)
Hook-->>UI : "added"
end
```

**Diagram sources**
- [useVault.ts:127-161](file://lib/useVault.ts#L127-L161)
- [useVault.ts:88-116](file://lib/useVault.ts#L88-L116)
- [useVault.ts:118-125](file://lib/useVault.ts#L118-L125)

**Section sources**
- [useVault.ts:88-161](file://lib/useVault.ts#L88-L161)

### Folder Filtering and Search
- Folders: The UI maintains a static list of folders and filters items by folder_name.
- “All” shows every item; other folders show only matching items.
- Search: No dedicated search implementation exists in the current codebase.

```mermaid
flowchart TD
SelectFolder["User selects folder"] --> Filter{"Selected folder == 'All'?"}
Filter --> |Yes| ShowAll["Show all items"]
Filter --> |No| Match["Filter items by folder_name"]
Match --> Render["Render filtered list"]
ShowAll --> Render
```

**Diagram sources**
- [FounderVault.tsx:54-58](file://components/FounderVault.tsx#L54-L58)

**Section sources**
- [FounderVault.tsx:54-58](file://components/FounderVault.tsx#L54-L58)

### Export and Print
- Export JSON: Serializes current items and triggers a download.
- Export Markdown: Builds a formatted markdown document grouped by folder and triggers a download.
- Print: Uses window.print() to print the current page.

```mermaid
sequenceDiagram
participant UI as "FounderVault.tsx"
participant Hook as "useVault.ts"
participant Doc as "Document"
UI->>Hook : exportAsJSON()
Hook->>Doc : create anchor, set href to JSON blob
Doc-->>UI : file downloaded
UI->>Hook : exportAsMarkdown()
Hook->>Doc : create anchor, set href to MD blob
Doc-->>UI : file downloaded
UI->>Hook : printBriefing()
Hook->>Doc : window.print()
```

**Diagram sources**
- [useVault.ts:163-213](file://lib/useVault.ts#L163-L213)

**Section sources**
- [useVault.ts:163-213](file://lib/useVault.ts#L163-L213)

### Offline-First Behavior and Optional Sync
- Local-first: All reads/writes operate against localStorage and in-memory state.
- Optional sync: When Supabase is configured, the hook attempts to fetch remote items in the background and tries to insert new items after adding locally. Failures are swallowed to keep the UI functional.

```mermaid
flowchart TD
Init["useVault init"] --> CheckConfig{"Supabase configured?"}
CheckConfig --> |Yes| FetchRemote["Fetch remote items (background)"]
CheckConfig --> |No| SkipRemote["Skip remote"]
FetchRemote --> Done["Local state remains source of truth"]
SkipRemote --> Done
```

**Diagram sources**
- [useVault.ts:64-76](file://lib/useVault.ts#L64-L76)
- [supabase.ts:6-11](file://lib/supabase.ts#L6-L11)

**Section sources**
- [useVault.ts:64-76](file://lib/useVault.ts#L64-L76)
- [supabase.ts:6-11](file://lib/supabase.ts#L6-L11)

### Data Integrity and Validation
- Parsing safety: JSON.parse is wrapped in try/catch to prevent crashes on malformed data.
- Type constraints: TypeScript enforces enum-like fields such as entity_type and folder_name.
- Remote schema alignment: The remote founder_vault table mirrors core fields needed for persistence and indexing.

```mermaid
classDiagram
class FounderVaultTable {
+uuid id
+uuid user_id
+text entity_type
+uuid entity_id
+text folder_name
+text notes
+timestamptz created_at
}
```

**Diagram sources**
- [001_initial_schema.sql:40-49](file://supabase/migrations/001_initial_schema.sql#L40-L49)

**Section sources**
- [useVault.ts:49-62](file://lib/useVault.ts#L49-L62)
- [types.ts:55-66](file://lib/types.ts#L55-L66)
- [001_initial_schema.sql:40-49](file://supabase/migrations/001_initial_schema.sql#L40-L49)

## Dependency Analysis
- FounderVault.tsx depends on useVault.ts for state and operations, and on format.ts and hooks.ts for presentation and UX helpers.
- useVault.ts depends on types.ts for data contracts and supabase.ts for optional remote operations.
- supabase.ts conditionally initializes the client based on environment variables.

```mermaid
graph LR
FounderVault["FounderVault.tsx"] --> UseVault["useVault.ts"]
FounderVault --> Format["format.ts"]
FounderVault --> Hooks["hooks.ts"]
UseVault --> Types["types.ts"]
UseVault --> Supabase["supabase.ts"]
```

**Diagram sources**
- [FounderVault.tsx:1-20](file://components/FounderVault.tsx#L1-L20)
- [useVault.ts:1-6](file://lib/useVault.ts#L1-L6)
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)

**Section sources**
- [FounderVault.tsx:1-20](file://components/FounderVault.tsx#L1-L20)
- [useVault.ts:1-6](file://lib/useVault.ts#L1-L6)
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)

## Performance Considerations
- localStorage I/O: Synchronous read/write can block briefly on large datasets. Current usage stores arrays of small objects; performance is acceptable for typical vault sizes.
- Re-renders: Each mutation updates state once via saveToStorage; consider debouncing heavy operations if vault grows significantly.
- Export generation: Building large Markdown strings may be costly for very large vaults; consider streaming or chunking exports in future iterations.
- Supabase calls: Background fetches and inserts are fire-and-forget; ensure they remain non-blocking.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Corrupted localStorage: If JSON parsing fails, the hook falls back to default items and re-seeds storage. Clearing site data resets to defaults.
- Missing Supabase config: If environment variables are absent or invalid, the Supabase client is not initialized; local features continue to work.
- Clipboard API denied: The clipboard helper gracefully falls back to legacy execCommand-based copying.
- Print styles: Ensure print media queries are considered if customizing the printed output.

**Section sources**
- [useVault.ts:49-62](file://lib/useVault.ts#L49-L62)
- [supabase.ts:6-11](file://lib/supabase.ts#L6-L11)
- [format.ts:43-66](file://lib/format.ts#L43-L66)

## Conclusion
TitanPulse’s local-first storage strategy ensures reliable offline functionality through a robust localStorage-backed vault. The design cleanly separates concerns between UI, state management, data contracts, and optional backend sync. With clear type definitions, safe serialization, and graceful fallbacks, the system is ready for extension—such as advanced search, bulk operations, and migration tooling—while preserving consistency and reliability.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Extending the Local Storage System
- Adding new fields: Extend VaultItem in types.ts and adjust UI rendering accordingly.
- New folders: Update the folder list in the UI and ensure validation allows new values.
- Search: Implement a search function in useVault.ts that filters items by title/subtitle/notes/metadata keys, exposing it to the UI.
- Bulk operations: Add functions like bulkAdd, bulkRemove, and bulkMove in useVault.ts, batching updates and calling saveToStorage once per operation.
- Migration handling: Introduce a migration layer keyed by the versioned localStorage key to transform older schemas to newer ones before parsing.
- Cleanup strategies: Implement retention policies (e.g., remove items older than N days or cap total size), triggered periodically or on app startup.
- Integrity validation: Add schema validation on load (e.g., required fields, timestamp formats) and repair or drop invalid entries.

[No sources needed since this section provides general guidance]