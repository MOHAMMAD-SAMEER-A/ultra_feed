# TypeScript Interfaces

<cite>
**Referenced Files in This Document**
- [types.ts](file://lib/types.ts)
- [initialData.ts](file://lib/initialData.ts)
- [page.tsx](file://app/page.tsx)
- [ExecutiveTopBar.tsx](file://components/ExecutiveTopBar.tsx)
- [HeroLaunchpad.tsx](file://components/HeroLaunchpad.tsx)
- [IntelligenceGrid.tsx](file://components/IntelligenceGrid.tsx)
- [useVault.ts](file://lib/useVault.ts)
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
This document provides comprehensive documentation for TitanPulse’s core TypeScript interfaces that power the executive intelligence terminal. It focuses on:
- CeoLaunch for CEO announcements and breaking product drops
- StartupValuation for startup valuation data with nested founder profiles and tactical playbooks
- VaultItem for bookmarked content with discriminated entity types
- ExecutiveTickerItem for real-time market telemetry across token costs, India deals, CEO status, and macro alerts

The goal is to clarify field semantics, validation rules, optional properties, and usage patterns across the application so both technical and non-technical readers can understand how these types shape the UI, data flows, and storage behavior.

## Project Structure
TitanPulse organizes its type definitions centrally under lib/types.ts and consumes them throughout the app and components. The key files involved in interface usage include:
- lib/types.ts: Core type definitions
- lib/initialData.ts: Seed data conforming to the types
- app/page.tsx: Orchestrates state, bookmarking, and mock injection using the types
- components/ExecutiveTopBar.tsx: Renders the live ticker using ExecutiveTickerItem
- components/HeroLaunchpad.tsx: Displays featured CeoLaunch details
- components/IntelligenceGrid.tsx: Lists launches and valuations, integrates bookmarking logic
- lib/useVault.ts: Manages vault operations and persists VaultItem entries

```mermaid
graph TB
Types["lib/types.ts"] --> InitialData["lib/initialData.ts"]
Types --> Page["app/page.tsx"]
Types --> ExecTopBar["components/ExecutiveTopBar.tsx"]
Types --> Hero["components/HeroLaunchpad.tsx"]
Types --> Grid["components/IntelligenceGrid.tsx"]
Types --> UseVault["lib/useVault.ts"]
```

**Diagram sources**
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [initialData.ts:1-285](file://lib/initialData.ts#L1-L285)
- [page.tsx:164-209](file://app/page.tsx#L164-L209)
- [ExecutiveTopBar.tsx:148-217](file://components/ExecutiveTopBar.tsx#L148-L217)
- [HeroLaunchpad.tsx:120-140](file://components/HeroLaunchpad.tsx#L120-L140)
- [IntelligenceGrid.tsx:270-292](file://components/IntelligenceGrid.tsx#L270-L292)
- [useVault.ts:88-172](file://lib/useVault.ts#L88-L172)

**Section sources**
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [initialData.ts:1-285](file://lib/initialData.ts#L1-L285)
- [page.tsx:164-209](file://app/page.tsx#L164-L209)
- [ExecutiveTopBar.tsx:148-217](file://components/ExecutiveTopBar.tsx#L148-L217)
- [HeroLaunchpad.tsx:120-140](file://components/HeroLaunchpad.tsx#L120-L140)
- [IntelligenceGrid.tsx:270-292](file://components/IntelligenceGrid.tsx#L270-L292)
- [useVault.ts:88-172](file://lib/useVault.ts#L88-L172)

## Core Components
This section summarizes the primary interfaces and their roles:
- KeySpec: A simple label-value pair used within CeoLaunch.key_specs arrays.
- CeoLaunch: Represents a CEO announcement or breaking launch card with metadata and optional fields.
- FounderProfile: Nested profile describing a startup founder.
- TacticalPlaybook: Optional deep-dive into a startup’s growth strategy and unit economics.
- StartupValuation: Startup valuation record including financials, region/stage classification, and nested founder_profile; optionally includes tactical_playbook.
- VaultItem: Bookmark entry with discriminated entity_type ('launch' | 'valuation' | 'playbook') and folder categorization.
- ExecutiveTickerItem: Real-time market item with discriminated type ('token_cost' | 'india_deal' | 'ceo_status' | 'macro_alert').

These interfaces are consumed by seed data, UI components, and the vault hook to ensure consistent data shapes across the application.

**Section sources**
- [types.ts:1-77](file://lib/types.ts#L1-L77)

## Architecture Overview
The interfaces define the contract between data sources (seed data and streams), UI components, and local/synced storage. The following diagram maps how the core interfaces flow through the system:

```mermaid
sequenceDiagram
participant Data as "Seed Data<br/>lib/initialData.ts"
participant Types as "Type Definitions<br/>lib/types.ts"
participant Page as "Dashboard State<br/>app/page.tsx"
participant Grid as "Intelligence Grid<br/>components/IntelligenceGrid.tsx"
participant Hero as "Hero Launchpad<br/>components/HeroLaunchpad.tsx"
participant TopBar as "Live Ticker<br/>components/ExecutiveTopBar.tsx"
participant Vault as "Founder Vault Hook<br/>lib/useVault.ts"
Data->>Types : Conforms to CeoLaunch / StartupValuation / ExecutiveTickerItem
Types-->>Page : Enforces runtime contracts
Page->>Grid : Passes launches and valuations
Page->>Hero : Provides featured CeoLaunch
Page->>Vault : Calls toggleBookmark(entityId, entityType, title, subtitle, folderName, metadata)
Vault-->>Page : Returns 'added' | 'removed'
TopBar->>Types : Renders ExecutiveTickerItem items
Grid->>Types : Filters and renders based on entity_type discrimination
```

**Diagram sources**
- [initialData.ts:1-285](file://lib/initialData.ts#L1-L285)
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [page.tsx:164-209](file://app/page.tsx#L164-L209)
- [IntelligenceGrid.tsx:270-292](file://components/IntelligenceGrid.tsx#L270-L292)
- [HeroLaunchpad.tsx:120-140](file://components/HeroLaunchpad.tsx#L120-L140)
- [ExecutiveTopBar.tsx:148-217](file://components/ExecutiveTopBar.tsx#L148-L217)
- [useVault.ts:88-172](file://lib/useVault.ts#L88-L172)

## Detailed Component Analysis

### CeoLaunch Interface
CeoLaunch models CEO announcements and breaking product drops. It includes:
- Required fields: id, executive_name, company_name, headline, breakthrough_summary, key_specs, market_impact, source_url, is_breaking, published_at, created_at
- Optional fields: avatar_url, verified_source, read_time_seconds
- key_specs is an array of KeySpec objects (label/value pairs)

Validation and usage patterns:
- executive_name and company_name identify the speaker and organization
- headline and breakthrough_summary provide editorial summaries
- key_specs should contain meaningful specs like compute, bandwidth, pricing, delivery dates
- market_impact describes disruption implications
- source_url links to the original wire or keynote
- is_breaking indicates high-priority updates
- Timestamps use ISO strings for published_at and created_at
- Optional fields enhance presentation and verification context

Usage examples in the app:
- HeroLaunchpad displays executive_name, company_name, verified_source, and headline
- IntelligenceGrid lists launches and shows market_impact and source_url
- page.tsx constructs new CeoLaunch entries during simulated injections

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
+string? avatar_url
+string? verified_source
+number? read_time_seconds
}
CeoLaunch --> KeySpec : "uses"
```

**Diagram sources**
- [types.ts:1-21](file://lib/types.ts#L1-L21)

**Section sources**
- [types.ts:1-21](file://lib/types.ts#L1-L21)
- [HeroLaunchpad.tsx:120-140](file://components/HeroLaunchpad.tsx#L120-L140)
- [IntelligenceGrid.tsx:387-401](file://components/IntelligenceGrid.tsx#L387-L401)
- [page.tsx:258-294](file://app/page.tsx#L258-L294)

### StartupValuation Interface
StartupValuation models startup valuation records with nested founder profiles and optional tactical playbooks. It includes:
- Required fields: id, startup_name, sector, region, stage, valuation_usd, amount_raised_usd, lead_investors, founder_profile, updated_at
- Optional fields: city_hub, implied_multiple, tactical_playbook
- region is constrained to 'India' | 'Global' | 'Hybrid'
- stage is a string representing funding stages such as Seed, Series A, Series B, Pre-IPO, Decacorn
- founder_profile is a nested object with required fields founder_name, age_bracket, background and optional alma_mater, prior_role
- tactical_playbook is optional and contains early_wedge, tech_stack, burn_rate_runway, unit_economics, growth_loop

Validation and usage patterns:
- valuation_usd and amount_raised_usd are numeric USD values
- lead_investors is an array of investor names
- city_hub is optional but commonly used to indicate hubs like Bengaluru or San Francisco
- implied_multiple is optional and may represent multiples like ARR
- tactical_playbook presence determines whether playbook modal is available

Usage examples in the app:
- IntelligenceGrid checks val.region === 'India' for regional styling
- IntelligenceGrid opens playbook inspection when val.tactical_playbook exists
- page.tsx toggles bookmarks with entity_type 'playbook' if tactical_playbook exists, otherwise 'valuation'

```mermaid
classDiagram
class FounderProfile {
+string founder_name
+string age_bracket
+string background
+string? alma_mater
+string? prior_role
}
class TacticalPlaybook {
+string early_wedge
+string[] tech_stack
+string burn_rate_runway
+string unit_economics
+string growth_loop
}
class StartupValuation {
+string id
+string startup_name
+string sector
+string region
+string? city_hub
+string stage
+number valuation_usd
+number amount_raised_usd
+string? implied_multiple
+string[] lead_investors
+FounderProfile founder_profile
+TacticalPlaybook? tactical_playbook
+string updated_at
}
StartupValuation --> FounderProfile : "contains"
StartupValuation --> TacticalPlaybook : "optional"
```

**Diagram sources**
- [types.ts:23-53](file://lib/types.ts#L23-L53)

**Section sources**
- [types.ts:23-53](file://lib/types.ts#L23-L53)
- [IntelligenceGrid.tsx:406-414](file://components/IntelligenceGrid.tsx#L406-L414)
- [page.tsx:188-209](file://app/page.tsx#L188-L209)
- [initialData.ts:111-142](file://lib/initialData.ts#L111-L142)

### VaultItem Interface
VaultItem represents bookmarked content with discriminated entity_type:
- Required fields: id, user_id, entity_type, entity_id, folder_name, title, subtitle, created_at
- Optional fields: notes, metadata
- entity_type discriminates between 'launch', 'valuation', and 'playbook'
- folder_name is constrained to specific categories: 'Pitch Deck Comps', 'AI Tech Stack', 'Product Ideas', 'Executive Briefings', 'General'

Validation and usage patterns:
- entity_id ties the bookmark to the originating entity (launch.id or valuation.id)
- folder_name controls grouping in the vault drawer
- metadata is a flexible Record<string, any> for additional context
- user_id is set to a placeholder value in local mode

Usage examples in the app:
- page.tsx calls toggleBookmark with entity_type derived from context (e.g., 'playbook' vs 'valuation')
- useVault.ts creates VaultItem entries, persists locally, and optionally syncs to Supabase

```mermaid
flowchart TD
Start(["Toggle Bookmark"]) --> CheckBookmarked{"Is entity already bookmarked?"}
CheckBookmarked --> |Yes| Remove["Remove existing VaultItem"]
CheckBookmarked --> |No| Create["Create VaultItem with entity_type, entity_id, title, subtitle, folder_name, metadata"]
Create --> Persist["Persist to local storage and optionally Supabase"]
Remove --> Persist
Persist --> Return["Return 'added' | 'removed'"]
```

**Diagram sources**
- [useVault.ts:135-161](file://lib/useVault.ts#L135-L161)
- [page.tsx:164-209](file://app/page.tsx#L164-L209)

**Section sources**
- [types.ts:55-66](file://lib/types.ts#L55-L66)
- [useVault.ts:88-172](file://lib/useVault.ts#L88-L172)
- [page.tsx:164-209](file://app/page.tsx#L164-L209)

### ExecutiveTickerItem Interface
ExecutiveTickerItem models real-time market data with discriminated type:
- Required fields: id, type, label, value
- Optional fields: delta, is_positive
- type discriminates among 'token_cost', 'india_deal', 'ceo_status', 'macro_alert'

Validation and usage patterns:
- label identifies the subject (e.g., model name, startup deal, executive event)
- value presents the current metric or status
- delta provides change indicators (e.g., percentage, throughput, status)
- is_positive indicates favorable directionality for display styling

Usage examples in the app:
- ExecutiveTopBar renders ticker items and applies conditional styling based on type and delta
- initialData.ts seeds EXECUTIVE_TICKER_DATA conforming to this interface

```mermaid
classDiagram
class ExecutiveTickerItem {
+string id
+string type
+string label
+string value
+string? delta
+boolean? is_positive
}
```

**Diagram sources**
- [types.ts:68-75](file://lib/types.ts#L68-L75)

**Section sources**
- [types.ts:68-75](file://lib/types.ts#L68-L75)
- [ExecutiveTopBar.tsx:148-217](file://components/ExecutiveTopBar.tsx#L148-L217)
- [initialData.ts:276-285](file://lib/initialData.ts#L276-L285)

## Dependency Analysis
The interfaces create clear boundaries and dependencies:
- KeySpec is used by CeoLaunch.key_specs
- FounderProfile is nested inside StartupValuation
- TacticalPlaybook is optional within StartupValuation
- VaultItem references external entities via entity_id and uses entity_type for discrimination
- ExecutiveTickerItem is independent and consumed by the top bar

```mermaid
graph TB
KeySpec["KeySpec"] --> CeoLaunch["CeoLaunch"]
FounderProfile["FounderProfile"] --> StartupValuation["StartupValuation"]
TacticalPlaybook["TacticalPlaybook"] --> StartupValuation
VaultItem["VaultItem"] --> ExternalEntities["External Entities<br/>launch/valuation/playbook"]
ExecutiveTickerItem["ExecutiveTickerItem"] --> TopBar["ExecutiveTopBar"]
```

**Diagram sources**
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [ExecutiveTopBar.tsx:148-217](file://components/ExecutiveTopBar.tsx#L148-L217)

**Section sources**
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [ExecutiveTopBar.tsx:148-217](file://components/ExecutiveTopBar.tsx#L148-L217)

## Performance Considerations
- Type safety reduces runtime errors and improves developer experience
- Discriminated unions (entity_type, type) enable efficient branching in UI rendering
- Optional fields allow graceful degradation when data is incomplete
- Local storage persistence in useVault minimizes network overhead
- Seeded data in initialData.ts ensures fast initial render without network dependency

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Missing required fields: Ensure all required fields are present when constructing CeoLaunch, StartupValuation, VaultItem, and ExecutiveTickerItem
- Incorrect enum values: Validate region and folder_name against allowed literals
- Optional fields handling: Guard access to optional fields like avatar_url, verified_source, read_time_seconds, city_hub, implied_multiple, tactical_playbook, notes, metadata, delta, is_positive
- Bookmark mismatches: Verify entity_id matches the originating entity and entity_type aligns with the intended category
- Ticker display anomalies: Confirm type values match expected categories and delta formatting is consistent

**Section sources**
- [types.ts:1-77](file://lib/types.ts#L1-L77)
- [useVault.ts:88-172](file://lib/useVault.ts#L88-L172)
- [ExecutiveTopBar.tsx:148-217](file://components/ExecutiveTopBar.tsx#L148-L217)

## Conclusion
TitanPulse’s TypeScript interfaces establish a robust contract for CEO announcements, startup valuations, bookmarked content, and real-time market telemetry. By enforcing strict typing, discriminated unions, and optional fields, the application achieves clarity, maintainability, and resilience across UI components and data flows. Adhering to these interfaces ensures consistent behavior, predictable rendering, and reliable storage synchronization.

[No sources needed since this section summarizes without analyzing specific files]