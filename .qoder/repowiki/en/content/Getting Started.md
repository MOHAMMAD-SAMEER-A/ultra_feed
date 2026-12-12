# Getting Started

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [package.json](file://package.json)
- [lib/supabase.ts](file://lib/supabase.ts)
- [supabase/migrations/001_initial_schema.sql](file://supabase/migrations/001_initial_schema.sql)
- [next.config.mjs](file://next.config.mjs)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Prerequisites](#prerequisites)
3. [Project Structure](#project-structure)
4. [Installation](#installation)
5. [Environment Configuration](#environment-configuration)
6. [Development Server](#development-server)
7. [Production Build and Deployment](#production-build-and-deployment)
8. [Verification Steps](#verification-steps)
9. [Troubleshooting Guide](#troubleshooting-guide)
10. [Conclusion](#conclusion)

## Introduction
TitanPulse is a production-grade executive intelligence terminal that tracks breaking CEO product launches, live startup valuations, and tactical growth teardowns. It is built on Next.js 15 with the App Router and React Server Components, and optionally integrates Supabase for persistent data and real-time features. The application can run fully offline using local state when Supabase is not configured.

This guide walks you through prerequisites, installation, environment setup (including Supabase), running the development server, building for production, and verifying your installation.

## Prerequisites
- Node.js: Use a recent LTS version compatible with Next.js 15 and React 19. A commonly used range is Node.js 18.x or newer; verify compatibility with your package manager and OS.
- npm: Comes bundled with Node.js.
- Git (optional): For cloning repositories if you are not working locally from an existing copy.
- Browser: Modern browsers supporting ES modules, CSS Grid/Flexbox, and Web APIs used by Next.js apps. Chrome, Edge, Firefox, and Safari are recommended.

[No sources needed since this section provides general guidance]

## Project Structure
At a high level, TitanPulse organizes code into:
- app/: Next.js App Router pages and API routes
- components/: UI components for the dashboard, vault, and modals
- lib/: Shared utilities, types, hooks, and Supabase client configuration
- supabase/migrations/: Database schema and policies for Supabase
- next.config.mjs: Next.js configuration
- package.json: Scripts, dependencies, and metadata

```mermaid
graph TB
subgraph "App"
APP["app/"]
API["app/api/"]
STREAM["app/api/stream/launches/route.ts"]
TEARDOWN["app/api/teardown/route.ts"]
end
subgraph "Components"
COMP["components/"]
end
subgraph "Library"
LIB["lib/"]
SUPABASE["lib/supabase.ts"]
end
subgraph "Database"
MIGRATIONS["supabase/migrations/001_initial_schema.sql"]
end
APP --> API
API --> STREAM
API --> TEARDOWN
APP --> COMP
APP --> LIB
LIB --> SUPABASE
APP --> MIGRATIONS
```

**Diagram sources**
- [README.md:81-112](file://README.md#L81-L112)

**Section sources**
- [README.md:79-112](file://README.md#L79-L112)

## Installation
Follow these steps to install dependencies and prepare the project:

1. Install dependencies
   - Run: npm install
   - This installs all runtime and development dependencies defined in package.json.

2. Verify installation
   - Ensure node_modules exists and no errors were reported during installation.
   - Confirm scripts are available: npm run dev, npm run build, npm run start, npm run lint.

**Section sources**
- [README.md:117-134](file://README.md#L117-L134)
- [package.json:5-9](file://package.json#L5-L9)

## Environment Configuration
TitanPulse supports optional Supabase integration. If Supabase is not configured, the app runs with local state and full offline functionality.

Required environment variables (for Supabase):
- NEXT_PUBLIC_SUPABASE_URL: Your Supabase project URL (must start with http).
- NEXT_PUBLIC_SUPABASE_ANON_KEY: Your Supabase anonymous key.

Where to put them:
- Create a file named .env.local at the repository root and add the variables above.

Supabase database setup:
- Run the migration script located at supabase/migrations/001_initial_schema.sql in your Supabase SQL Editor to create tables, indexes, and Row Level Security policies.

Client behavior:
- The Supabase client initializes only when both URL and anon key are present, valid, and not placeholder values. If missing or invalid, the app continues without Supabase.

```mermaid
flowchart TD
Start(["Start"]) --> CheckEnv["Check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY"]
CheckEnv --> Valid{"Both present,<br/>URL starts with http,<br/>not placeholder?"}
Valid --> |Yes| InitClient["Initialize Supabase client"]
Valid --> |No| Fallback["Run without Supabase<br/>(local state engine)"]
InitClient --> Ready(["Ready"])
Fallback --> Ready
```

**Diagram sources**
- [lib/supabase.ts:3-11](file://lib/supabase.ts#L3-L11)
- [lib/supabase.ts:15-26](file://lib/supabase.ts#L15-L26)

**Section sources**
- [README.md:136-142](file://README.md#L136-L142)
- [lib/supabase.ts:3-11](file://lib/supabase.ts#L3-L11)
- [lib/supabase.ts:15-26](file://lib/supabase.ts#L15-L26)
- [supabase/migrations/001_initial_schema.sql:1-92](file://supabase/migrations/001_initial_schema.sql#L1-L92)

## Development Server
To start the development server:

1. Run: npm run dev
2. Open: http://localhost:3000 in your browser
3. Optional: Run linter checks with npm run lint

Notes:
- The development server uses Next.js dev mode.
- If Supabase is configured, real-time and persistence features will be enabled; otherwise, the app works offline.

**Section sources**
- [README.md:124-128](file://README.md#L124-L128)
- [package.json:5-9](file://package.json#L5-L9)

## Production Build and Deployment
Build and run the production bundle:

1. Build: npm run build
2. Start: npm run start

Deployment options:
- Deploy the output of npm run build to any platform that supports static or server-side Next.js applications (for example, Vercel, Netlify, Cloudflare Pages, or a Node.js host).
- Ensure environment variables (NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY) are set in your deployment platform’s environment settings if you plan to use Supabase.

Next.js configuration highlights:
- reactStrictMode is enabled.
- outputFileTracingRoot is set to the project root.

**Section sources**
- [README.md:130-134](file://README.md#L130-L134)
- [package.json:5-9](file://package.json#L5-L9)
- [next.config.mjs:7-11](file://next.config.mjs#L7-L11)

## Verification Steps
After installation and configuration, verify the following:

- Local development:
  - npm run dev starts successfully.
  - http://localhost:3000 loads without console errors.
  - UI renders the dashboard and interactive components.

- Supabase integration (optional):
  - If NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set correctly, the Supabase client initializes.
  - Real-time features and persisted data work as expected.

- Offline fallback:
  - Without Supabase variables, the app still runs with local state and core features.

- Linting:
  - npm run lint completes without critical issues.

**Section sources**
- [README.md:117-142](file://README.md#L117-L142)
- [lib/supabase.ts:3-11](file://lib/supabase.ts#L3-L11)

## Troubleshooting Guide
Common setup issues and resolutions:

- Missing environment variables:
  - Symptom: Supabase features do not work; app falls back to local state.
  - Resolution: Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.

- Invalid Supabase URL or placeholder values:
  - Symptom: Supabase client does not initialize.
  - Resolution: Ensure the URL starts with http and is not a placeholder like your-project.

- Migration not applied:
  - Symptom: Database-related features fail or return empty results.
  - Resolution: Run supabase/migrations/001_initial_schema.sql in the Supabase SQL Editor.

- Development server fails to start:
  - Symptom: npm run dev throws dependency or port errors.
  - Resolution: Re-run npm install, ensure Node.js version is compatible, and check for port conflicts.

- Build errors:
  - Symptom: npm run build fails due to environment or configuration issues.
  - Resolution: Validate environment variables in the deployment platform and confirm next.config.mjs is correct.

- Linting warnings:
  - Symptom: npm run lint reports issues.
  - Resolution: Address reported issues or configure rules as needed.

**Section sources**
- [lib/supabase.ts:3-11](file://lib/supabase.ts#L3-L11)
- [supabase/migrations/001_initial_schema.sql:1-92](file://supabase/migrations/001_initial_schema.sql#L1-L92)
- [next.config.mjs:7-11](file://next.config.mjs#L7-L11)

## Conclusion
You now have everything needed to install, configure, run, and deploy TitanPulse. Start with npm install and npm run dev to explore the app locally. Optionally configure Supabase by applying the provided migration and setting environment variables. When ready, build and deploy using npm run build and npm run start, ensuring your deployment platform has the required environment variables.

[No sources needed since this section summarizes without analyzing specific files]