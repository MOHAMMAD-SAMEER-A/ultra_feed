# FounderVault Component

<cite>
**Referenced Files in This Document**
- [FounderVault.tsx](file://components/FounderVault.tsx)
- [useVault.ts](file://lib/useVault.ts)
- [types.ts](file://lib/types.ts)
- [supabase.ts](file://lib/supabase.ts)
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
10. [Appendices](#appendices)

## Introduction
FounderVault is a drawer-based bookmarking and organization system for intelligence items across CEO launches, startup valuations, and tactical playbooks. It provides:
- A slide-over drawer UI for browsing, filtering, copying, deleting, and exporting saved items.
- Local-first persistence with optional Supabase synchronization.
- Export capabilities to JSON, Markdown, and print-ready output.
- Folder-based organization with built-in categories and extensibility points.

The component is designed for executive-grade workflows, emphasizing clarity, speed, and reliable offline operation.

**Section sources**
- [README.md:66-74](file://README.md#L66-L74)

## Project Structure
The FounderVault feature spans a React component, a state hook, shared types, Supabase client configuration, and database schema.

```mermaid
graph TB
subgraph "UI Layer"
FV["components/FounderVault.tsx"]
end
subgraph "State & Logic"
UV["lib/useVault.ts"]
T["lib/types.ts"]
end
subgraph "Data Layer"
SB["lib/supabase.ts"]
DB["supabase/migrations/001_initial_schema.sql"]
end
FV --> UV
UV --> T
UV --> SB
SB --> DB
```

**Diagram sources**
- [FounderVault.tsx:1-20](file://components/FounderVault.tsx#L1-L20)
- [useVault.ts:1-10](file://lib/useVault.ts#L1-L10)
- [types.ts:55-66](file://lib/types.ts#L55-L66)
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)
- [001_initial_schema.sql:40-49](file://supabase/migrations/001_initial_schema.sql#L40-L49)

**Section sources**
- [README.md:79-113](file://README.md#L79-L113)

## Core Components
- FounderVault (drawer UI): Renders the floating trigger, backdrop, folder filters, item list, copy/delete actions, and export buttons.
- useVault (state hook): Manages local storage, item operations, bookmark toggling, and exports; optionally reads/writes to Supabase.
- VaultItem (type): Defines the shape of saved intelligence items including entity references, folder categorization, notes, and metadata.
- Supabase client: Initializes the client conditionally based on environment variables and exposes an `isSupabaseConfigured` flag.
- Database schema: Defines the `founder_vault` table, indexes, and Row Level Security policies.

Key responsibilities:
- UI: Drawer visibility, keyboard handling, accessibility attributes, folder filtering, item rendering, clipboard feedback, and export triggers.
- State: Local-first data persistence, add/remove/toggle operations, bookmark checks, and export generation.
- Sync: Background read from Supabase and optimistic insert when configured.

**Section sources**
- [FounderVault.tsx:21-37](file://components/FounderVault.tsx#L21-L37)
- [useVault.ts:43-230](file://lib/useVault.ts#L43-L230)
- [types.ts:55-66](file://lib/types.ts#L55-L66)
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)
- [001_initial_schema.sql:40-86](file://supabase/migrations/001_initial_schema.sql#L40-L86)

## Architecture Overview
FounderVault follows a local-first architecture with optional cloud sync:
- LocalStorage is the source of truth for immediate UI updates.
- Supabase is used for background reads and optimistic inserts when configured.
- Exports are generated client-side without server involvement.

```mermaid
sequenceDiagram
participant User as "User"
participant FV as "FounderVault.tsx"
participant UV as "useVault.ts"
participant LS as "LocalStorage"
participant SB as "Supabase Client"
User->>FV : Click Bookmark / Open Drawer
FV->>UV : toggleBookmark(...) or setIsOpen(true)
UV->>LS : saveToStorage(newItems)
alt Supabase configured
UV->>SB : insert([item])
SB-->>UV : success/error (ignored)
end
FV-->>User : Updated drawer UI
```

**Diagram sources**
- [useVault.ts:88-116](file://lib/useVault.ts#L88-L116)
- [useVault.ts:136-161](file://lib/useVault.ts#L136-L161)
- [supabase.ts:15-28](file://lib/supabase.ts#L15-L28)

## Detailed Component Analysis

### FounderVault UI Component
Responsibilities:
- Drawer lifecycle: open/close via prop, ESC key handler, body scroll lock.
- Folder filter bar: renders built-in folders and counts per folder.
- Item list: displays title, subtitle, folder, notes, metadata, timestamps, and ID snippet.
- Actions: copy-to-clipboard with visual feedback, delete entry.
- Export engine: triggers Markdown, JSON, and print flows exposed by the hook.

Props interface:
- `vault`: The entire object returned by `useVault`, including state and methods.

Accessibility:
- Dialog role, modal attribute, aria-hidden/inert toggles, focus management via hooks.

Styling:
- Institutional dark theme with high-contrast accents and responsive layout.

Customization examples:
- Change folder set: modify the `folders` array in the component to add or remove categories.
- Adjust drawer width: update the max-width class on the drawer container.
- Theme colors: swap Tailwind color classes for borders, backgrounds, and accents.

Export behavior:
- `.MD`: Generates a structured Markdown dossier grouped by folder.
- `.JSON`: Downloads raw vault data.
- Print Memo: Invokes browser print dialog for a print-friendly view.

Keyboard shortcuts:
- ESC closes the drawer.

**Section sources**
- [FounderVault.tsx:21-37](file://components/FounderVault.tsx#L21-L37)
- [FounderVault.tsx:42-52](file://components/FounderVault.tsx#L42-L52)
- [FounderVault.tsx:54-58](file://components/FounderVault.tsx#L54-L58)
- [FounderVault.tsx:60-66](file://components/FounderVault.tsx#L60-L66)
- [FounderVault.tsx:140-171](file://components/FounderVault.tsx#L140-L171)
- [FounderVault.tsx:173-194](file://components/FounderVault.tsx#L173-L194)
- [FounderVault.tsx:196-271](file://components/FounderVault.tsx#L196-L271)

### useVault Hook
Responsibilities:
- Initialize items from LocalStorage or default seed data.
- Persist changes to LocalStorage immediately.
- Add, remove, and toggle bookmarks.
- Check if an entity is already bookmarked.
- Generate exports (JSON, Markdown) and trigger print.
- Optional Supabase integration: background fetch and optimistic insert.

State surface:
- `items`: Array of `VaultItem`.
- `itemCount`: Derived length of items.
- `isOpen`, `setIsOpen`: Drawer visibility.
- `selectedFolder`, `setSelectedFolder`: Active folder filter.
- `addItem`, `removeItem`, `toggleBookmark`, `isBookmarked`: Mutators.
- `exportAsJSON`, `exportAsMarkdown`, `printBriefing`: Export functions.
- `isLoaded`: Initialization flag.

Local storage implementation:
- Key: `titanpulse_founder_vault_v1`.
- On first load: parse stored JSON; fallback to defaults and persist defaults.
- On mutation: write updated items to LocalStorage synchronously.

Supabase synchronization patterns:
- Conditional initialization based on environment variables.
- Background read on mount: fetch remote items but do not overwrite local state.
- Optimistic insert on add: attempt to insert into `founder_vault`; errors are swallowed to keep UI responsive.

Conflict resolution strategy:
- Local-first: LocalStorage remains authoritative; remote data is not merged automatically.
- Idempotency: Insertions rely on application-level uniqueness checks (`entity_id`) before adding.
- No automatic conflict resolution: If duplicates exist remotely, they remain separate rows unless additional logic is added.

Export functionality:
- JSON: Serializes current items and triggers download.
- Markdown: Builds a formatted dossier grouped by folder with headers, notes, and metadata bullets.
- Print: Calls browser print API.

Error handling:
- LocalStorage writes are wrapped in try/catch with console error logging.
- Supabase calls ignore errors to avoid blocking user interactions.

Complexity analysis:
- Add/remove/toggle: O(n) due to array operations where n = items.length.
- Filtering: O(n) per render when computing filtered items.
- Export: O(n) to serialize or build Markdown string.

Optimization opportunities:
- Memoize filtered results using useMemo.
- Debounce frequent mutations during batch operations.
- Paginate large lists in the UI if needed.

**Section sources**
- [useVault.ts:7-41](file://lib/useVault.ts#L7-L41)
- [useVault.ts:43-76](file://lib/useVault.ts#L43-L76)
- [useVault.ts:78-86](file://lib/useVault.ts#L78-L86)
- [useVault.ts:88-116](file://lib/useVault.ts#L88-L116)
- [useVault.ts:118-161](file://lib/useVault.ts#L118-L161)
- [useVault.ts:163-213](file://lib/useVault.ts#L163-L213)
- [useVault.ts:215-230](file://lib/useVault.ts#L215-L230)

### Data Model: VaultItem
Fields:
- `id`: Unique identifier for the saved item.
- `user_id`: Owner identifier (local placeholder values used).
- `entity_type`: Enumerated type referencing the original content kind.
- `entity_id`: Reference to the original content’s id.
- `folder_name`: Category label for grouping.
- `title`, `subtitle`: Display fields.
- `notes?`: Optional executive notes.
- `metadata?`: Arbitrary key-value pairs for metrics or tags.
- `created_at`: ISO timestamp.

Constraints and validation:
- `entity_type` is constrained to specific values.
- `folder_name` uses a union of allowed strings in the type definition.

Extensibility:
- Add new folder names by extending the union type.
- Extend metadata for richer intelligence tagging.

**Section sources**
- [types.ts:55-66](file://lib/types.ts#L55-L66)

### Supabase Integration and Schema
Client configuration:
- Reads environment variables for URL and anon key.
- Validates presence and format before creating the client.
- Exposes `isSupabaseConfigured` boolean and `supabase` client instance.

Database schema:
- Table `founder_vault` stores saved items with user isolation.
- Indexes optimize queries by user, entity, and folder.
- Row Level Security policies restrict access to the authenticated user.

Sync behavior:
- On app start, performs a background select query to check for remote items.
- On add, attempts an insert; failures are ignored to preserve local UX.

Security considerations:
- RLS ensures users can only access their own vault entries.
- Environment variables should be kept secret and never committed.
- Avoid storing sensitive PII in `notes` or `metadata` unless encrypted at rest.

**Section sources**
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)
- [001_initial_schema.sql:40-86](file://supabase/migrations/001_initial_schema.sql#L40-L86)

## Dependency Analysis
Component and module relationships:

```mermaid
classDiagram
class FounderVault {
+props.vault
+handleCopyText(item)
}
class UseVault {
+items
+itemCount
+isOpen
+setIsOpen()
+selectedFolder
+setSelectedFolder()
+addItem(item)
+removeItem(id)
+isBookmarked(entityId)
+toggleBookmark(...)
+exportAsJSON()
+exportAsMarkdown()
+printBriefing()
+isLoaded
}
class VaultItem {
+id
+user_id
+entity_type
+entity_id
+folder_name
+title
+subtitle
+notes
+metadata
+created_at
}
class SupabaseClient {
+from(table)
+select()
+insert()
}
FounderVault --> UseVault : "consumes"
UseVault --> VaultItem : "manages"
UseVault --> SupabaseClient : "optional sync"
```

**Diagram sources**
- [FounderVault.tsx:21-37](file://components/FounderVault.tsx#L21-L37)
- [useVault.ts:43-230](file://lib/useVault.ts#L43-L230)
- [types.ts:55-66](file://lib/types.ts#L55-L66)
- [supabase.ts:15-28](file://lib/supabase.ts#L15-L28)

Coupling and cohesion:
- FounderVault depends only on the hook’s public API, keeping UI concerns separated from state logic.
- useVault encapsulates persistence and sync details, improving cohesion.
- Types provide a stable contract between UI and state layers.

Potential circular dependencies:
- None observed; imports are unidirectional from UI to hook to types and supabase client.

External dependencies:
- Supabase JS client for optional cloud sync.
- Browser APIs for LocalStorage, Clipboard, and printing.

**Section sources**
- [FounderVault.tsx:1-20](file://components/FounderVault.tsx#L1-L20)
- [useVault.ts:1-10](file://lib/useVault.ts#L1-L10)
- [supabase.ts:1-30](file://lib/supabase.ts#L1-L30)

## Performance Considerations
- Local-first writes ensure instant UI updates without network latency.
- Filtered item computation runs on every render; consider memoization for large datasets.
- Export operations generate full payloads; for very large vaults, consider streaming or chunked downloads.
- Supabase reads occur once on mount; avoid repeated queries inside tight loops.
- Keyboard and event listeners are attached conditionally to minimize overhead.

Recommendations:
- Introduce virtualized lists for thousands of items.
- Debounce rapid folder switches or search inputs.
- Cache computed folder counts using useMemo.
- Batch multiple add/remove operations to reduce re-renders.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Drawer does not close on ESC: Ensure the keydown listener is attached and `setIsOpen` is called.
- Items disappear after refresh: Verify LocalStorage availability and that the storage key matches.
- Supabase sync fails silently: Check environment variables and RLS policies; confirm table exists and permissions are correct.
- Export files not downloading: Confirm browser allows programmatic anchor clicks and file downloads.
- Duplicate bookmarks: Ensure callers check `isBookmarked` before adding.

Debugging tips:
- Inspect LocalStorage under Application/Storage for the vault key.
- Validate Supabase connection by checking `isSupabaseConfigured`.
- Review browser console for persisted errors from LocalStorage writes.

**Section sources**
- [FounderVault.tsx:42-52](file://components/FounderVault.tsx#L42-L52)
- [useVault.ts:49-62](file://lib/useVault.ts#L49-L62)
- [useVault.ts:78-86](file://lib/useVault.ts#L78-L86)
- [supabase.ts:6-11](file://lib/supabase.ts#L6-L11)
- [001_initial_schema.sql:73-86](file://supabase/migrations/001_initial_schema.sql#L73-L86)

## Conclusion
FounderVault delivers a robust, local-first bookmarking experience with optional cloud sync and rich export options. Its clear separation of UI and state, strong typing, and security-conscious schema make it suitable for executive workflows. With careful attention to performance and security, it scales well for growing intelligence collections.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Props Interface Summary
- `vault`: Object returned by `useVault`, exposing state, folder selection, and all mutators and exporters.

Usage example (conceptual):
- Pass the result of `useVault()` as the `vault` prop to `FounderVault`.

**Section sources**
- [FounderVault.tsx:21-23](file://components/FounderVault.tsx#L21-L23)
- [useVault.ts:215-230](file://lib/useVault.ts#L215-L230)

### Customizing the Drawer Appearance
- Modify Tailwind classes within the drawer container for width, colors, and spacing.
- Replace icons by swapping Lucide icon components.
- Adjust header/footer text and branding labels.

**Section sources**
- [FounderVault.tsx:103-138](file://components/FounderVault.tsx#L103-L138)
- [FounderVault.tsx:273-281](file://components/FounderVault.tsx#L273-L281)

### Implementing Custom Folders
- Update the `folders` array in the component to include custom category names.
- Optionally extend the `folder_name` union in `VaultItem` to enforce valid folder names.

**Section sources**
- [FounderVault.tsx:54-58](file://components/FounderVault.tsx#L54-L58)
- [types.ts:55-66](file://lib/types.ts#L55-L66)

### Handling File Exports
- JSON export: Triggers a download of serialized items.
- Markdown export: Generates a structured dossier grouped by folder.
- Print: Opens the browser print dialog for a print-friendly layout.

Best practices:
- Sanitize or redact sensitive fields before export.
- Provide user feedback during long-running exports.
- Consider compression for large JSON payloads.

**Section sources**
- [useVault.ts:163-213](file://lib/useVault.ts#L163-L213)

### Data Persistence Strategies
- Primary: LocalStorage for immediate, offline-first persistence.
- Secondary: Supabase for optional cloud backup and collaboration.

Conflict resolution:
- Local-first approach avoids overwriting user work.
- Application-level uniqueness checks prevent duplicate bookmarks.
- No automatic merge strategy; manual reconciliation may be required for conflicts.

**Section sources**
- [useVault.ts:49-76](file://lib/useVault.ts#L49-L76)
- [useVault.ts:88-116](file://lib/useVault.ts#L88-L116)

### Security Considerations
- Do not store sensitive PII in vault items unless necessary and protected.
- Enforce RLS policies to isolate user data.
- Validate and sanitize any user-provided content before saving or exporting.
- Keep Supabase credentials in environment variables and restrict access.

**Section sources**
- [001_initial_schema.sql:73-86](file://supabase/migrations/001_initial_schema.sql#L73-L86)
- [supabase.ts:3-11](file://lib/supabase.ts#L3-L11)