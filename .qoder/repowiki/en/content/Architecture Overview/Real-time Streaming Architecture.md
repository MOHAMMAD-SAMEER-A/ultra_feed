# Real-time Streaming Architecture

<cite>
**Referenced Files in This Document**
- [route.ts](file://app/api/stream/launches/route.ts)
- [page.tsx](file://app/page.tsx)
- [types.ts](file://lib/types.ts)
- [initialData.ts](file://lib/initialData.ts)
- [LiveWireBanner.tsx](file://components/LiveWireBanner.tsx)
- [HeroLaunchpad.tsx](file://components/HeroLaunchpad.tsx)
- [hooks.ts](file://lib/hooks.ts)
- [route.ts](file://app/api/teardown/route.ts)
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
This document explains TitanPulse’s real-time streaming architecture built on Server-Sent Events (SSE). It focuses on the server-side SSE endpoint that emits CEO announcements and heartbeat frames, and the client-side connection lifecycle using the browser EventSource API. It also documents how incoming events are transformed into React state updates, how UI components react to live drops, and what fallbacks and debugging strategies are available for production-grade reliability.

The system is designed around a simple but robust contract:
- The server streams structured JSON events over `text/event-stream`.
- The client connects with `EventSource`, handles initial state and breaking drops, and reconnects with exponential backoff.
- UI state is updated immutably, deduplicating by event identifiers to avoid duplicate cards or banner notifications.

## Project Structure
TitanPulse uses a Next.js App Router layout with a focused streaming route under `app/api/stream/launches`. The dashboard page owns the SSE connection, while presentational components render the live wire banner, hero launchpad, and valuation radar.

```mermaid
graph TB
Client["Browser Client"] --> Page["Next.js Page<br/>app/page.tsx"]
Page --> EventSource["EventSource API"]
EventSource --> SSE["SSE Endpoint<br/>app/api/stream/launches/route.ts"]
SSE --> Buffer["In-memory Launch Buffer"]
Page --> State["React State<br/>launches, valuations, connectionState"]
State --> Banner["LiveWireBanner.tsx"]
State --> Hero["HeroLaunchpad.tsx"]
Page --> TeardownAPI["Teardown API<br/>app/api/teardown/route.ts"]
```

**Diagram sources**
- [page.tsx:80-142](file://app/page.tsx#L80-L142)
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [LiveWireBanner.tsx:15-82](file://components/LiveWireBanner.tsx#L15-L82)
- [HeroLaunchpad.tsx:28-346](file://components/HeroLaunchpad.tsx#L28-L346)
- [route.ts:11-79](file://app/api/teardown/route.ts#L11-L79)

**Section sources**
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [page.tsx:54-142](file://app/page.tsx#L54-L142)

## Core Components
- SSE Stream Endpoint: Emits an initial state payload, periodic heartbeats, and curated breaking drops. It supports manual injection via POST to update the in-memory buffer.
- Client Connection Manager: Uses `EventSource` to connect, parse messages, update React state, and manage reconnection with exponential backoff.
- Live Wire Banner: Displays the latest breaking drop with auto-dismiss behavior.
- Hero Launchpad: Renders the featured CEO launch and startup valuation card; it consumes the same data types as the stream.
- Type Contracts: Shared TypeScript interfaces define the shape of launches, valuations, and related metadata.

**Section sources**
- [route.ts:11-224](file://app/api/stream/launches/route.ts#L11-L224)
- [page.tsx:80-142](file://app/page.tsx#L80-L142)
- [LiveWireBanner.tsx:15-82](file://components/LiveWireBanner.tsx#L15-L82)
- [HeroLaunchpad.tsx:28-346](file://components/HeroLaunchpad.tsx#L28-L346)
- [types.ts:1-77](file://lib/types.ts#L1-L77)

## Architecture Overview
The SSE pipeline consists of three layers:
- Transport Layer: HTTP long-lived stream with `Content-Type: text/event-stream`.
- Event Layer: Structured JSON payloads with typed event names (`INITIAL_STATE`, `BREAKING_DROP`, `HEARTBEAT`).
- Presentation Layer: React state updates and component rendering.

```mermaid
sequenceDiagram
participant Browser as "Browser"
participant Page as "Page Component"
participant ES as "EventSource"
participant SSE as "SSE Route"
participant Buffer as "In-memory Buffer"
Browser->>Page : Mount Dashboard
Page->>ES : Connect to "/api/stream/launches"
ES-->>SSE : GET /api/stream/launches
SSE->>Buffer : Read INITIAL_CEO_LAUNCHES
SSE-->>ES : data : { type : "INITIAL_STATE", launches }
ES-->>Page : onmessage(INITIAL_STATE)
Page->>Page : setLaunches(deduplicate by id)
loop Every 10 seconds
SSE->>SSE : Interval Tick
alt Breaking Drop Available
SSE-->>ES : data : { type : "BREAKING_DROP", drop }
ES-->>Page : onmessage(BREAKING_DROP)
Page->>Page : prepend drop if new
Page->>Page : setIncomingLiveDrop(drop)
else Heartbeat
SSE-->>ES : data : { type : "HEARTBEAT", timestamp }
ES-->>Page : onmessage(HEARTBEAT)
Page->>Page : Ignore or log
end
end
Note over Page,ES : Reconnect on error with exponential backoff
```

**Diagram sources**
- [route.ts:14-180](file://app/api/stream/launches/route.ts#L14-L180)
- [page.tsx:87-142](file://app/page.tsx#L87-L142)

## Detailed Component Analysis

### SSE Endpoint: `app/api/stream/launches/route.ts`
Responsibilities:
- Establish a long-lived stream with proper headers.
- Emit an initial state containing the current launch buffer.
- Periodically emit either a breaking drop or a heartbeat.
- Clean up timers and close the controller when the client disconnects.
- Accept manual injection via POST to push new launches into the buffer.

Key behaviors:
- Initial payload: `{ type: "INITIAL_STATE", timestamp, launches }`.
- Breaking drops: `{ type: "BREAKING_DROP", drop }` emitted every third tick from a curated pool.
- Heartbeats: `{ type: "HEARTBEAT", timestamp, activeConnections }` emitted otherwise.
- Cleanup: Listens to `request.signal.abort` to clear intervals and close the controller.
- Manual injection: POST handler constructs a `CeoLaunch`, inserts at the head of the buffer, caps size at 50, and returns success.

Error handling:
- Abort handling ensures no memory leaks after client disconnect.
- POST error path returns a 400 response with an error message.

Connection management:
- Uses `ReadableStream` controller to enqueue encoded SSE frames.
- Sets `Cache-Control: no-cache, no-transform` and `Connection: keep-alive`.

```mermaid
flowchart TD
Start(["GET /api/stream/launches"]) --> Init["Create TextEncoder and ReadableStream"]
Init --> InitialPayload["Enqueue INITIAL_STATE with launches"]
InitialPayload --> Interval["Start 10s interval"]
Interval --> Tick{"Every 10s"}
Tick --> |Every 3rd tick & pool not empty| EmitBreaking["Enqueue BREAKING_DROP"]
Tick --> |Otherwise| EmitHeartbeat["Enqueue HEARTBEAT"]
EmitBreaking --> Tick
EmitHeartbeat --> Tick
Tick --> AbortCheck{"Client aborted?"}
AbortCheck --> |Yes| Cleanup["Clear interval, close controller"]
AbortCheck --> |No| Tick
Cleanup --> End(["Stream Closed"])
```

**Diagram sources**
- [route.ts:14-180](file://app/api/stream/launches/route.ts#L14-L180)

**Section sources**
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [route.ts:193-224](file://app/api/stream/launches/route.ts#L193-L224)

### Client Connection Manager: `app/page.tsx`
Responsibilities:
- Initialize React state with initial data.
- Connect to the SSE endpoint using `EventSource`.
- Parse incoming messages and update state immutably.
- Manage connection lifecycle: connecting, live, reconnecting, offline.
- Provide manual simulation and toast feedback.

Connection lifecycle:
- On mount, create `EventSource('/api/stream/launches')`.
- `onopen`: reset attempt counter and set connection state to `live`.
- `onmessage`: parse JSON and dispatch based on `type`.
- `onerror`: close existing source, increment attempts, schedule reconnect with exponential backoff capped at 15 seconds.
- Cleanup: abort pending retries and close the source on unmount.

Message handling:
- `INITIAL_STATE`: Deduplicate by `id` and prepend new items.
- `BREAKING_DROP`: Prepend unique drop and set `incomingLiveDrop` for banner display.
- Malformed frames are ignored safely.

Reconnection strategy:
- Exponential backoff: delay = min(1000 * 2^(attempts - 1), 15000).
- After more than five failed attempts, mark connection as `offline`.

Manual injection:
- Builds a mock `CeoLaunch`, updates local state immediately, shows a toast, and calls POST `/api/stream/launches` to persist into the server buffer.

```mermaid
sequenceDiagram
participant Page as "Page Component"
participant ES as "EventSource"
participant SSE as "SSE Route"
Page->>ES : new EventSource("/api/stream/launches")
ES-->>SSE : GET /api/stream/launches
SSE-->>ES : INITIAL_STATE
ES-->>Page : onmessage(INITIAL_STATE)
Page->>Page : setLaunches(deduplicate)
SSE-->>ES : BREAKING_DROP
ES-->>Page : onmessage(BREAKING_DROP)
Page->>Page : setLaunches(prepend if new)
Page->>Page : setIncomingLiveDrop(drop)
ES-->>Page : onerror()
Page->>Page : attempts++
Page->>Page : setTimeout(connect, exponentialBackoff)
```

**Diagram sources**
- [page.tsx:80-142](file://app/page.tsx#L80-L142)
- [route.ts:14-180](file://app/api/stream/launches/route.ts#L14-L180)

**Section sources**
- [page.tsx:54-142](file://app/page.tsx#L54-L142)
- [page.tsx:211-290](file://app/page.tsx#L211-L290)

### Live Wire Banner: `components/LiveWireBanner.tsx`
Responsibilities:
- Display the latest breaking drop with a visual countdown bar.
- Auto-dismiss after a fixed duration.
- Provide actions to view the drop or dismiss it.

Behavior:
- When `latestDrop` changes, start a timer to call `onDismiss`.
- If `latestDrop` is null, render nothing.
- Provides accessible roles and labels for screen readers.

**Section sources**
- [LiveWireBanner.tsx:15-82](file://components/LiveWireBanner.tsx#L15-L82)

### Hero Launchpad: `components/HeroLaunchpad.tsx`
Responsibilities:
- Render the featured CEO launch and startup valuation.
- Show relative time indicators and share/bookmark actions.
- Consume shared types for consistent UI structure.

Note:
- This component does not directly handle SSE; it receives props from the page component.

**Section sources**
- [HeroLaunchpad.tsx:28-346](file://components/HeroLaunchpad.tsx#L28-L346)

### Data Types: `lib/types.ts`
Responsibilities:
- Define shared interfaces for `CeoLaunch`, `StartupValuation`, and related structures.
- Ensure type safety across server and client boundaries.

Key types:
- `CeoLaunch`: Represents a CEO announcement with specs, market impact, and timestamps.
- `StartupValuation`: Represents valuation comps, founder profiles, and tactical playbooks.

**Section sources**
- [types.ts:1-77](file://lib/types.ts#L1-L77)

### Initial Data: `lib/initialData.ts`
Responsibilities:
- Provide seed data for launches and valuations used during SSR and as defaults.
- Serve as the baseline for the in-memory buffer and UI previews.

Usage:
- Imported by the SSE route to initialize the dynamic buffer.
- Used by the page component to initialize React state.

**Section sources**
- [initialData.ts:1-287](file://lib/initialData.ts#L1-L287)

### Hooks: `lib/hooks.ts`
Responsibilities:
- Provide utilities like `useRelativeNow` for ticking clocks without hydration mismatches.
- Provide scroll locking helpers for dialogs/drawers.

Relevance:
- Used by presentational components to render relative timestamps and manage UX states.

**Section sources**
- [hooks.ts:1-36](file://lib/hooks.ts#L1-L36)

### Teardown API: `app/api/teardown/route.ts`
Responsibilities:
- Accept executive statements and produce structured teardown summaries.
- Prefer Groq Llama model when configured; otherwise fall back to a deterministic local engine.

Fallback mechanism:
- If Groq key is missing or inference fails, return a stable fallback object with headline, breakthrough, shockwave, and specs.

Error handling:
- Returns 500 status on unexpected errors.

**Section sources**
- [route.ts:11-79](file://app/api/teardown/route.ts#L11-L79)

## Dependency Analysis
The streaming architecture has clear separation between transport, event processing, and presentation. Coupling is minimized through shared types and explicit event contracts.

```mermaid
graph LR
Types["lib/types.ts"] --> SSE["app/api/stream/launches/route.ts"]
Types --> Page["app/page.tsx"]
Initial["lib/initialData.ts"] --> SSE
Initial --> Page
Page --> Banner["components/LiveWireBanner.tsx"]
Page --> Hero["components/HeroLaunchpad.tsx"]
Page --> Hooks["lib/hooks.ts"]
Page --> Teardown["app/api/teardown/route.ts"]
```

**Diagram sources**
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [initialData.ts:1-287](file://lib/initialData.ts#L1-L287)
- [route.ts:11-224](file://app/api/stream/launches/route.ts#L11-L224)
- [page.tsx:54-142](file://app/page.tsx#L54-L142)
- [LiveWireBanner.tsx:15-82](file://components/LiveWireBanner.tsx#L15-L82)
- [HeroLaunchpad.tsx:28-346](file://components/HeroLaunchpad.tsx#L28-L346)
- [hooks.ts:1-36](file://lib/hooks.ts#L1-L36)
- [route.ts:11-79](file://app/api/teardown/route.ts#L11-L79)

**Section sources**
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [initialData.ts:1-287](file://lib/initialData.ts#L1-L287)
- [route.ts:11-224](file://app/api/stream/launches/route.ts#L11-L224)
- [page.tsx:54-142](file://app/page.tsx#L54-L142)

## Performance Considerations
- Stream framing: Use `TextEncoder` and direct `controller.enqueue` to minimize serialization overhead.
- Event frequency: Breakings are throttled to one per three ticks (every ~30 seconds), reducing UI churn.
- Deduplication: Client-side Set-based ID checks prevent duplicate cards and redundant renders.
- Backoff cap: Reconnection delays are capped to avoid excessive retry storms.
- Memory bounds: In-memory buffer is capped at 50 entries to prevent unbounded growth.
- Rendering efficiency: Components receive stable props; only necessary state slices update.

Recommendations:
- Consider batching multiple small events into a single frame if high-frequency updates increase.
- Add server-side connection metrics (e.g., active connections count) to monitor load.
- Introduce compression for large payloads if needed, though current payloads are small.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and strategies:
- No initial state received:
  - Verify SSE headers include `Content-Type: text/event-stream` and `Cache-Control: no-cache`.
  - Check network tab for stream establishment and first frame.
- Missing breaking drops:
  - Confirm interval logic and pool index progression.
  - Validate that `dynamicLaunches` buffer is not empty and POST injection works.
- Frequent reconnects:
  - Inspect `onerror` handler and backoff calculation.
  - Ensure client-side cleanup prevents duplicate connections.
- Duplicate cards:
  - Verify client-side deduplication by `id` before prepending.
- Banner not showing:
  - Ensure `incomingLiveDrop` is set on `BREAKING_DROP` and banner auto-dismiss is not prematurely clearing state.

Debugging tips:
- Log parsed event payloads in the client `onmessage` handler to inspect structure.
- Use browser DevTools Network panel to watch SSE frames and timing.
- Test manual injection via POST to confirm server buffer updates and stream propagation.
- For teardown API, check environment variables and fallback behavior when external keys are missing.

**Section sources**
- [route.ts:14-180](file://app/api/stream/launches/route.ts#L14-L180)
- [page.tsx:87-142](file://app/page.tsx#L87-L142)
- [LiveWireBanner.tsx:20-25](file://components/LiveWireBanner.tsx#L20-L25)
- [route.ts:193-224](file://app/api/stream/launches/route.ts#L193-L224)
- [route.ts:11-79](file://app/api/teardown/route.ts#L11-L79)

## Conclusion
TitanPulse’s SSE-based streaming architecture delivers real-time CEO announcements and contextual intelligence with a clean separation of concerns. The server emits structured events over a long-lived HTTP stream, while the client manages connection resilience and updates React state efficiently. Presentational components consume these updates to provide immediate user feedback. With careful deduplication, bounded buffers, and exponential backoff, the system remains performant and reliable under typical usage patterns. Fallback mechanisms in related APIs ensure graceful degradation when external services are unavailable.

[No sources needed since this section summarizes without analyzing specific files]