# PlaybookModal Component

<cite>
**Referenced Files in This Document**
- [PlaybookModal.tsx](file://components/PlaybookModal.tsx)
- [page.tsx](file://app/page.tsx)
- [types.ts](file://lib/types.ts)
- [format.ts](file://lib/format.ts)
- [hooks.ts](file://lib/hooks.ts)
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
PlaybookModal is the detailed content viewer modal for startup tactical playbooks. It renders a rich, structured breakdown of a startup’s early wedge, tech stack, financial indicators, and growth loop, while providing interactive actions such as bookmarking and copying the playbook brief to the clipboard. The modal integrates with the application’s state system through props, manages its own lifecycle (open/close, keyboard handling, body scroll lock), and exposes clear extension points for customization and integration.

## Project Structure
The component lives under components and is consumed by the root page. Supporting types, formatting utilities, and hooks are located under lib.

```mermaid
graph TB
Page["app/page.tsx"] --> PM["components/PlaybookModal.tsx"]
PM --> Types["lib/types.ts"]
PM --> Format["lib/format.ts"]
PM --> Hooks["lib/hooks.ts"]
```

**Diagram sources**
- [page.tsx:356-361](file://app/page.tsx#L356-L361)
- [PlaybookModal.tsx:1-17](file://components/PlaybookModal.tsx#L1-L17)
- [types.ts:31-53](file://lib/types.ts#L31-L53)
- [format.ts:43-66](file://lib/format.ts#L43-L66)
- [hooks.ts:26-35](file://lib/hooks.ts#L26-L35)

**Section sources**
- [PlaybookModal.tsx:1-17](file://components/PlaybookModal.tsx#L1-L17)
- [page.tsx:356-361](file://app/page.tsx#L356-L361)

## Core Components
- PlaybookModal: Renders the modal UI, handles open state derived from data, keyboard interactions, clipboard copy, and bookmark action delegation.
- StartupValuation and TacticalPlaybook: Data contracts that define what the modal expects to render.
- format.copyToClipboard: Clipboard utility used by the modal’s copy action.
- useLockBodyScroll: Hook to prevent background scrolling when the modal is open.

Key responsibilities:
- Content binding via valuation prop.
- Modal behavior configuration via onClose, onBookmark, and isBookmarked.
- Accessibility attributes for dialog semantics.
- Keyboard support for Escape key to close.
- Body scroll lock during modal open.

**Section sources**
- [PlaybookModal.tsx:19-47](file://components/PlaybookModal.tsx#L19-L47)
- [types.ts:31-53](file://lib/types.ts#L31-L53)
- [format.ts:43-66](file://lib/format.ts#L43-L66)
- [hooks.ts:26-35](file://lib/hooks.ts#L26-L35)

## Architecture Overview
PlaybookModal is a presentational and interaction-focused component. State ownership remains at the page level; the modal receives data and callbacks.

```mermaid
sequenceDiagram
participant App as "app/page.tsx"
participant Grid as "IntelligenceGrid"
participant Modal as "PlaybookModal"
participant Vault as "useVault"
App->>App : setSelectedPlaybook(val)
App->>Modal : <PlaybookModal valuation={selectedPlaybook} onClose={() => setSelectedPlaybook(null)} onBookmark={handleBookmarkValuation} isBookmarked={...} />
Modal->>Modal : useLockBodyScroll(isOpen)
Modal->>Modal : useEffect(keydown ESC)
Modal-->>App : onClose()
Modal->>App : onBookmark(val)
App->>Vault : toggleBookmark(...)
Vault-->>App : action result
App-->>Modal : updated isBookmarked
```

**Diagram sources**
- [page.tsx:356-361](file://app/page.tsx#L356-L361)
- [PlaybookModal.tsx:32-47](file://components/PlaybookModal.tsx#L32-L47)
- [PlaybookModal.tsx:90-108](file://components/PlaybookModal.tsx#L90-L108)

## Detailed Component Analysis

### Props Interface
- valuation: StartupValuation | null — The full startup valuation object containing founder profile and optional tactical playbook.
- onClose: () => void — Callback to close the modal.
- onBookmark: (val: StartupValuation) => void — Callback to add/remove the valuation/playbook from the vault.
- isBookmarked: boolean — Current bookmarked state for visual feedback.

Notes:
- The modal only renders when valuation.tactical_playbook exists; otherwise it returns null.
- All user-facing text and values are bound directly to fields in StartupValuation and TacticalPlaybook.

**Section sources**
- [PlaybookModal.tsx:19-33](file://components/PlaybookModal.tsx#L19-L33)
- [types.ts:39-53](file://lib/types.ts#L39-L53)

### Modal Lifecycle Management
- Open condition: Derived from Boolean(valuation?.tactical_playbook).
- Body scroll lock: Applied via useLockBodyScroll(isModalOpen).
- Keyboard handling: Adds a window keydown listener when open to handle Escape and remove it on cleanup.
- Cleanup: Effect cleanup removes event listeners; hook restores body overflow.

```mermaid
flowchart TD
Start(["Render"]) --> CheckData["Check valuation and tactical_playbook"]
CheckData --> |Missing| ReturnNull["Return null (no render)"]
CheckData --> |Present| SetOpen["Set isModalOpen = true"]
SetOpen --> LockScroll["Lock body scroll"]
SetOpen --> AddListener["Add ESC keydown listener"]
AddListener --> HandleESC{"Escape pressed?"}
HandleESC --> |Yes| Close["Call onClose()"]
HandleESC --> |No| RenderUI["Render modal UI"]
Close --> RemoveListener["Remove keydown listener"]
Close --> UnlockScroll["Unlock body scroll"]
RenderUI --> End(["Idle until close"])
```

**Diagram sources**
- [PlaybookModal.tsx:32-47](file://components/PlaybookModal.tsx#L32-L47)
- [hooks.ts:26-35](file://lib/hooks.ts#L26-L35)

**Section sources**
- [PlaybookModal.tsx:32-47](file://components/PlaybookModal.tsx#L32-L47)
- [hooks.ts:26-35](file://lib/hooks.ts#L26-L35)

### Content Rendering Pipeline
The modal renders four primary sections:
- Early Wedge: Displays pb.early_wedge.
- Production Tech Stack: Maps over pb.tech_stack to render tags.
- Financials & Unit Economics: Shows burn rate/runway and unit economics with decorative gauge bars.
- Repeatable Growth Loop: Displays pb.growth_loop.

Additional header/footer elements include:
- Header: Startup name, region/city hub, founder info, bookmark button, close button.
- Footer: Copy playbook brief button and formatted valuation/stage display.

Accessibility:
- role="dialog", aria-modal="true", aria-labelledby pointing to the title element id.

**Section sources**
- [PlaybookModal.tsx:59-199](file://components/PlaybookModal.tsx#L59-L199)

### Interaction Handlers
- Bookmark: Delegates to onBookmark(valuation). Visual state controlled by isBookmarked.
- Close: Calls onClose. Also triggered by clicking the backdrop or pressing Escape.
- Copy Playbook Brief: Formats a summary string using valuation and tactical playbook fields, then uses copyToClipboard. A temporary copied state provides visual feedback.

```mermaid
sequenceDiagram
participant User as "User"
participant Modal as "PlaybookModal"
participant Clipboard as "copyToClipboard"
participant App as "app/page.tsx"
User->>Modal : Click "Copy Teardown Brief"
Modal->>Modal : Build summary text
Modal->>Clipboard : copyToClipboard(text)
Clipboard-->>Modal : boolean success
Modal->>Modal : setCopied(true) briefly
User->>Modal : Click "Bookmark"
Modal->>App : onBookmark(valuation)
App-->>Modal : Updated isBookmarked via parent state
```

**Diagram sources**
- [PlaybookModal.tsx:51-57](file://components/PlaybookModal.tsx#L51-L57)
- [PlaybookModal.tsx:90-108](file://components/PlaybookModal.tsx#L90-L108)
- [format.ts:43-66](file://lib/format.ts#L43-L66)

**Section sources**
- [PlaybookModal.tsx:51-57](file://components/PlaybookModal.tsx#L51-L57)
- [PlaybookModal.tsx:90-108](file://components/PlaybookModal.tsx#L90-L108)
- [format.ts:43-66](file://lib/format.ts#L43-L66)

### Customization Options
- Styling: The modal uses Tailwind utility classes for layout, colors, spacing, and animations. You can adjust these classes to match your design system.
- Actions: Replace onBookmark with any custom handler to integrate with your persistence layer or analytics.
- Content: Extend the rendering pipeline to include additional fields from TacticalPlaybook or StartupValuation.

[No sources needed since this section provides general guidance]

### Embedding Different Content Types
- Textual content: early_wedge, growth_loop, unit_economics, burn_rate_runway are rendered as plain text.
- Lists: tech_stack is rendered as a list of tags.
- Numeric/metric displays: Valuation and stage are shown in the footer using formatCurrency.

If you need to embed richer content (e.g., HTML or markdown), consider adding a dedicated renderer prop and sanitizing input before rendering.

**Section sources**
- [PlaybookModal.tsx:113-180](file://components/PlaybookModal.tsx#L113-L180)
- [PlaybookModal.tsx:183-196](file://components/PlaybookModal.tsx#L183-L196)
- [format.ts:7-12](file://lib/format.ts#L7-L12)

### Implementing Custom Actions
- Replace onBookmark with a custom function to persist bookmarks to a database or local storage.
- Add new buttons in the header or footer to trigger analytics events, share links, or export functionality.
- Use the existing copyToClipboard utility for consistent clipboard behavior across browsers.

**Section sources**
- [PlaybookModal.tsx:90-108](file://components/PlaybookModal.tsx#L90-L108)
- [format.ts:43-66](file://lib/format.ts#L43-L66)

### Keyboard Navigation and Focus Management
- Escape key closes the modal via a window keydown listener.
- The modal sets dialog accessibility attributes for screen readers.
- Focus management beyond Escape is not implemented; consider focusing the first focusable element inside the modal on open and returning focus to the trigger on close.

**Section sources**
- [PlaybookModal.tsx:38-45](file://components/PlaybookModal.tsx#L38-L45)
- [PlaybookModal.tsx:60-66](file://components/PlaybookModal.tsx#L60-L66)

### Integration Patterns with Routing and State Systems
- State ownership: The parent page holds selectedPlaybook and passes it down. Closing resets the state to null.
- Bookmarking: The parent delegates to useVault via handleBookmarkValuation, which toggles bookmarks and shows toast notifications.
- Triggering from other components: IntelligenceGrid calls onInspectPlaybook to set selectedPlaybook, opening the modal.

```mermaid
graph LR
IG["IntelligenceGrid"] --> |onInspectPlaybook| Page["app/page.tsx"]
Page --> |selectedPlaybook| PM["PlaybookModal"]
PM --> |onClose| Page
PM --> |onBookmark| Page
Page --> |toggleBookmark| Vault["useVault"]
```

**Diagram sources**
- [page.tsx:341-349](file://app/page.tsx#L341-L349)
- [page.tsx:356-361](file://app/page.tsx#L356-L361)
- [PlaybookModal.tsx:90-108](file://components/PlaybookModal.tsx#L90-L108)

**Section sources**
- [page.tsx:341-361](file://app/page.tsx#L341-L361)

## Dependency Analysis
Direct dependencies of PlaybookModal:
- React (component framework)
- lucide-react icons
- @/lib/types.StartupValuation
- @/lib.format.formatCurrency, copyToClipboard
- @/lib.hooks.useLockBodyScroll

```mermaid
graph TB
PM["PlaybookModal.tsx"] --> R["React"]
PM --> L["lucide-react"]
PM --> T["@/lib/types.ts"]
PM --> F["@/lib/format.ts"]
PM --> H["@/lib/hooks.ts"]
```

**Diagram sources**
- [PlaybookModal.tsx:1-17](file://components/PlaybookModal.tsx#L1-L17)

**Section sources**
- [PlaybookModal.tsx:1-17](file://components/PlaybookModal.tsx#L1-L17)

## Performance Considerations
- Conditional rendering: The modal returns null if valuation or tactical_playbook is missing, preventing unnecessary DOM creation.
- Lightweight content: The current content is mostly text and small lists; no heavy third-party renderers are used.
- Clipboard operations: copyToClipboard includes fallback logic to avoid blocking the main thread.
- Scroll lock: Body scroll lock is applied only when the modal is open.

Optimization recommendations:
- Memoize expensive computations if you extend the modal with derived metrics.
- If embedding large rich text, consider lazy loading or virtualized rendering for long sections.
- Debounce or throttle any frequent re-renders caused by parent state updates.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Modal does not open: Ensure valuation.tactical_playbook is present; the modal requires it to render.
- Escape key does not close: Verify the keydown listener is attached and onClose is correctly wired.
- Background scroll not locked: Confirm useLockBodyScroll is called with the correct open state.
- Bookmark state not updating: Ensure onBookmark updates parent state and isBookmarked reflects the latest value.
- Copy fails silently: copyToClipboard returns false on failure; check browser permissions and environment.

**Section sources**
- [PlaybookModal.tsx:32-47](file://components/PlaybookModal.tsx#L32-L47)
- [PlaybookModal.tsx:51-57](file://components/PlaybookModal.tsx#L51-L57)
- [hooks.ts:26-35](file://lib/hooks.ts#L26-L35)
- [format.ts:43-66](file://lib/format.ts#L43-L66)

## Conclusion
PlaybookModal provides a focused, accessible, and interactive view of startup tactical playbooks. It cleanly separates presentation from state management, integrates seamlessly with the application’s vault and clipboard utilities, and offers clear extension points for customization. By following the patterns outlined here, you can safely extend the modal’s capabilities, improve performance for larger content blocks, and maintain strong accessibility and user experience standards.