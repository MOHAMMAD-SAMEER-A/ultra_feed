# Streaming API (SSE)

<cite>
**Referenced Files in This Document**
- [route.ts](file://app/api/stream/launches/route.ts)
- [types.ts](file://lib/types.ts)
- [initialData.ts](file://lib/initialData.ts)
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
This document provides comprehensive API documentation for the Server-Sent Events streaming endpoint at `/api/stream/launches`. It explains:
- The GET method for establishing an SSE connection, including lifecycle management and event types.
- The POST method for manually injecting breaking news items into the live wire.
- Real-time communication protocol details, event scheduling, heartbeat intervals, and client disconnection handling.
- Practical guidance for SSE client implementation, error handling, reconnection logic, and performance considerations.
- The simulated data pool system, ring buffer management, and connection state tracking.

The endpoint is part of a Next.js App Router serverless route that streams real-time executive intelligence updates to clients.

**Section sources**
- [README.md:7-33](file://README.md#L7-L33)

## Project Structure
The streaming endpoint lives under the Next.js App Router API routes:
- Route file: `app/api/stream/launches/route.ts`
- Shared type definitions: `lib/types.ts`
- Initial dataset used by the stream: `lib/initialData.ts`

```mermaid
graph TB
Client["Client Browser or Script"] --> API["Next.js App Router<br/>GET /api/stream/launches"]
API --> Stream["ReadableStream<br/>SSE Frames"]
Stream --> DataPool["In-Memory Ring Buffer<br/>dynamicLaunches"]
DataPool --> Initial["INITIAL_CEO_LAUNCHES"]
API --> Heartbeat["Heartbeat Scheduler"]
API --> DropPool["Simulated Drop Pool"]
```

**Diagram sources**
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [initialData.ts:3-109](file://lib/initialData.ts#L3-L109)

**Section sources**
- [README.md:79-113](file://README.md#L79-L113)
- [route.ts:1-10](file://app/api/stream/launches/route.ts#L1-L10)

## Core Components
- SSE Stream Handler (GET): Establishes a persistent connection, sends an initial state payload, then alternates between periodic breaking drops and heartbeats until the client disconnects.
- Manual Injection Endpoint (POST): Accepts a breaking drop payload, inserts it into the in-memory ring buffer with a cap, and returns a success response.
- Data Models: Strict TypeScript interfaces define the shape of launch items and key specs.
- Simulated Data Sources: Initial launches and curated drop templates drive the live wire.

Key responsibilities:
- Connection lifecycle: initialize, schedule events, handle abort/disconnect.
- Event emission: INITIAL_STATE, BREAKING_DROP, HEARTBEAT.
- State mutation: manual injection via POST updates the shared buffer.
- Type safety: all payloads conform to defined interfaces.

**Section sources**
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [route.ts:194-224](file://app/api/stream/launches/route.ts#L194-L224)
- [types.ts:1-21](file://lib/types.ts#L1-L21)
- [initialData.ts:3-109](file://lib/initialData.ts#L3-L109)

## Architecture Overview
The SSE architecture centers on a single route that manages both streaming and manual injection.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "GET /api/stream/launches"
participant Stream as "ReadableStream"
participant Buffer as "dynamicLaunches"
participant Timer as "Interval Scheduler"
Client->>Route : HTTP GET
Route->>Stream : Create ReadableStream
Stream-->>Client : INITIAL_STATE (current launches)
Timer->>Stream : Every 10s emit event
alt Breaking drop due
Stream-->>Client : BREAKING_DROP (next unique template)
else Heartbeat
Stream-->>Client : HEARTBEAT (timestamp, activeConnections)
end
Client->>Route : Disconnect (abort)
Route->>Timer : clearInterval()
Route->>Stream : controller.close()
```

**Diagram sources**
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)

```mermaid
flowchart TD
Start([POST /api/stream/launches]) --> Parse["Parse JSON body"]
Parse --> Build["Build CeoLaunch object with defaults"]
Build --> Insert["Insert at front of dynamicLaunches"]
Insert --> Cap{"Length > 50?"}
Cap --> |Yes| Trim["Trim to last 50 entries"]
Cap --> |No| SkipTrim["Keep current length"]
Trim --> Respond["Return { success: true, launch }"]
SkipTrim --> Respond
Parse --> |Error| ErrorResp["Return { error } with status 400"]
```

**Diagram sources**
- [route.ts:194-224](file://app/api/stream/launches/route.ts#L194-L224)

## Detailed Component Analysis

### GET /api/stream/launches
Establishes an SSE connection and emits three event types:
- INITIAL_STATE: Sent immediately upon connection; includes the current list of launches from the in-memory buffer.
- BREAKING_DROP: Periodically emitted using a curated pool of simulated drops; each template is broadcast once per connection to avoid duplicates.
- HEARTBEAT: Emitted when no breaking drop is scheduled; includes timestamp and activeConnections count.

Connection lifecycle:
- On start: enqueue INITIAL_STATE.
- Scheduling: every 10 seconds, decide whether to send a BREAKING_DROP or HEARTBEAT.
- Disconnection: listen to request.abort; clear interval and close the stream.

Headers:
- Content-Type: text/event-stream; charset=utf-8
- Cache-Control: no-cache, no-transform
- Connection: keep-alive
- Access-Control-Allow-Origin: *

Event payload structures:
- INITIAL_STATE:
  - type: "INITIAL_STATE"
  - timestamp: ISO string
  - launches: array of CeoLaunch objects
- BREAKING_DROP:
  - type: "BREAKING_DROP"
  - drop: CeoLaunch object
- HEARTBEAT:
  - type: "HEARTBEAT"
  - timestamp: ISO string
  - activeConnections: number

Scheduling rules:
- Interval: 10 seconds
- Breaking drop cadence: every third interval (every 30 seconds), cycling through the simulated drop pool once per connection.
- Heartbeat cadence: on non-breaking-drop intervals.

Client disconnection handling:
- Uses request.signal.addEventListener('abort') to clean up timers and close the stream gracefully.

```mermaid
classDiagram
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
class KeySpec {
+string label
+string value
}
class SSEStream {
+sendInitialState()
+scheduleEvents()
+handleDisconnect()
}
SSEStream --> CeoLaunch : "emits BREAKING_DROP.drop"
CeoLaunch --> KeySpec : "contains"
```

**Diagram sources**
- [types.ts:1-21](file://lib/types.ts#L1-L21)
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)

**Section sources**
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [types.ts:1-21](file://lib/types.ts#L1-L21)

### POST /api/stream/launches
Allows manual injection of a breaking drop into the live wire.

Request:
- Method: POST
- URL: /api/stream/launches
- Content-Type: application/json
- Body schema: optional fields with sensible defaults applied server-side.

Validation and defaults:
- If fields are missing, the server fills defaults for:
  - executive_name, company_name, headline, breakthrough_summary, key_specs, market_impact, source_url, is_breaking, published_at, created_at, verified_source, read_time_seconds.
- A generated id is assigned using a prefix and timestamp.

Response:
- Success: JSON object with success flag and injected launch.
- Error: JSON object with error message and HTTP status 400.

Ring buffer behavior:
- New item inserted at the front of the in-memory array.
- Buffer capped at 50 entries; older entries are trimmed automatically.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "POST /api/stream/launches"
participant Buffer as "dynamicLaunches"
Client->>Route : JSON payload (optional fields)
Route->>Route : Apply defaults & generate id
Route->>Buffer : unshift(newLaunch)
Route->>Buffer : trim to max 50
Route-->>Client : { success : true, launch }
Note over Route : On parse/validation failure -> { error }, status 400
```

**Diagram sources**
- [route.ts:194-224](file://app/api/stream/launches/route.ts#L194-L224)

**Section sources**
- [route.ts:194-224](file://app/api/stream/launches/route.ts#L194-L224)
- [types.ts:1-21](file://lib/types.ts#L1-L21)

### Real-Time Communication Protocol
- Transport: HTTP with Server-Sent Events framing.
- Frame format: Each event is a line starting with `data:` followed by a JSON payload, terminated by two newlines.
- Event types:
  - INITIAL_STATE: one-time payload on connect.
  - BREAKING_DROP: periodic breaking news item.
  - HEARTBEAT: periodic liveness signal.
- Reconnection: Clients should implement exponential backoff and retry on network errors or stream termination.
- Deduplication: Clients should deduplicate by drop.id to prevent duplicate UI updates.

```mermaid
flowchart TD
Connect["Connect to /api/stream/launches"] --> Init["Receive INITIAL_STATE"]
Init --> Loop["Wait for next event"]
Loop --> CheckType{"Event Type"}
CheckType --> |BREAKING_DROP| HandleDrop["Render drop, dedupe by id"]
CheckType --> |HEARTBEAT| UpdateStatus["Update connection status"]
HandleDrop --> Loop
UpdateStatus --> Loop
Loop --> |Network Error| Reconnect["Retry with backoff"]
Reconnect --> Connect
```

[No sources needed since this diagram shows conceptual workflow, not actual code structure]

### Simulated Data Pool System
- Initial data: The stream begins with INITIAL_CEO_LAUNCHES as the baseline set of launches.
- Simulated drop pool: A curated array of breaking drop templates is cycled through once per connection.
- Unique per connection: Templates are consumed sequentially and not repeated within a single connection session.
- Timestamps: When a drop is emitted, published_at and created_at are set to the current time.

```mermaid
flowchart TD
Start(["Connection Start"]) --> InitPool["Initialize SIMULATED_DROP_POOL"]
InitPool --> Counter["counter = 0, poolIndex = 0"]
Counter --> Tick["Every 10s: counter++"]
Tick --> Decide{"counter % 3 == 0<br/>and poolIndex < pool.length?"}
Decide --> |Yes| EmitDrop["Emit BREAKING_DROP(template)<br/>set timestamps"]
Decide --> |No| EmitHB["Emit HEARTBEAT"]
EmitDrop --> IncIdx["poolIndex++"]
IncIdx --> Tick
EmitHB --> Tick
```

**Diagram sources**
- [route.ts:27-169](file://app/api/stream/launches/route.ts#L27-L169)

**Section sources**
- [route.ts:27-169](file://app/api/stream/launches/route.ts#L27-L169)
- [initialData.ts:3-109](file://lib/initialData.ts#L3-L109)

### Ring Buffer Management
- In-memory array: dynamicLaunches holds the current set of launches.
- Mutation:
  - POST inserts a new item at index 0.
  - After insertion, if length exceeds 50, the array is truncated to the last 50 elements.
- Stream reads:
  - INITIAL_STATE sends the current contents of dynamicLaunches.
  - BREAKING_DROP uses templates from the simulated pool, not the ring buffer.

```mermaid
flowchart TD
Post["POST inject"] --> Unshift["unshift(newLaunch)"]
Unshift --> LenCheck{"length > 50?"}
LenCheck --> |Yes| Trim["length = 50"]
LenCheck --> |No| Keep["keep length"]
Trim --> Ready["Ready for stream reads"]
Keep --> Ready
```

**Diagram sources**
- [route.ts:216-218](file://app/api/stream/launches/route.ts#L216-L218)

**Section sources**
- [route.ts:216-218](file://app/api/stream/launches/route.ts#L216-L218)

### Connection State Tracking
- Active connections: The HEARTBEAT payload includes an activeConnections field.
- Current implementation: The value is hardcoded to 1 per heartbeat frame.
- Recommendation: Track active connections using a concurrent connection registry to reflect real-time metrics accurately.

**Section sources**
- [route.ts:159-167](file://app/api/stream/launches/route.ts#L159-L167)

## Dependency Analysis
The streaming endpoint depends on:
- Next.js runtime and Request/Response APIs.
- Shared type definitions for payload validation and consistency.
- Initial dataset for seeding the stream’s initial state.

```mermaid
graph LR
Route["route.ts"] --> Types["types.ts"]
Route --> Initial["initialData.ts"]
Types --> Runtime["Next.js Runtime"]
Initial --> Runtime
```

**Diagram sources**
- [route.ts:1-3](file://app/api/stream/launches/route.ts#L1-L3)
- [types.ts:1-21](file://lib/types.ts#L1-L21)
- [initialData.ts:1-3](file://lib/initialData.ts#L1-L3)

**Section sources**
- [route.ts:1-3](file://app/api/stream/launches/route.ts#L1-L3)
- [types.ts:1-21](file://lib/types.ts#L1-L21)
- [initialData.ts:1-3](file://lib/initialData.ts#L1-L3)

## Performance Considerations
- Stream framing: Use TextEncoder and minimal JSON serialization to reduce overhead.
- Event frequency: 10-second intervals balance responsiveness and bandwidth usage.
- Memory bounds: Enforce a maximum ring buffer size to prevent unbounded growth.
- CPU usage: Avoid heavy computations inside the interval callback; precompute templates where possible.
- Concurrency: For production, track active connections and consider scaling horizontally behind a reverse proxy that supports long-lived connections.
- Backpressure: Ensure clients consume frames promptly; slow consumers can cause memory pressure.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- No events received:
  - Verify Content-Type header is text/event-stream.
  - Confirm the client is reading frames continuously.
- Duplicate updates:
  - Implement client-side deduplication using drop.id.
- Stale data:
  - Ensure INITIAL_STATE is processed before rendering the feed.
- High memory usage:
  - Validate ring buffer cap is enforced after injections.
- Heartbeat anomalies:
  - Inspect activeConnections value; consider implementing accurate connection tracking.

Operational checks:
- Monitor server logs for abort events indicating client disconnects.
- Validate POST responses for successful injections and correct buffer trimming.

**Section sources**
- [route.ts:171-179](file://app/api/stream/launches/route.ts#L171-L179)
- [route.ts:216-224](file://app/api/stream/launches/route.ts#L216-L224)

## Conclusion
The `/api/stream/launches` endpoint provides a robust SSE-based real-time feed for breaking executive intelligence. It combines an initial state snapshot, periodic simulated breaking drops, and heartbeats to maintain connection health. Manual injection via POST allows operators to seed the live wire dynamically while maintaining bounded memory usage. Clients should implement reliable reconnection, deduplication, and efficient frame consumption to ensure a smooth user experience under high-frequency updates.

[No sources needed since this section summarizes without analyzing specific files]