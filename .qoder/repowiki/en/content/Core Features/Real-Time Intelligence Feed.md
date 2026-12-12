# Real-Time Intelligence Feed

<cite>
**Referenced Files in This Document**
- [app/page.tsx](file://app/page.tsx)
- [app/api/stream/launches/route.ts](file://app/api/stream/launches/route.ts)
- [components/LiveWireBanner.tsx](file://components/LiveWireBanner.tsx)
- [components/ExecutiveTopBar.tsx](file://components/ExecutiveTopBar.tsx)
- [lib/types.ts](file://lib/types.ts)
- [lib/initialData.ts](file://lib/initialData.ts)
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
This document explains the real-time intelligence feed system that streams CEO announcements and market-style updates using Server-Sent Events (SSE). It covers the SSE endpoint architecture, connection management, event handling patterns, error recovery, and how the LiveWireBanner component displays breaking news with auto-dismiss behavior. It also includes practical guidance for establishing SSE connections, handling different event types, managing connection state, and considerations for performance and browser compatibility.

## Project Structure
The real-time feed is implemented as a Next.js application:
- A server route under app/api/stream/launches serves an SSE stream.
- The root page manages EventSource lifecycle, connection state, and UI updates.
- LiveWireBanner renders breaking news notifications with auto-dismiss.
- ExecutiveTopBar visualizes live connection status and provides search/navigation.
- Shared types define the data model for CEO launches and related entities.

```mermaid
graph TB
Client["Browser Client<br/>Next.js Page"] --> API["Server Route<br/>/api/stream/launches"]
Client --> Banner["LiveWireBanner<br/>Breaking News UI"]
Client --> TopBar["ExecutiveTopBar<br/>Connection Status"]
API --> Types["CeoLaunch Type Model"]
Client --> Types
```

**Diagram sources**
- [app/page.tsx:80-142](file://app/page.tsx#L80-L142)
- [app/api/stream/launches/route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [components/LiveWireBanner.tsx:15-82](file://components/LiveWireBanner.tsx#L15-L82)
- [components/ExecutiveTopBar.tsx:263-280](file://components/ExecutiveTopBar.tsx#L263-L280)
- [lib/types.ts:6-21](file://lib/types.ts#L6-L21)

**Section sources**
- [app/page.tsx:1-455](file://app/page.tsx#L1-L455)
- [app/api/stream/launches/route.ts:1-226](file://app/api/stream/launches/route.ts#L1-L226)
- [components/LiveWireBanner.tsx:1-83](file://components/LiveWireBanner.tsx#L1-L83)
- [components/ExecutiveTopBar.tsx:1-429](file://components/ExecutiveTopBar.tsx#L1-L429)
- [lib/types.ts:1-77](file://lib/types.ts#L1-L77)
- [lib/initialData.ts:1-287](file://lib/initialData.ts#L1-L287)

## Core Components
- SSE Server Endpoint (/api/stream/launches):
  - Returns a streaming response with text/event-stream.
  - Sends an initial INITIAL_STATE payload containing the current list of CEO launches.
  - Periodically emits BREAKING_DROP events simulating breaking executive announcements.
  - Emits HEARTBEAT events to keep the connection alive and provide basic liveness info.
  - Supports POST injection to add new drops into the in-memory ring buffer.

- Client Connection Manager (page.tsx):
  - Establishes an EventSource to /api/stream/launches.
  - Handles INITIAL_STATE by merging new launches without duplicates.
  - Handles BREAKING_DROP by prepending unique items and showing them in the banner.
  - Implements exponential backoff reconnection on errors.
  - Tracks connection states: connecting, live, reconnecting, offline.

- LiveWireBanner:
  - Displays the latest breaking drop with a “BREAKING CEO WIRE” label.
  - Auto-dismisses after a fixed interval.
  - Provides actions to inspect or dismiss the notification.

- ExecutiveTopBar:
  - Visualizes connection status with a labeled pill and ping indicator.
  - Uses a configuration map to render appropriate labels and colors per state.

**Section sources**
- [app/api/stream/launches/route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [app/page.tsx:80-142](file://app/page.tsx#L80-L142)
- [components/LiveWireBanner.tsx:15-82](file://components/LiveWireBanner.tsx#L15-L82)
- [components/ExecutiveTopBar.tsx:29-61](file://components/ExecutiveTopBar.tsx#L29-L61)

## Architecture Overview
The SSE pipeline connects the client’s EventSource to a Node-based Next.js route that streams JSON-encoded events. The client parses event payloads and updates local state, which drives UI components like the banner and top bar.

```mermaid
sequenceDiagram
participant Browser as "Browser"
participant Page as "Page Component"
participant ES as "EventSource"
participant API as "Stream Route"
participant Banner as "LiveWireBanner"
participant TopBar as "ExecutiveTopBar"
Browser->>Page : Mount dashboard
Page->>ES : Connect to "/api/stream/launches"
ES-->>API : HTTP GET (text/event-stream)
API-->>ES : INITIAL_STATE { launches }
ES-->>Page : message(INITIAL_STATE)
Page->>Page : Merge launches (dedupe by id)
API-->>ES : BREAKING_DROP { drop }
ES-->>Page : message(BREAKING_DROP)
Page->>Page : Prepend drop if unique
Page->>Banner : Set latestDrop
API-->>ES : HEARTBEAT { timestamp }
ES-->>Page : message(HEARTBEAT)
Note over Page,Banner : UI updates reflect live wire
```

**Diagram sources**
- [app/page.tsx:80-142](file://app/page.tsx#L80-L142)
- [app/api/stream/launches/route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [components/LiveWireBanner.tsx:15-82](file://components/LiveWireBanner.tsx#L15-L82)

## Detailed Component Analysis

### SSE Server Endpoint (/api/stream/launches)
Responsibilities:
- Initialize a ReadableStream and send an INITIAL_STATE event with the current launch list.
- Emit periodic BREAKING_DROP events from a curated pool, ensuring each drop is broadcast at most once per connection.
- Emit HEARTBEAT events every few seconds to maintain connection liveness.
- Handle client disconnect via request signal abort to clean up intervals and close the controller.
- Provide a POST endpoint to inject new drops into the in-memory ring buffer, capped at a maximum size.

Key implementation details:
- Content-Type is set to text/event-stream; Cache-Control prevents caching; Connection is keep-alive.
- Each event is encoded as a standard SSE data frame with double newline termination.
- The simulated drop pool uses stable IDs so clients can deduplicate across connections.

```mermaid
flowchart TD
Start(["GET /api/stream/launches"]) --> Init["Initialize TextEncoder & ReadableStream"]
Init --> Initial["Send INITIAL_STATE with current launches"]
Initial --> Interval["Start interval timer"]
Interval --> Check{"Counter % 3 == 0<br/>and more drops?"}
Check --> |Yes| Drop["Encode BREAKING_DROP event"]
Check --> |No| Heartbeat["Encode HEARTBEAT event"]
Drop --> Interval
Heartbeat --> Interval
Interval --> Abort{"Client disconnected?"}
Abort --> |Yes| Cleanup["Clear interval & close controller"]
Abort --> |No| Interval
```

**Diagram sources**
- [app/api/stream/launches/route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)

**Section sources**
- [app/api/stream/launches/route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [app/api/stream/launches/route.ts:193-224](file://app/api/stream/launches/route.ts#L193-L224)

### Client Connection Management (page.tsx)
Responsibilities:
- Create and manage an EventSource instance.
- Parse incoming messages and handle INITIAL_STATE and BREAKING_DROP events.
- Maintain a deduplicated list of launches and show the latest drop in the banner.
- Implement exponential backoff reconnection with a maximum attempt threshold.
- Update connection state to reflecting connecting, live, reconnecting, or offline.

Event handling patterns:
- INITIAL_STATE: Merges new launches while preserving existing order and avoiding duplicates.
- BREAKING_DROP: Prepends the drop only if it does not already exist; sets incomingLiveDrop for banner display.
- Error handling: Closes the EventSource on error, increments attempts, schedules retry with exponential delay, caps retries, and transitions to offline state when exceeded.

```mermaid
flowchart TD
Enter(["useEffect mount"]) --> Connect["Create EventSource('/api/stream/launches')"]
Connect --> OnOpen["onopen -> set 'live'"]
Connect --> OnMessage["onmessage -> parse JSON"]
OnMessage --> TypeCheck{"data.type"}
TypeCheck --> |INITIAL_STATE| Merge["Merge launches (dedupe by id)"]
TypeCheck --> |BREAKING_DROP| Prepend["Prepend drop if unique<br/>Set incomingLiveDrop"]
OnMessage --> TryCatch["Try/catch malformed frames"]
Connect --> OnError["onerror -> close, increment attempts,<br/>schedule retry with exponential backoff"]
OnError --> Attempts{"Attempts > 5?"}
Attempts --> |Yes| Offline["Set 'offline'"]
Attempts --> |No| Retry["setTimeout(connect, delay)"]
Connect --> Cleanup["Unmount -> dispose, clear timers, close ES"]
```

**Diagram sources**
- [app/page.tsx:80-142](file://app/page.tsx#L80-L142)

**Section sources**
- [app/page.tsx:80-142](file://app/page.tsx#L80-L142)

### LiveWireBanner Component
Responsibilities:
- Render a breaking news notification with a “BREAKING CEO WIRE” label and executive/company metadata.
- Auto-dismiss the notification after a fixed duration.
- Provide buttons to view details or dismiss the banner.

Auto-dismiss logic:
- Uses useEffect to schedule a timeout when latestDrop changes.
- Clears previous timeouts on cleanup to avoid stale dismissals.

Accessibility:
- Uses role="status" and aria-live="polite" to announce updates to assistive technologies.

```mermaid
flowchart TD
PropChange["latestDrop prop changes"] --> HasDrop{"Has drop?"}
HasDrop --> |No| Hide["Return null (no banner)"]
HasDrop --> |Yes| Timer["Set timeout(AUTO_DISMISS_MS) -> onDismiss"]
Timer --> Render["Render banner UI"]
Render --> Actions{"User clicks"}
Actions --> |Inspect| View["Call onView(latestDrop)"]
Actions --> |Dismiss| Dismiss["Call onDismiss()"]
View --> ClearTimer["Cleanup timer on unmount"]
Dismiss --> ClearTimer
```

**Diagram sources**
- [components/LiveWireBanner.tsx:15-82](file://components/LiveWireBanner.tsx#L15-L82)

**Section sources**
- [components/LiveWireBanner.tsx:15-82](file://components/LiveWireBanner.tsx#L15-L82)

### ExecutiveTopBar Connection Status
Responsibilities:
- Display a connection status pill indicating SSE connectivity.
- Map connection states to labels, sub-labels, dot color, pill styling, and ping animation.

Status mapping:
- connecting: SYNCING / SSE with amber dot and ping.
- live: LIVE FEED / SSE with emerald dot and ping.
- reconnecting: RECONNECTING / SSE with amber dot and ping.
- offline: OFFLINE MODE / LOCAL with gray dot and no ping.

**Section sources**
- [components/ExecutiveTopBar.tsx:29-61](file://components/ExecutiveTopBar.tsx#L29-L61)
- [components/ExecutiveTopBar.tsx:263-280](file://components/ExecutiveTopBar.tsx#L263-L280)

## Dependency Analysis
The following diagram shows key dependencies between components and data models:

```mermaid
graph LR
Page["app/page.tsx"] --> Types["lib/types.ts"]
Page --> Initial["lib/initialData.ts"]
Page --> Banner["components/LiveWireBanner.tsx"]
Page --> TopBar["components/ExecutiveTopBar.tsx"]
API["app/api/stream/launches/route.ts"] --> Types
API --> Initial
```

**Diagram sources**
- [app/page.tsx:1-455](file://app/page.tsx#L1-L455)
- [app/api/stream/launches/route.ts:1-226](file://app/api/stream/launches/route.ts#L1-L226)
- [lib/types.ts:1-77](file://lib/types.ts#L1-L77)
- [lib/initialData.ts:1-287](file://lib/initialData.ts#L1-L287)
- [components/LiveWireBanner.tsx:1-83](file://components/LiveWireBanner.tsx#L1-L83)
- [components/ExecutiveTopBar.tsx:1-429](file://components/ExecutiveTopBar.tsx#L1-L429)

**Section sources**
- [app/page.tsx:1-455](file://app/page.tsx#L1-L455)
- [app/api/stream/launches/route.ts:1-226](file://app/api/stream/launches/route.ts#L1-L226)
- [lib/types.ts:1-77](file://lib/types.ts#L1-L77)
- [lib/initialData.ts:1-287](file://lib/initialData.ts#L1-L287)
- [components/LiveWireBanner.tsx:1-83](file://components/LiveWireBanner.tsx#L1-L83)
- [components/ExecutiveTopBar.tsx:1-429](file://components/ExecutiveTopBar.tsx#L1-L429)

## Performance Considerations
- Stream framing:
  - Ensure each SSE event ends with two newline characters to comply with the spec.
  - Avoid sending overly large payloads in frequent events; prefer compact JSON structures.
- Deduplication:
  - Use stable IDs to prevent duplicate entries in the client-side list.
- Reconnection strategy:
  - Exponential backoff reduces server load during outages; cap maximum attempts to avoid infinite loops.
- Memory management:
  - Cap the in-memory ring buffer size to prevent unbounded growth.
- Rendering efficiency:
  - Minimize re-renders by updating state immutably and using memoization where appropriate.
- Accessibility:
  - Use aria-live regions for dynamic content to ensure screen readers announce updates.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- No events received:
  - Verify the browser supports EventSource and that CORS headers allow cross-origin requests if applicable.
  - Confirm the server route returns text/event-stream and proper headers.
- Frequent reconnects:
  - Check network stability and server health; review backoff settings and max retry thresholds.
- Duplicate entries:
  - Ensure stable IDs are used and client-side deduplication logic runs before appending.
- Banner not dismissing:
  - Verify useEffect cleanup clears timeouts and that props update correctly.
- Connection status stuck:
  - Inspect onopen/onerror handlers and ensure state transitions match actual connection events.

**Section sources**
- [app/page.tsx:80-142](file://app/page.tsx#L80-L142)
- [components/LiveWireBanner.tsx:15-82](file://components/LiveWireBanner.tsx#L15-L82)
- [components/ExecutiveTopBar.tsx:29-61](file://components/ExecutiveTopBar.tsx#L29-L61)

## Conclusion
The real-time intelligence feed leverages SSE to deliver low-latency CEO announcements and market-style updates. The server endpoint streams structured events, while the client manages connection lifecycle, handles multiple event types, and updates UI components accordingly. The LiveWireBanner provides immediate visibility into breaking news with auto-dismiss behavior, and the ExecutiveTopBar communicates connection health. With careful attention to deduplication, memory limits, and reconnection strategies, the system delivers a robust, performant real-time experience across modern browsers.

[No sources needed since this section summarizes without analyzing specific files]