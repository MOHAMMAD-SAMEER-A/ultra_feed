# Teardown API

<cite>
**Referenced Files in This Document**
- [route.ts](file://app/api/teardown/route.ts)
- [types.ts](file://lib/types.ts)
- [README.md](file://README.md)
- [package.json](file://package.json)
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
This document provides detailed API documentation for the teardown endpoint that generates AI-powered executive intelligence summaries from CEO announcements. It covers HTTP methods, URL patterns, request/response schemas, authentication requirements, processing pipeline, input validation, output formatting, error handling, rate limiting considerations, expected processing time, fallback mechanisms, security considerations, and integration patterns with the main application.

The teardown endpoint is part of a Next.js 15 App Router serverless route that:
- Accepts an executive announcement payload
- Optionally calls an external LLM provider (Groq) to generate structured intelligence
- Falls back to a deterministic local engine when the external provider is unavailable or fails
- Returns a standardized JSON response suitable for UI rendering and downstream integrations

## Project Structure
The teardown endpoint lives under the Next.js app routes directory and is exposed as a Node.js runtime route. The project uses TypeScript for type safety and includes shared types for data models used across the application.

```mermaid
graph TB
Client["Client Application"] --> API["Next.js App Router<br/>/api/teardown"]
API --> Groq["External LLM Provider<br/>Groq API"]
API --> Fallback["Local Intelligence Engine<br/>Deterministic Fallback"]
API --> Response["JSON Response"]
```

**Diagram sources**
- [route.ts:11-79](file://app/api/teardown/route.ts#L11-L79)

**Section sources**
- [README.md:79-113](file://README.md#L79-L113)
- [package.json:1-32](file://package.json#L1-L32)

## Core Components
- Endpoint: POST /api/teardown
- Runtime: Node.js (Next.js App Router)
- Input: Structured JSON containing executive context and raw text
- Output: Standardized JSON with headline, breakthrough summary, market shockwave, and key specs
- External Integration: Optional call to Groq OpenAI-compatible chat completions
- Fallback: Deterministic local engine producing consistent intelligence cards

Key responsibilities:
- Parse and validate incoming request body
- Select processing engine based on environment configuration
- Call external LLM provider if configured and available
- Return structured teardown object or fallback result
- Handle errors consistently with status codes and messages

**Section sources**
- [route.ts:1-79](file://app/api/teardown/route.ts#L1-L79)

## Architecture Overview
The teardown endpoint implements a two-tier processing architecture:
- Primary path: External LLM provider (Groq) for high-quality summarization
- Secondary path: Local deterministic engine for guaranteed availability

```mermaid
sequenceDiagram
participant Client as "Client"
participant API as "Teardown Route"
participant Groq as "Groq API"
participant Local as "Local Engine"
Client->>API : POST /api/teardown {executive_name, company_name, raw_transcript_or_text}
API->>API : Validate & parse request
alt GROQ_API_KEY configured
API->>Groq : Chat completions request
alt Groq success
Groq-->>API : Structured JSON content
API-->>Client : 200 OK {success : true, engine : "Groq ...", teardown : {...}}
else Groq failure
API->>Local : Generate fallback teardown
Local-->>API : Deterministic teardown
API-->>Client : 200 OK {success : true, engine : "TitanPulse Local...", teardown : {...}}
end
else No Groq key
API->>Local : Generate fallback teardown
Local-->>API : Deterministic teardown
API-->>Client : 200 OK {success : true, engine : "TitanPulse Local...", teardown : {...}}
end
```

**Diagram sources**
- [route.ts:11-79](file://app/api/teardown/route.ts#L11-L79)

## Detailed Component Analysis

### Endpoint Specification
- Method: POST
- URL: /api/teardown
- Content-Type: application/json
- Authentication: None required by the endpoint itself; sensitive keys are read from server-side environment variables
- Runtime: Node.js (Next.js App Router)

Request Schema
- executive_name: string (required)
- company_name: string (required)
- raw_transcript_or_text: string (required)

Response Schema
- success: boolean
- engine: string (provider identifier)
- teardown: object
  - headline: string
  - the_breakthrough: string
  - market_shockwave: string
  - key_specs: array of objects
    - label: string
    - value: string

Error Response
- error: string
- status: 500

Example Request Payload
{
  "executive_name": "Jensen Huang",
  "company_name": "NVIDIA",
  "raw_transcript_or_text": "Announcing next-gen GPU architecture with multi-agent routing and low-latency inference fabrics..."
}

Example Success Response (Groq Path)
{
  "success": true,
  "engine": "Groq Llama-3.3-70B",
  "teardown": {
    "headline": "...",
    "the_breakthrough": "...",
    "market_shockwave": "...",
    "key_specs": [
      {"label": "...", "value": "..."},
      {"label": "...", "value": "..."},
      {"label": "...", "value": "..."},
      {"label": "...", "value": "..."}
    ]
  }
}

Example Success Response (Fallback Path)
{
  "success": true,
  "engine": "TitanPulse Local Intelligence Engine",
  "teardown": {
    "headline": "...",
    "the_breakthrough": "...",
    "market_shockwave": "...",
    "key_specs": [
      {"label": "Compute Scale", "value": "4x Efficiency"},
      {"label": "Throughput", "value": "380 tok/s"},
      {"label": "Latency", "value": "sub-90ms"},
      {"label": "Deployment", "value": "Global Wire"}
    ]
  }
}

Example Error Response
{
  "error": "Teardown failure"
}

Status Codes
- 200: Successful teardown generation (either via Groq or fallback)
- 500: Internal server error (e.g., malformed request, unexpected exception)

**Section sources**
- [route.ts:5-9](file://app/api/teardown/route.ts#L5-L9)
- [route.ts:11-79](file://app/api/teardown/route.ts#L11-L79)

### AI Processing Pipeline
The endpoint follows this pipeline:
1. Parse request body into typed structure
2. Read environment variables for external provider credentials
3. If Groq API key exists:
   - Construct system prompt instructing structured JSON output
   - Send user message with executive context and raw transcript
   - Expect JSON object with fields: headline, the_breakthrough, market_shockwave, key_specs
   - On success, return structured teardown
   - On failure, log warning and proceed to fallback
4. If Groq key missing or failure occurs:
   - Generate deterministic fallback teardown using template strings
   - Return fallback teardown with engine identifier

```mermaid
flowchart TD
Start(["POST /api/teardown"]) --> Parse["Parse & validate request body"]
Parse --> CheckEnv{"GROQ_API_KEY set?"}
CheckEnv --> |Yes| CallGroq["Call Groq chat completions"]
CheckEnv --> |No| UseFallback["Use Local Intelligence Engine"]
CallGroq --> GroqOK{"Groq response ok?"}
GroqOK --> |Yes| ParseContent["Parse JSON content"]
ParseContent --> ReturnGroq["Return teardown with Groq engine"]
GroqOK --> |No| LogWarn["Log fallback trigger"]
LogWarn --> UseFallback
UseFallback --> BuildFallback["Build deterministic teardown"]
BuildFallback --> ReturnFallback["Return teardown with Local engine"]
ReturnGroq --> End(["200 OK"])
ReturnFallback --> End
```

**Diagram sources**
- [route.ts:11-79](file://app/api/teardown/route.ts#L11-L79)

**Section sources**
- [route.ts:16-53](file://app/api/teardown/route.ts#L16-L53)
- [route.ts:55-75](file://app/api/teardown/route.ts#L55-L75)

### Input Data Validation
- The endpoint expects a JSON body with three required fields: executive_name, company_name, raw_transcript_or_text
- There is no explicit validation logic beyond destructuring; invalid payloads may cause runtime errors caught by the outer try/catch block
- Recommendations:
  - Add schema validation (e.g., Zod or similar) to enforce non-empty strings and length limits
  - Sanitize inputs to prevent injection or excessive payload sizes
  - Return 400 Bad Request for malformed or missing fields

**Section sources**
- [route.ts:11-14](file://app/api/teardown/route.ts#L11-L14)

### Output Formatting
- The endpoint returns a standardized JSON object with success flag, engine identifier, and teardown object
- The teardown object contains:
  - headline: concise title
  - the_breakthrough: two-sentence spec summary including pricing/specs where applicable
  - market_shockwave: disruption implications
  - key_specs: array of four label/value pairs
- The fallback engine always produces exactly four key_specs entries

**Section sources**
- [route.ts:45-49](file://app/api/teardown/route.ts#L45-L49)
- [route.ts:66-75](file://app/api/teardown/route.ts#L66-L75)

### Error Handling Strategies
- Outer try/catch wraps the entire handler and returns a 500 error with a message field
- Groq call failures are caught internally and logged as warnings, then the endpoint falls back to the local engine
- Errors during JSON parsing or unexpected exceptions are surfaced via the generic error response

Recommendations:
- Distinguish between client errors (4xx) and server errors (5xx)
- Provide structured error codes and messages
- Avoid leaking internal stack traces in production responses

**Section sources**
- [route.ts:45-53](file://app/api/teardown/route.ts#L45-L53)
- [route.ts:76-78](file://app/api/teardown/route.ts#L76-L78)

### Authentication Requirements
- The endpoint does not implement authentication or authorization checks
- Sensitive credentials (GROQ_API_KEY, ANTHROPIC_API_KEY) are read from environment variables on the server side
- For production, consider adding:
  - API key verification via headers or cookies
  - Rate limiting per IP or user
  - Audit logging for access control

**Section sources**
- [route.ts:16-17](file://app/api/teardown/route.ts#L16-L17)

### Integration Patterns with Main Application
- The teardown endpoint can be called from the frontend or backend services to generate executive intelligence cards
- Consumers should handle both Groq and fallback engines gracefully
- UI components can render the teardown object fields directly
- The endpoint’s deterministic fallback ensures continuity even when external providers are down

Integration steps:
- Send POST request to /api/teardown with required fields
- Render returned teardown fields in UI
- Display engine identifier for observability
- Implement retry/backoff for transient network errors

**Section sources**
- [README.md:45-52](file://README.md#L45-L52)
- [route.ts:45-75](file://app/api/teardown/route.ts#L45-L75)

## Dependency Analysis
The teardown endpoint depends on:
- Next.js App Router runtime (Node.js)
- Environment variables for external provider credentials
- External Groq API for optional LLM-based summarization
- Deterministic local engine as fallback

```mermaid
graph LR
Route["Teardown Route"] --> Env["Environment Variables"]
Route --> Groq["Groq API"]
Route --> Local["Local Engine"]
Env --> |"GROQ_API_KEY"| Route
Env --> |"ANTHROPIC_API_KEY"| Route
```

**Diagram sources**
- [route.ts:16-17](file://app/api/teardown/route.ts#L16-L17)
- [route.ts:20-53](file://app/api/teardown/route.ts#L20-L53)
- [route.ts:55-75](file://app/api/teardown/route.ts#L55-L75)

**Section sources**
- [route.ts:1-79](file://app/api/teardown/route.ts#L1-L79)

## Performance Considerations
- Expected processing time:
  - Groq path: Sub-second to a few seconds depending on provider latency and model performance
  - Fallback path: Near-instant deterministic generation
- Throughput:
  - No built-in rate limiting; consider implementing at API gateway or middleware level
- Caching:
  - Consider caching repeated teardown requests for identical inputs to reduce external API calls
- Concurrency:
  - Each request is independent; ensure adequate server capacity for concurrent calls

Recommendations:
- Add request size limits to prevent abuse
- Implement exponential backoff and retries for transient failures
- Monitor external provider latency and error rates

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Missing environment variables:
  - Ensure GROQ_API_KEY is set to enable Groq path
  - ANTHROPIC_API_KEY is read but not used in current implementation
- Malformed request body:
  - Validate presence and types of executive_name, company_name, raw_transcript_or_text
  - Return 400 Bad Request with descriptive error
- External provider failures:
  - Endpoint automatically falls back to local engine; check logs for warnings
- Unexpected errors:
  - Inspect server logs for stack traces and fix underlying issues

Operational tips:
- Log engine selection and outcomes for observability
- Track error rates and latency percentiles
- Set up alerts for sustained fallback usage indicating provider outages

**Section sources**
- [route.ts:16-17](file://app/api/teardown/route.ts#L16-L17)
- [route.ts:45-53](file://app/api/teardown/route.ts#L45-L53)
- [route.ts:76-78](file://app/api/teardown/route.ts#L76-L78)

## Conclusion
The teardown endpoint provides a robust mechanism for generating executive intelligence summaries from CEO announcements. It combines high-quality AI summarization via Groq with a reliable deterministic fallback, ensuring consistent output regardless of external provider availability. For production readiness, add input validation, authentication, rate limiting, and comprehensive error handling. Security best practices include sanitizing inputs, protecting environment variables, and avoiding sensitive data exposure in logs or responses.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Data Models Reference
Shared types define structures used across the application, including KeySpec and CeoLaunch, which align closely with the teardown output format.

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
+string avatar_url?
+string verified_source?
+number read_time_seconds?
}
```

**Diagram sources**
- [types.ts:1-21](file://lib/types.ts#L1-L21)

**Section sources**
- [types.ts:1-77](file://lib/types.ts#L1-L77)