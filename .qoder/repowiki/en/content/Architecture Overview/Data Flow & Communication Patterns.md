# Data Flow & Communication Patterns

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [app/page.tsx](file://app/page.tsx)
- [app/api/stream/launches/route.ts](file://app/api/stream/launches/route.ts)
- [app/api/teardown/route.ts](file://app/api/teardown/route.ts)
- [lib/types.ts](file://lib/types.ts)
- [lib/initialData.ts](file://lib/initialData.ts)
- [lib/supabase.ts](file://lib/supabase.ts)
- [lib/useVault.ts](file://lib/useVault.ts)
- [components/HeroLaunchpad.tsx](file://components/HeroLaunchpad.tsx)
- [components/FounderVault.tsx](file://components/FounderVault.tsx)
- [supabase/migrations/001_initial_schema.sql](file://supabase/migrations/001_initial_schema.sql)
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
TitanPulse is a production-grade executive intelligence terminal that tracks CEO product drops, startup valuations, and tactical founder playbooks. Its data flow architecture combines:
- Real-time bidirectional communication through Server-Sent Events (SSE).
- REST endpoints for CRUD-like operations such as teardown summarization and manual wire injection.
- A local-first Founder Vault strategy where user bookmarks are persisted in the browser first and optionally synced to Supabase.
- A transformation pipeline from raw API responses and initial seed data into UI-ready formats consumed by React components.
- Error handling, retry logic, connection state management, and consistency guarantees across local storage, server streams, and optional cloud sync.

This document explains how information moves from external sources through Next.js API routes into client state and UI components, while preserving reliability, performance, and clarity.

## Project Structure
TitanPulse uses a Next.js App Router layout with:
- `app/api` for server-side SSE and REST endpoints.
- `components` for UI surfaces including the Hero Launchpad, Intelligence Grid, Executive Top Bar, Live Wire Banner, Playbook Modal, and Founder Vault drawer.
- `lib` for shared types, initial seed data, formatting utilities, hooks, and Supabase client configuration.
- `supabase/migrations` for database schema, indexes, row-level security policies, and realtime publication.

```mermaid
graph TB
Client["Browser Client<br/>Next.js App Router"] --> StreamAPI["/api/stream/launches<br/>SSE Route"]
Client --> TeardownAPI["/api/teardown<br/>REST Route"]
Client --> VaultHook["useVault Hook<br/>Local + Optional Sync"]
StreamAPI --> InitialData["Initial Launch Seed"]
StreamAPI --> DynamicBuffer["In-Memory Launch Buffer"]
TeardownAPI --> ExternalLLM["Groq / Anthropic LLMs"]
VaultHook --> LocalStorage["localStorage"]
VaultHook --> SupabaseClient["Supabase Client"]
SupabaseClient --> Database["PostgreSQL Tables"]
```

**Diagram sources**
- [app/page.tsx:80-142](file://app/page.tsx#L80-L142)
- [app/api/stream/launches/route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [app/api/teardown/route.ts:11-79](file://app/api/teardown/route.ts#L11-L79)
- [lib/useVault.ts:43-76](file://lib/useVault.ts#L43-L76)
- [lib/supabase.ts:1-28](file://lib/supabase.ts#L1-L28)
- [supabase/migrations/001_initial_schema.sql:10-49](file://supabase/migrations/001_initial_schema.sql#L10-L49)

**Section sources**
- [README.md:7-33](file://README.md#L7-L33)
- [README.md:79-113](file://README.md#L79-L113)

## Core Components
The core data flow components include:
- **Dashboard Page**: Owns global state for launches, valuations, live drop preview, connection status, and bookmark actions. It connects to the SSE stream, handles retries, and composes UI components.
- **SSE Stream Route**: Emits an initial state payload and periodic breaking drops or heartbeats. It also supports POST injection to update the in-memory buffer.
- **Teardown REST Route**: Summarizes raw transcripts using Groq or falls back to a deterministic local engine when external keys are missing.
- **Founder Vault Hook**: Manages local-first persistence via localStorage, provides add/remove/toggle/export operations, and attempts background sync to Supabase.
- **Supabase Client Module**: Initializes the Supabase client only when environment variables are configured and exposes a boolean flag indicating configuration readiness.
- **UI Components**: Hero Launchpad displays featured launch and valuation cards; Founder Vault drawer manages saved items and exports.

**Section sources**
- [app/page.tsx:54-142](file://app/page.tsx#L54-L142)
- [app/api/stream/launches/route.ts:11-224](file://app/api/stream/launches/route.ts#L11-L224)
- [app/api/teardown/route.ts:11-79](file://app/api/teardown/route.ts#L11-L79)
- [lib/useVault.ts:43-230](file://lib/useVault.ts#L43-L230)
- [lib/supabase.ts:1-28](file://lib/supabase.ts#L1-L28)
- [components/HeroLaunchpad.tsx:18-36](file://components/HeroLaunchpad.tsx#L18-L36)
- [components/FounderVault.tsx:21-37](file://components/FounderVault.tsx#L21-L37)

## Architecture Overview
TitanPulse’s architecture centers on three primary flows:
1. **Real-Time SSE Wire**: The dashboard connects to `/api/stream/launches`, receives an initial snapshot of launches, and subscribes to breaking drops and heartbeats. Connection errors trigger exponential backoff reconnection until a maximum attempt threshold is reached.
2. **REST Teardown Pipeline**: The teardown endpoint accepts executive context and raw text, calls Groq if configured, and returns structured JSON. If Groq fails or is unavailable, it returns a deterministic fallback structure.
3. **Local-First Vault Strategy**: The vault hook loads items from localStorage, initializes defaults if none exist, and optionally fetches remote items from Supabase without overriding local state. Add/remove operations persist locally immediately and asynchronously attempt Supabase writes.

```mermaid
sequenceDiagram
participant Browser as "Browser"
participant Dashboard as "Dashboard Page"
participant SSE as "SSE Route"
participant Teardown as "Teardown Route"
participant Vault as "useVault Hook"
participant Storage as "localStorage"
participant Supa as "Supabase Client"
participant DB as "PostgreSQL"
Browser->>Dashboard : Load page
Dashboard->>SSE : GET /api/stream/launches
SSE-->>Dashboard : INITIAL_STATE {launches}
SSE-->>Dashboard : BREAKING_DROP {drop}
Dashboard->>Dashboard : Update launches state
Dashboard->>HeroLaunchpad : Render featured launch
Dashboard->>IntelligenceGrid : Render feed
Dashboard->>Vault : toggleBookmark(...)
Vault->>Storage : Save item
Vault->>Supa : Insert item (optional)
Supa->>DB : Write founder_vault row
Dashboard->>Teardown : POST teardown request
Teardown->>ExternalLLM : Call Groq (if configured)
ExternalLLM-->>Teardown : Structured teardown JSON
Teardown-->>Dashboard : Success response
```

**Diagram sources**
- [app/page.tsx:80-142](file://app/page.tsx#L80-L142)
- [app/api/stream/launches/route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [app/api/teardown/route.ts:11-79](file://app/api/teardown/route.ts#L11-L79)
- [lib/useVault.ts:88-115](file://lib/useVault.ts#L88-L115)
- [lib/supabase.ts:15-28](file://lib/supabase.ts#L15-L28)
- [supabase/migrations/001_initial_schema.sql:40-49](file://supabase/migrations/001_initial_schema.sql#L40-L49)

## Detailed Component Analysis

### SSE Stream Route: Real-Time Data Ingestion
The SSE route establishes a long-lived connection that:
- Sends an initial state payload containing the current launch buffer.
- Periodically emits either a breaking drop or a heartbeat.
- Handles client disconnects by clearing intervals and closing the controller.
- Supports POST injection to prepend new launches into the in-memory ring buffer capped at 50 entries.

```mermaid
flowchart TD
Start(["GET /api/stream/launches"]) --> Encoder["Create TextEncoder"]
Encoder --> Stream["Create ReadableStream"]
Stream --> InitialPayload["Send INITIAL_STATE with dynamicLaunches"]
InitialPayload --> Interval["Set 10s interval"]
Interval --> CheckDrop{"Counter % 3 == 0<br/>and poolIndex < length?"}
CheckDrop --> |Yes| BreakingDrop["Send BREAKING_DROP"]
CheckDrop --> |No| Heartbeat["Send HEARTBEAT"]
BreakingDrop --> Interval
Heartbeat --> Interval
Interval --> Abort{"Client abort?"}
Abort --> |Yes| Close["Clear interval and close stream"]
Abort --> |No| Interval
```

**Diagram sources**
- [app/api/stream/launches/route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)

**Section sources**
- [app/api/stream/launches/route.ts:5-8](file://app/api/stream/launches/route.ts#L5-L8)
- [app/api/stream/launches/route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [app/api/stream/launches/route.ts:193-224](file://app/api/stream/launches/route.ts#L193-L224)

### Dashboard Page: State Management and Reconnection Logic
The dashboard component:
- Initializes launches and valuations from seed data.
- Connects to the SSE stream using `EventSource`.
- Parses incoming messages and updates state accordingly.
- Implements exponential backoff reconnection with a maximum attempt limit.
- Provides bookmarking handlers that integrate with the vault hook and toast feedback.

```mermaid
sequenceDiagram
participant Page as "Dashboard Page"
participant EventSource as "EventSource"
participant SSE as "SSE Route"
participant Vault as "useVault Hook"
Page->>EventSource : Connect to /api/stream/launches
EventSource->>SSE : GET stream
SSE-->>EventSource : INITIAL_STATE
EventSource-->>Page : Parse INITIAL_STATE
Page->>Page : setLaunches(newItems)
SSE-->>EventSource : BREAKING_DROP
EventSource-->>Page : Parse BREAKING_DROP
Page->>Page : setIncomingLiveDrop(drop)
Page->>Vault : toggleBookmark(...)
Vault-->>Page : added | removed
Page->>Page : pushToast(...)
```

**Diagram sources**
- [app/page.tsx:80-142](file://app/page.tsx#L80-L142)
- [app/page.tsx:164-209](file://app/page.tsx#L164-L209)
- [app/api/stream/launches/route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)

**Section sources**
- [app/page.tsx:54-66](file://app/page.tsx#L54-L66)
- [app/page.tsx:80-142](file://app/page.tsx#L80-L142)
- [app/page.tsx:164-209](file://app/page.tsx#L164-L209)

### Teardown REST Route: AI Summarization Pipeline
The teardown endpoint:
- Accepts executive name, company name, and raw transcript/text.
- Attempts to call Groq with a system prompt requesting structured JSON output.
- Returns parsed teardown data if successful.
- Falls back to a deterministic local engine if Groq is unavailable or fails.
- Wraps errors in a consistent JSON error response.

```mermaid
flowchart TD
Request["POST /api/teardown"] --> Validate["Parse JSON body"]
Validate --> CheckKey{"Groq API Key Configured?"}
CheckKey --> |Yes| CallGroq["Call Groq Chat Completions"]
CallGroq --> GroqOK{"Response OK?"}
GroqOK --> |Yes| ParseJSON["Parse structured teardown JSON"]
ParseJSON --> ReturnSuccess["Return success with teardown"]
GroqOK --> |No| Fallback["Use local fallback engine"]
CheckKey --> |No| Fallback
Fallback --> ReturnFallback["Return fallback teardown"]
ReturnSuccess --> End(["End"])
ReturnFallback --> End
```

**Diagram sources**
- [app/api/teardown/route.ts:11-79](file://app/api/teardown/route.ts#L11-L79)

**Section sources**
- [app/api/teardown/route.ts:5-9](file://app/api/teardown/route.ts#L5-L9)
- [app/api/teardown/route.ts:11-79](file://app/api/teardown/route.ts#L11-L79)

### Founder Vault Hook: Local-First Data Strategy
The vault hook implements a local-first approach:
- Loads items from localStorage on mount; if none exist, initializes default items.
- Optionally fetches remote items from Supabase in the background without overriding local state.
- Persists all mutations to localStorage immediately.
- Attempts asynchronous Supabase inserts after adding items.
- Provides export functions for JSON and Markdown, plus print support.

```mermaid
flowchart TD
Mount["Mount useVault"] --> LoadLocal["Read localStorage"]
LoadLocal --> HasItems{"Items exist?"}
HasItems --> |Yes| SetState["Set items from storage"]
HasItems --> |No| InitDefaults["Initialize DEFAULT_ITEMS"]
InitDefaults --> SaveDefaults["Save defaults to localStorage"]
SetState --> CheckSupa{"Supabase configured?"}
SaveDefaults --> CheckSupa
CheckSupa --> |Yes| FetchRemote["Fetch founder_vault rows"]
CheckSupa --> |No| Ready["Ready"]
FetchRemote --> Ready
Ready --> AddItem["addItem(...)"]
AddItem --> PersistLocal["Persist to localStorage"]
PersistLocal --> TrySync["Try supabase.insert(...)"]
TrySync --> Done["Done"]
```

**Diagram sources**
- [lib/useVault.ts:43-76](file://lib/useVault.ts#L43-L76)
- [lib/useVault.ts:88-115](file://lib/useVault.ts#L88-L115)
- [lib/useVault.ts:163-213](file://lib/useVault.ts#L163-L213)

**Section sources**
- [lib/useVault.ts:7-41](file://lib/useVault.ts#L7-L41)
- [lib/useVault.ts:43-76](file://lib/useVault.ts#L43-L76)
- [lib/useVault.ts:78-115](file://lib/useVault.ts#L78-L115)
- [lib/useVault.ts:163-213](file://lib/useVault.ts#L163-L213)

### Supabase Client Configuration: Conditional Initialization
The Supabase module:
- Reads environment variables for URL and anon key.
- Exposes a boolean flag indicating whether Supabase is properly configured.
- Creates a client instance only when configuration is valid.
- Catches initialization errors and logs warnings.

**Section sources**
- [lib/supabase.ts:1-28](file://lib/supabase.ts#L1-L28)

### UI Components: Presentation Layer
- **Hero Launchpad**: Displays the featured launch and valuation card, integrates bookmarking callbacks, and renders formatted specs and market impact.
- **Founder Vault Drawer**: Renders saved items, folder filtering, copy-to-clipboard, deletion, and export actions. It reflects local-first storage status in its footer.

**Section sources**
- [components/HeroLaunchpad.tsx:18-36](file://components/HeroLaunchpad.tsx#L18-L36)
- [components/HeroLaunchpad.tsx:47-200](file://components/HeroLaunchpad.tsx#L47-L200)
- [components/HeroLaunchpad.tsx:204-341](file://components/HeroLaunchpad.tsx#L204-L341)
- [components/FounderVault.tsx:21-37](file://components/FounderVault.tsx#L21-L37)
- [components/FounderVault.tsx:68-171](file://components/FounderVault.tsx#L68-L171)
- [components/FounderVault.tsx:173-280](file://components/FounderVault.tsx#L173-L280)

## Dependency Analysis
TitanPulse’s dependencies form clear layers:
- **Types**: Shared TypeScript interfaces define contracts for launches, valuations, vault items, and ticker items.
- **Seed Data**: Initial datasets provide realistic content for development and demo modes.
- **API Routes**: SSE and teardown endpoints depend on environment variables and external services.
- **Hooks and Utilities**: Vault hook depends on localStorage and optional Supabase client.
- **Components**: UI components consume typed data and invoke hooks for state mutations.

```mermaid
graph LR
Types["lib/types.ts"] --> InitialData["lib/initialData.ts"]
Types --> SSERoute["app/api/stream/launches/route.ts"]
Types --> Dashboard["app/page.tsx"]
InitialData --> Dashboard
Dashboard --> Hero["components/HeroLaunchpad.tsx"]
Dashboard --> VaultDrawer["components/FounderVault.tsx"]
Dashboard --> VaultHook["lib/useVault.ts"]
VaultHook --> SupabaseClient["lib/supabase.ts"]
SupabaseClient --> Schema["supabase/migrations/001_initial_schema.sql"]
```

**Diagram sources**
- [lib/types.ts:1-77](file://lib/types.ts#L1-L77)
- [lib/initialData.ts:1-287](file://lib/initialData.ts#L1-L287)
- [app/api/stream/launches/route.ts:1-4](file://app/api/stream/launches/route.ts#L1-L4)
- [app/page.tsx:1-14](file://app/page.tsx#L1-L14)
- [components/HeroLaunchpad.tsx:1-16](file://components/HeroLaunchpad.tsx#L1-L16)
- [components/FounderVault.tsx:1-19](file://components/FounderVault.tsx#L1-L19)
- [lib/useVault.ts:1-5](file://lib/useVault.ts#L1-L5)
- [lib/supabase.ts:1-28](file://lib/supabase.ts#L1-L28)
- [supabase/migrations/001_initial_schema.sql:1-49](file://supabase/migrations/001_initial_schema.sql#L1-L49)

**Section sources**
- [lib/types.ts:1-77](file://lib/types.ts#L1-L77)
- [lib/initialData.ts:1-287](file://lib/initialData.ts#L1-L287)
- [app/api/stream/launches/route.ts:1-4](file://app/api/stream/launches/route.ts#L1-L4)
- [app/page.tsx:1-14](file://app/page.tsx#L1-L14)

## Performance Considerations
- **SSE Stream Efficiency**: The SSE route uses a `ReadableStream` with a fixed interval and bounded in-memory buffer to avoid unbounded growth. Heartbeats maintain connection liveness without excessive payloads.
- **Reconnection Backoff**: The dashboard applies exponential backoff capped at a maximum delay and attempt count to prevent thundering herds during outages.
- **Local-First Rendering**: The vault hook prioritizes localStorage reads, ensuring immediate UI responsiveness even when Supabase is offline.
- **Conditional Supabase Initialization**: The Supabase client is created only when environment variables are valid, reducing unnecessary network overhead.
- **Structured Teardown Responses**: The teardown endpoint returns pre-defined fallback structures when external LLM calls fail, minimizing latency spikes.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- **SSE Connection Failures**: If the dashboard cannot connect to `/api/stream/launches`, check network connectivity and server availability. The dashboard will transition to `offline` after exceeding the retry threshold.
- **Malformed SSE Messages**: The dashboard ignores malformed wire frames by catching parsing errors, preventing crashes but potentially hiding invalid payloads.
- **Supabase Not Initialized**: If environment variables are missing or invalid, the Supabase client remains null. The vault hook will still function locally but will not sync to the cloud.
- **Teardown Endpoint Errors**: If Groq API calls fail or environment variables are missing, the endpoint returns a fallback teardown. Inspect server logs for warnings about fallback triggers.
- **Vault Sync Failures**: Asynchronous Supabase insert calls in the vault hook swallow errors intentionally. Verify Supabase permissions and RLS policies if remote items do not appear.

**Section sources**
- [app/page.tsx:121-132](file://app/page.tsx#L121-L132)
- [app/page.tsx:87-104](file://app/page.tsx#L87-L104)
- [lib/supabase.ts:6-11](file://lib/supabase.ts#L6-L11)
- [app/api/teardown/route.ts:45-53](file://app/api/teardown/route.ts#L45-L53)
- [lib/useVault.ts:101-111](file://lib/useVault.ts#L101-L111)

## Conclusion
TitanPulse’s data flow architecture balances real-time responsiveness with resilient local-first storage. The SSE stream delivers live intelligence, the teardown endpoint provides structured AI summaries with graceful fallbacks, and the vault hook ensures user data persists locally before attempting cloud sync. By combining robust error handling, conditional service initialization, and clear type contracts, TitanPulse maintains consistency and performance across diverse operational environments.

[No sources needed since this section summarizes without analyzing specific files]