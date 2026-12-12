# Database Schema

<cite>
**Referenced Files in This Document**
- [001_initial_schema.sql](file://supabase/migrations/001_initial_schema.sql)
- [supabase.ts](file://lib/supabase.ts)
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
8. [Security and Access Control](#security-and-access-control)
9. [Data Integrity and Constraints](#data-integrity-and-constraints)
10. [Common Queries and Insertion Patterns](#common-queries-and-insertion-patterns)
11. [Migration Procedures](#migration-procedures)
12. [Backup and Restore Strategies](#backup-and-restore-strategies)
13. [Stored Procedures, Triggers, and Functions](#stored-procedures-triggers-and-functions)
14. [Troubleshooting Guide](#troubleshooting-guide)
15. [Conclusion](#conclusion)

## Introduction
This document describes the database schema for TitanPulse’s Supabase PostgreSQL instance. It covers table structures, column definitions, data types, constraints, relationships, indexing strategy, security policies (row-level security), and operational guidance such as migrations, backups, and common queries. The schema supports:
- Breaking CEO product launches and executive intelligence
- Startup valuations and deal flow
- A user-scoped “Founder Vault” for saved intelligence items

The application is a Next.js terminal that optionally connects to Supabase; when configured, it reads public feeds and writes private vault entries under strict user isolation.

**Section sources**
- [README.md:1-33](file://README.md#L1-L33)
- [README.md:136-142](file://README.md#L136-L142)

## Project Structure
TitanPulse’s database schema is defined in a single migration file under the Supabase project. The frontend uses a typed client to interact with Supabase when environment variables are present.

```mermaid
graph TB
subgraph "Frontend"
FE["Next.js App<br/>lib/supabase.ts"]
end
subgraph "Supabase Postgres"
DB["PostgreSQL"]
MIG["supabase/migrations/001_initial_schema.sql"]
end
FE --> |"HTTP / Realtime"| DB
MIG --> |"Schema & Policies"| DB
```

**Diagram sources**
- [supabase.ts:1-28](file://lib/supabase.ts#L1-L28)
- [001_initial_schema.sql:1-92](file://supabase/migrations/001_initial_schema.sql#L1-L92)

**Section sources**
- [README.md:79-113](file://README.md#L79-L113)
- [supabase.ts:1-28](file://lib/supabase.ts#L1-L28)
- [001_initial_schema.sql:1-92](file://supabase/migrations/001_initial_schema.sql#L1-L92)

## Core Components
The database consists of three core tables:
- ceo_launches: breaking CEO drops and product launch intelligence
- startup_valuations: startup deals, valuations, and founder profiles
- founder_vault: user-scoped bookmarks and dossiers

Key design decisions:
- UUID primary keys for scalable, collision-resistant identifiers
- JSONB columns for flexible metadata and nested objects
- CHECK constraints for controlled enumerations
- Row-Level Security (RLS) for fine-grained access control
- Focused indexes for high-frequency filters and sorts

**Section sources**
- [001_initial_schema.sql:11-49](file://supabase/migrations/001_initial_schema.sql#L11-L49)

## Architecture Overview
At runtime, the Next.js app may connect to Supabase using environment variables. Public intelligence feeds are readable by all authenticated or anonymous users via RLS policies, while Founder Vault rows are strictly isolated per user.

```mermaid
sequenceDiagram
participant Client as "Client App"
participant API as "Supabase Client"
participant PG as "PostgreSQL"
participant RLS as "RLS Policies"
Client->>API : Query public feeds
API->>PG : SELECT from ceo_launches / startup_valuations
PG-->>API : Rows filtered by RLS
API-->>Client : Results
Client->>API : INSERT/UPDATE/DELETE founder_vault
API->>PG : Apply RLS policy (user_id = auth.uid())
PG-->>API : Success/Failure
API-->>Client : Response
```

**Diagram sources**
- [supabase.ts:1-28](file://lib/supabase.ts#L1-L28)
- [001_initial_schema.sql:73-90](file://supabase/migrations/001_initial_schema.sql#L73-L90)

## Detailed Component Analysis

### Table: ceo_launches
Purpose: Stores breaking CEO product launches and related intelligence.

Columns:
- id: UUID primary key, auto-generated
- executive_name: TEXT, required
- company_name: TEXT, required
- headline: TEXT, required
- breakthrough_summary: TEXT, required
- key_specs: JSONB array of key-value specs, default empty array
- market_impact: TEXT, optional
- source_url: TEXT, required
- is_breaking: BOOLEAN, default false
- published_at: TIMESTAMPTZ, default now()
- created_at: TIMESTAMPTZ, default now()

Indexes:
- published_at DESC for time-based sorting
- is_breaking WHERE true for fast filtering of breaking items
- executive_name and company_name for search/filter performance

Relationships:
- No explicit foreign keys to other tables
- Logical linkage via entity references in founder_vault (entity_type='launch', entity_id=id)

Design notes:
- JSONB allows evolving spec structures without schema changes
- Boolean flag enables efficient breaking-news filtering

**Section sources**
- [001_initial_schema.sql:11-23](file://supabase/migrations/001_initial_schema.sql#L11-L23)
- [001_initial_schema.sql:55-59](file://supabase/migrations/001_initial_schema.sql#L55-L59)
- [001_initial_schema.sql:68-71](file://supabase/migrations/001_initial_schema.sql#L68-L71)

### Table: startup_valuations
Purpose: Tracks startup valuations, funding rounds, and founder playbooks.

Columns:
- id: UUID primary key, auto-generated
- startup_name: TEXT, required
- sector: TEXT, required
- region: TEXT, restricted to 'India', 'Global', 'Hybrid'
- stage: TEXT, required
- valuation_usd: NUMERIC, optional
- amount_raised_usd: NUMERIC, optional
- lead_investors: TEXT[], optional
- founder_profile: JSONB object, default empty object
- tactical_playbook: TEXT, optional
- updated_at: TIMESTAMPTZ, default now()

Indexes:
- region, stage, sector for categorical filtering
- valuation_usd DESC NULLS LAST for top-valuation queries
- updated_at DESC for recency sorting

Relationships:
- No explicit foreign keys to other tables
- Logical linkage via founder_vault (entity_type='valuation', entity_id=id)

Design notes:
- ENUM-like behavior enforced via CHECK constraint on region
- JSONB founder_profile supports rich, evolving founder metadata
- Numeric fields allow precise monetary values

**Section sources**
- [001_initial_schema.sql:26-38](file://supabase/migrations/001_initial_schema.sql#L26-L38)
- [001_initial_schema.sql:61-66](file://supabase/migrations/001_initial_schema.sql#L61-L66)
- [001_initial_schema.sql:68-71](file://supabase/migrations/001_initial_schema.sql#L68-L71)

### Table: founder_vault
Purpose: User-scoped storage for saved intelligence items across entities.

Columns:
- id: UUID primary key, auto-generated
- user_id: UUID, required (references the authenticated user)
- entity_type: TEXT, restricted to 'launch', 'valuation', 'playbook'
- entity_id: UUID, required (logical reference to target entity)
- folder_name: TEXT, default 'Inbox'
- notes: TEXT, optional
- created_at: TIMESTAMPTZ, default now()

Indexes:
- user_id for user-scoped queries
- composite index on (entity_type, entity_id) for logical lookups
- composite index on (user_id, folder_name) for folder browsing

Relationships:
- No explicit foreign keys to other tables
- Logical references to ceo_launches.id and startup_valuations.id via entity_type/entity_id

Design notes:
- CHECK constraint ensures only supported entity types
- Foldering supports organizational workflows
- Strict RLS policies enforce per-user isolation

**Section sources**
- [001_initial_schema.sql:41-49](file://supabase/migrations/001_initial_schema.sql#L41-L49)
- [001_initial_schema.sql:68-71](file://supabase/migrations/001_initial_schema.sql#L68-L71)
- [001_initial_schema.sql:82-86](file://supabase/migrations/001_initial_schema.sql#L82-L86)

### Entity Relationship Model
Logical relationships between tables:

```mermaid
erDiagram
CEO_LAUNCHES {
uuid id PK
text executive_name
text company_name
text headline
text breakthrough_summary
jsonb key_specs
text market_impact
text source_url
boolean is_breaking
timestamptz published_at
timestamptz created_at
}
STARTUP_VALUATIONS {
uuid id PK
text startup_name
text sector
text region
text stage
numeric valuation_usd
numeric amount_raised_usd
text[] lead_investors
jsonb founder_profile
text tactical_playbook
timestamptz updated_at
}
FOUNDER_VAULT {
uuid id PK
uuid user_id
text entity_type
uuid entity_id
text folder_name
text notes
timestamptz created_at
}
FOUNDER_VAULT ||--o{ CEO_LAUNCHES : "entity_type='launch'"
FOUNDER_VAULT ||--o{ STARTUP_VALUATIONS : "entity_type='valuation'"
```

**Diagram sources**
- [001_initial_schema.sql:11-49](file://supabase/migrations/001_initial_schema.sql#L11-L49)

## Dependency Analysis
- Extensions: uuid-ossp and pgcrypto are enabled for UUID generation and cryptographic utilities.
- Realtime: ceo_launches and startup_valuations are included in the supabase_realtime publication for live updates.
- Application integration: The frontend initializes a Supabase client conditionally based on environment variables.

```mermaid
graph LR
EXT["Extensions<br/>uuid-ossp, pgcrypto"] --> PG["PostgreSQL"]
MIG["Migration<br/>001_initial_schema.sql"] --> PG
APP["Next.js App<br/>lib/supabase.ts"] --> |"HTTP/Realtime"| PG
```

**Diagram sources**
- [001_initial_schema.sql:7-8](file://supabase/migrations/001_initial_schema.sql#L7-L8)
- [001_initial_schema.sql:88-90](file://supabase/migrations/001_initial_schema.sql#L88-L90)
- [supabase.ts:1-28](file://lib/supabase.ts#L1-L28)

**Section sources**
- [001_initial_schema.sql:7-8](file://supabase/migrations/001_initial_schema.sql#L7-L8)
- [001_initial_schema.sql:88-90](file://supabase/migrations/001_initial_schema.sql#L88-L90)
- [supabase.ts:1-28](file://lib/supabase.ts#L1-L28)

## Performance Considerations
Indexing strategy focuses on frequent filters and sorts:
- Time-based ordering on ceo_launches.published_at
- Breaking news filtering via partial index on ceo_launches.is_breaking
- Categorical filters on startup_valuations.region, .stage, .sector
- Top valuation queries via valuation_usd DESC NULLS LAST
- User-scoped vault queries via user_id and folder_name

Recommendations:
- Use parameterized queries to leverage indexes effectively
- Avoid leading wildcards in LIKE patterns
- Prefer JSONB operators (@>, ?, ->>) for targeted metadata queries
- Monitor query plans for full table scans and adjust indexes accordingly

[No sources needed since this section provides general guidance]

## Security and Access Control
Row-Level Security (RLS) policies:
- Public read access for ceo_launches and startup_valuations
- Strict per-user isolation for founder_vault:
  - SELECT: user must match row.user_id
  - INSERT: user must set row.user_id to their own ID
  - UPDATE: user can update only their own rows
  - DELETE: user can delete only their own rows

Authentication:
- The Supabase client is initialized with session persistence and token refresh when environment variables are provided.

```mermaid
flowchart TD
Start(["Request"]) --> CheckAuth{"Authenticated?"}
CheckAuth --> |No| PublicRead["Public Read Allowed<br/>ceo_launches/startup_valuations"]
CheckAuth --> |Yes| VaultOps["Vault Operations"]
VaultOps --> PolicyCheck{"user_id == auth.uid()?"}
PolicyCheck --> |Yes| Allow["Allow Operation"]
PolicyCheck --> |No| Deny["Deny Operation"]
```

**Diagram sources**
- [001_initial_schema.sql:73-86](file://supabase/migrations/001_initial_schema.sql#L73-L86)
- [supabase.ts:15-26](file://lib/supabase.ts#L15-L26)

**Section sources**
- [001_initial_schema.sql:73-86](file://supabase/migrations/001_initial_schema.sql#L73-L86)
- [supabase.ts:1-28](file://lib/supabase.ts#L1-L28)

## Data Integrity and Constraints
Constraints summary:
- Primary keys: All tables use UUID primary keys generated at insert time
- NOT NULL: Required fields enforce presence of essential data
- CHECK constraints:
  - startup_valuations.region limited to 'India', 'Global', 'Hybrid'
  - founder_vault.entity_type limited to 'launch', 'valuation', 'playbook'
- Default values: Timestamps default to current time; JSONB defaults to empty structures

Foreign keys:
- No explicit foreign key constraints are defined
- Logical referential integrity is maintained via entity_type/entity_id in founder_vault

Recommendations:
- Consider adding explicit foreign keys if strict referential integrity is required
- Add triggers to validate JSONB schemas where necessary

**Section sources**
- [001_initial_schema.sql:11-49](file://supabase/migrations/001_initial_schema.sql#L11-L49)

## Common Queries and Insertion Patterns
Examples of typical operations (described conceptually):
- Fetch latest breaking CEO launches ordered by publish time
- Filter startup valuations by region and stage
- Retrieve top N startups by valuation
- Save an item into the Founder Vault scoped to the current user
- Retrieve vault items by folder and user

Note: These are conceptual examples; actual SQL should be constructed using the column names and constraints described above.

[No sources needed since this section provides general guidance]

## Migration Procedures
To apply the schema:
1. Run the migration script in your Supabase SQL Editor
2. Verify extensions are enabled
3. Confirm tables, indexes, and RLS policies exist
4. Validate Realtime publication includes the intended tables

Environment setup:
- Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
- The app will initialize the Supabase client when these variables are valid

**Section sources**
- [README.md:136-142](file://README.md#L136-L142)
- [supabase.ts:1-28](file://lib/supabase.ts#L1-L28)
- [001_initial_schema.sql:1-92](file://supabase/migrations/001_initial_schema.sql#L1-L92)

## Backup and Restore Strategies
Recommended practices:
- Use Supabase’s built-in backup features or automated snapshots
- Export critical datasets periodically using pg_dump for point-in-time recovery
- Test restore procedures regularly to ensure recoverability
- Encrypt backups at rest and restrict access to authorized personnel

[No sources needed since this section provides general guidance]

## Stored Procedures, Triggers, and Functions
Current state:
- No stored procedures, triggers, or custom functions are defined in the initial schema
- Business logic is primarily handled in the application layer and enforced via RLS policies

Future considerations:
- Add triggers to maintain audit logs or derived metrics
- Implement functions for complex JSONB validations or transformations
- Centralize business rules in database functions to ensure consistency

**Section sources**
- [001_initial_schema.sql:1-92](file://supabase/migrations/001_initial_schema.sql#L1-L92)

## Troubleshooting Guide
Common issues and resolutions:
- Missing Supabase configuration: Ensure environment variables are set correctly; the client initialization guards against invalid URLs and keys
- RLS denials: Verify that user_id matches the authenticated user for vault operations
- Slow queries: Review query plans and ensure appropriate indexes are used; avoid leading wildcard searches
- Realtime not updating: Confirm tables are included in the supabase_realtime publication

Operational checks:
- Validate extension availability (uuid-ossp, pgcrypto)
- Confirm RLS policies are enabled on all relevant tables
- Inspect Realtime publication membership

**Section sources**
- [supabase.ts:1-28](file://lib/supabase.ts#L1-L28)
- [001_initial_schema.sql:7-8](file://supabase/migrations/001_initial_schema.sql#L7-L8)
- [001_initial_schema.sql:73-90](file://supabase/migrations/001_initial_schema.sql#L73-L90)

## Conclusion
The TitanPulse database schema is intentionally lean and extensible, leveraging JSONB for flexibility and RLS for strong per-user isolation. Indexing targets the most common access patterns, enabling responsive dashboards and real-time updates. While no stored procedures or triggers are present in the initial schema, the design leaves room for future enhancements to enforce stricter integrity and encapsulate business logic at the database layer.

[No sources needed since this section summarizes without analyzing specific files]