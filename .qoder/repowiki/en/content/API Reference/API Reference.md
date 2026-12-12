# API Reference

<cite>
**Referenced Files in This Document**
- [route.ts](file://app/api/stream/launches/route.ts)
- [route.ts](file://app/api/teardown/route.ts)
- [types.ts](file://lib/types.ts)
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
This document describes TitanPulse’s backend API endpoints used by the executive intelligence terminal:
- Real-time breaking CEO launch wire via Server-Sent Events (SSE).
- AI-generated teardown summarization endpoint for executive announcements.

The SSE stream provides an initial state snapshot and periodic live updates, while the teardown endpoint returns structured JSON summaries suitable for display as 60-second executive briefings.

**Section sources**
- [README.md:7-33](file://README.md#L7-L33)

## Project Structure
TitanPulse exposes two Next.js App Router route handlers under `app/api`:
- `/api/stream/launches` — SSE endpoint for real-time CEO drops.
- `/api/teardown` — POST endpoint for AI-powered teardown generation.

```mermaid
graph TB
Client["Client Application"] --> StreamAPI["GET /api/stream/launches<br/>Server-Sent Events"]
Client --> TeardownAPI["POST /api/teardown<br/>AI Teardown Summary"]
StreamAPI --> Types["CeoLaunch types"]
TeardownAPI --> LLMs["Groq Llama-3.3-70B"]
TeardownAPI --> Fallback["Local Intelligence Engine"]
```

**Diagram sources**
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [route.ts:11-79](file://app/api/teardown/route.ts#L11-L79)
- [types.ts:6-21](file://lib/types.ts#L6-L21)

**Section sources**
- [README.md:79-113](file://README.md#L79-L113)

## Core Components
- SSE Launch Wire
  - Returns a continuous event stream with an initial state payload and periodic events.
  - Supports manual injection of new breaking drops via a POST on the same route.
- Teardown Summarizer
  - Accepts raw executive text and returns a structured teardown object.
  - Uses Groq when configured; otherwise falls back to a deterministic local engine.

Key data model:
- CeoLaunch: Represents a breaking CEO announcement or drop.

**Section sources**
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [route.ts:194-224](file://app/api/stream/launches/route.ts#L194-L224)
- [route.ts:11-79](file://app/api/teardown/route.ts#L11-L79)
- [types.ts:6-21](file://lib/types.ts#L6-L21)

## Architecture Overview
The real-time architecture uses a Node.js runtime with an in-memory ring buffer for active launches. The SSE handler:
- Sends an INITIAL_STATE event containing the current launch list.
- Emits HEARTBEAT events periodically.
- Emits BREAKING_DROP events from a curated pool at intervals.
- Cleans up timers and closes the stream on client disconnect.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Stream as "Stream GET /api/stream/launches"
participant Buffer as "In-Memory Ring Buffer"
Client->>Stream : Connect (text/event-stream)
Stream-->>Client : INITIAL_STATE { launches }
loop Every ~10 seconds
alt Breaking drop available
Stream-->>Client : BREAKING_DROP { drop }
else Heartbeat
Stream-->>Client : HEARTBEAT { timestamp, activeConnections }
end
end
Note over Stream,Buffer : On disconnect, clear interval and close stream
```

**Diagram sources**
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)

## Detailed Component Analysis

### SSE Streaming Endpoint: GET /api/stream/launches
Purpose:
- Establish a persistent connection and stream real-time CEO launch updates.

Connection handling:
- Content-Type is set to text/event-stream.
- Cache-Control disables caching and transformation.
- Connection keep-alive is enabled.
- CORS allows all origins.

Event lifecycle:
- Initial connection sends INITIAL_STATE with the current launch array.
- Periodic events alternate between HEARTBEAT and BREAKING_DROP.
- On client abort/disconnect, the server clears the interval and closes the controller.

Event types and payloads:
- INITIAL_STATE
  - type: "INITIAL_STATE"
  - timestamp: ISO string
  - launches: array of CeoLaunch objects
- HEARTBEAT
  - type: "HEARTBEAT"
  - timestamp: ISO string
  - activeConnections: number
- BREAKING_DROP
  - type: "BREAKING_DROP"
  - drop: CeoLaunch object

Error handling:
- Stream closure errors are caught and ignored if already closed.
- No explicit HTTP error responses during streaming; clients should handle network-level failures and reconnect.

Rate limiting:
- Not implemented server-side. Clients should implement reconnection with exponential backoff and respect server signals.

Manual injection:
- POST /api/stream/launches accepts a partial CeoLaunch-like payload and inserts it into the in-memory buffer.
- Response includes success flag and the injected launch.
- Invalid payloads return a 400 response with an error message.

Request/response schemas:
- POST body fields (partial):
  - executive_name: string
  - company_name: string
  - headline: string
  - breakthrough_summary: string
  - key_specs: array of { label: string, value: string }
  - market_impact: string
  - source_url: string
- POST response:
  - success: boolean
  - launch: CeoLaunch
  - error: string (on failure)

Authentication:
- Not implemented. Treat this endpoint as internal or place behind a gateway if exposing externally.

Client implementation notes:
- Use an EventSource-compatible client.
- Handle INITIAL_STATE to hydrate UI.
- Deduplicate BREAKING_DROP entries by id.
- Reconnect on disconnect with backoff.

```mermaid
flowchart TD
Start(["Connect to /api/stream/launches"]) --> SendInitial["Receive INITIAL_STATE"]
SendInitial --> Loop{"Events"}
Loop --> |BREAKING_DROP| UpdateUI["Update feed with drop"]
Loop --> |HEARTBEAT| KeepAlive["Update connection status"]
UpdateUI --> Loop
KeepAlive --> Loop
Loop --> |Disconnect| Cleanup["Server clears interval and closes stream"]
```

**Diagram sources**
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)

**Section sources**
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [route.ts:194-224](file://app/api/stream/launches/route.ts#L194-L224)
- [types.ts:6-21](file://lib/types.ts#L6-L21)

### Teardown API Endpoint: POST /api/teardown
Purpose:
- Generate a concise, structured teardown summary from an executive announcement transcript or text.

Request schema:
- executive_name: string
- company_name: string
- raw_transcript_or_text: string

Response schema:
- success: boolean
- engine: string ("Groq Llama-3.3-70B" or "TitanPulse Local Intelligence Engine")
- teardown: object with keys:
  - headline: string
  - the_breakthrough: string
  - market_shockwave: string
  - key_specs: array of { label: string, value: string }

Authentication:
- Not implemented. If exposed publicly, add authentication and authorization at the gateway or middleware layer.

Rate limiting:
- Not implemented server-side. Consider rate limiting due to external LLM calls when Groq is configured.

Fallback behavior:
- If GROQ_API_KEY is not configured or the call fails, the endpoint returns a deterministic local teardown structure.

Error handling:
- Network or parsing errors from the LLM trigger fallback logic.
- Unhandled exceptions return a 500 response with an error message.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Teardown as "POST /api/teardown"
participant Groq as "Groq LLM"
Client->>Teardown : { executive_name, company_name, raw_transcript_or_text }
alt Groq configured and reachable
Teardown->>Groq : Chat completions request
Groq-->>Teardown : Structured JSON content
Teardown-->>Client : { success, engine, teardown }
else Fallback
Teardown-->>Client : { success, engine : "Local", teardown }
end
```

**Diagram sources**
- [route.ts:11-79](file://app/api/teardown/route.ts#L11-L79)

**Section sources**
- [route.ts:11-79](file://app/api/teardown/route.ts#L11-L79)

## Dependency Analysis
Internal dependencies:
- SSE route depends on:
  - Next.js Request/Response APIs
  - In-memory dynamicLaunches buffer
  - CeoLaunch type definition
- Teardown route depends on:
  - Environment variables for API keys
  - External LLM provider (Groq)
  - Deterministic fallback logic

External integrations:
- Groq OpenAI-compatible chat completions endpoint when GROQ_API_KEY is present.

Coupling and cohesion:
- Routes are self-contained with minimal cross-dependencies.
- Data models are centralized in lib/types.ts.

Potential circular dependencies:
- None observed.

```mermaid
graph LR
StreamRoute["GET /api/stream/launches"] --> Types["lib/types.ts"]
TeardownRoute["POST /api/teardown"] --> Env["Environment Variables"]
TeardownRoute --> Groq["Groq API"]
TeardownRoute --> Fallback["Local Fallback Logic"]
```

**Diagram sources**
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [route.ts:11-79](file://app/api/teardown/route.ts#L11-L79)
- [types.ts:6-21](file://lib/types.ts#L6-L21)

**Section sources**
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [route.ts:11-79](file://app/api/teardown/route.ts#L11-L79)
- [types.ts:6-21](file://lib/types.ts#L6-L21)

## Performance Considerations
- SSE stream
  - Avoid heavy computation inside the event loop; keep event payloads small.
  - Consider batching or throttling BREAKING_DROP events under load.
  - Monitor memory usage of the in-memory ring buffer; cap size as implemented.
- Teardown endpoint
  - External LLM calls can be slow; consider caching results keyed by normalized input.
  - Add timeouts and circuit breakers around LLM requests.
  - Rate limit per IP or tenant to prevent abuse.
- General
  - Enable compression where appropriate.
  - Use CDN or reverse proxy for static assets and health checks.
  - Implement observability: metrics for connection counts, event rates, and error rates.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- SSE connection drops frequently
  - Verify that the client supports text/event-stream and handles reconnection.
  - Check for proxies or load balancers terminating long-lived connections prematurely.
  - Ensure headers include Cache-Control: no-cache and Connection: keep-alive.
- Missing INITIAL_STATE
  - Confirm the client reads the first event before processing subsequent events.
- Duplicate BREAKING_DROP entries
  - Deduplicate by drop.id on the client side.
- Teardown returns local fallback
  - Verify GROQ_API_KEY is set and accessible.
  - Inspect network logs for Groq API errors.
- 400 or 500 responses
  - Validate request payloads for POST /api/stream/launches and POST /api/teardown.
  - Review server logs for stack traces and error messages.

Operational tips:
- Add health check endpoints to monitor service readiness.
- Instrument telemetry for activeConnections and event throughput.
- Use structured logging for both SSE and teardown flows.

**Section sources**
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [route.ts:194-224](file://app/api/stream/launches/route.ts#L194-L224)
- [route.ts:11-79](file://app/api/teardown/route.ts#L11-L79)

## Conclusion
TitanPulse’s backend provides a real-time breaking news wire via SSE and an AI-assisted teardown summarizer. The SSE endpoint offers a simple, robust protocol with clear event types and lifecycle management, while the teardown endpoint balances high-quality LLM output with a reliable fallback. For production deployments, add authentication, rate limiting, observability, and caching to ensure scalability and resilience.

[No sources needed since this section summarizes without analyzing specific files]