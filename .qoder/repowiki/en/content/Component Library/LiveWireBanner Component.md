# LiveWireBanner Component

<cite>
**Referenced Files in This Document**
- [LiveWireBanner.tsx](file://components/LiveWireBanner.tsx)
- [route.ts](file://app/api/stream/launches/route.ts)
- [types.ts](file://lib/types.ts)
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
This document provides comprehensive documentation for the LiveWireBanner component, which implements a breaking news notification system with auto-dismiss functionality and real-time updates. It explains the component’s props interface, styling approach, behavior controls, integration with the server-sent events (SSE) streaming API, and accessibility considerations. It also includes guidance on customization, dismissal actions, priority handling, performance optimization, and memory management for long-running sessions.

## Project Structure
The LiveWireBanner is a client-side React component that renders a top-of-page notification banner for “breaking” executive announcements. It receives the latest drop via props and exposes callbacks for user interactions such as viewing details or dismissing the notification. The SSE endpoint at /api/stream/launches periodically emits new drops and heartbeats to clients.

```mermaid
graph TB
Client["Client App"] --> Banner["LiveWireBanner.tsx"]
Client --> SSE["/api/stream/launches/route.ts"]
SSE --> Types["lib/types.ts"]
Banner --> Types
```

**Diagram sources**
- [LiveWireBanner.tsx:1-83](file://components/LiveWireBanner.tsx#L1-L83)
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [types.ts:1-21](file://lib/types.ts#L1-L21)

**Section sources**
- [LiveWireBanner.tsx:1-83](file://components/LiveWireBanner.tsx#L1-L83)
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [types.ts:1-21](file://lib/types.ts#L1-L21)

## Core Components
- LiveWireBanner: A client-side React component that displays the most recent breaking announcement, supports manual dismissal, and auto-dismisses after a fixed interval. It uses ARIA attributes for accessibility and Tailwind CSS for styling.
- SSE Streaming Endpoint: An API route that streams initial state and periodic “BREAKING_DROP” events along with heartbeats. It also supports manual injection of new drops via POST.

Key responsibilities:
- LiveWireBanner: render notification UI, manage auto-dismiss timer, expose view/dismiss actions.
- SSE Endpoint: broadcast initial launches, simulate periodic breaking drops, emit heartbeats, handle disconnects, cap ring buffer size.

**Section sources**
- [LiveWireBanner.tsx:7-11](file://components/LiveWireBanner.tsx#L7-L11)
- [LiveWireBanner.tsx:15-27](file://components/LiveWireBanner.tsx#L15-L27)
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [route.ts:194-224](file://app/api/stream/launches/route.ts#L194-L224)

## Architecture Overview
The LiveWireBanner integrates with an SSE stream to receive real-time updates. The server sends:
- INITIAL_STATE: initial set of launches
- BREAKING_DROP: individual breaking announcements
- HEARTBEAT: connection keepalive

The client consumes these events and updates the latestDrop prop passed to LiveWireBanner. The banner then auto-dismisses itself after a timeout unless the user interacts.

```mermaid
sequenceDiagram
participant Client as "Client"
participant SSE as "/api/stream/launches"
participant Banner as "LiveWireBanner"
Client->>SSE : Connect (GET)
SSE-->>Client : INITIAL_STATE { launches }
SSE-->>Client : HEARTBEAT (periodic)
SSE-->>Client : BREAKING_DROP { drop }
Client->>Banner : Update latestDrop
Banner->>Banner : Start auto-dismiss timer
Banner-->>Client : onView(drop) or onDismiss()
Note over Banner : Timer resets on new latestDrop
```

**Diagram sources**
- [route.ts:14-22](file://app/api/stream/launches/route.ts#L14-L22)
- [route.ts:137-169](file://app/api/stream/launches/route.ts#L137-L169)
- [LiveWireBanner.tsx:21-25](file://components/LiveWireBanner.tsx#L21-L25)

## Detailed Component Analysis

### LiveWireBanner Props Interface
- latestDrop: Optional CeoLaunch object representing the current breaking announcement. When null, the banner does not render.
- onDismiss: Callback invoked when the user dismisses the banner or when the auto-dismiss timer expires.
- onView: Callback invoked when the user chooses to inspect the teardown; receives the current CeoLaunch.

Styling and behavior:
- Auto-dismiss interval: 8 seconds per drop.
- Accessibility: Uses role="status" and aria-live="polite" to announce updates to screen readers.
- Visual indicators: Includes a pulsing icon and a gradient countdown rail that restarts per new drop.

Customization points:
- Styling is implemented with Tailwind utility classes. You can adjust colors, spacing, typography, and animations by modifying class names.
- Behavior can be extended by wrapping the component or providing higher-level logic that manages timers and queueing.

Example usage patterns:
- Custom dismissal action: Provide onDismiss to update application state (e.g., clear the latest drop).
- Custom view action: Provide onView to navigate to a detail page or open a modal with the drop content.
- Priority handling: Use the is_breaking flag from CeoLaunch to conditionally style or prioritize notifications.

**Section sources**
- [LiveWireBanner.tsx:7-11](file://components/LiveWireBanner.tsx#L7-L11)
- [LiveWireBanner.tsx:13-25](file://components/LiveWireBanner.tsx#L13-L25)
- [LiveWireBanner.tsx:29-80](file://components/LiveWireBanner.tsx#L29-L80)
- [types.ts:6-21](file://lib/types.ts#L6-L21)

### Notification Queue Management
Current implementation:
- Single active notification: The banner shows only the latest drop. New drops replace the previous one, resetting the auto-dismiss timer.

Recommended enhancements:
- Introduce a queue of notifications with a maximum size (e.g., 3–5 items).
- Implement a sliding window where older items fade out while newer ones slide in.
- Persist dismissed items briefly to allow undo or review.

Queue operations:
- Enqueue: Add new drop to the front of the queue if not already present (dedupe by id).
- Dequeue: Remove oldest item when exceeding max size.
- Auto-dismiss: Each item has its own timer; clearing the timer on interaction or replacement.

Complexity:
- Enqueue/Dequeue: O(1) with a circular buffer or O(n) with array shifts depending on implementation.
- Deduplication: O(1) average using a Set keyed by id.

Memory management:
- Cap queue length to prevent unbounded growth.
- Clear timers on unmount or when items are removed.

**Section sources**
- [LiveWireBanner.tsx:21-25](file://components/LiveWireBanner.tsx#L21-L25)
- [types.ts:6-21](file://lib/types.ts#L6-L21)

### Auto-Dismiss Timers
Behavior:
- A timer starts when latestDrop changes.
- If latestDrop becomes null or a new drop arrives, the previous timer is cleared and a new timer starts.
- Manual dismissal clears the timer immediately.

Edge cases:
- Rapid successive drops: Ensure timers are properly cleared to avoid multiple dismissals.
- Component unmount: Cleanup timers to prevent memory leaks.

Optimization:
- Debounce rapid updates to reduce re-renders.
- Batch timer resets if multiple drops arrive within a short window.

**Section sources**
- [LiveWireBanner.tsx:21-25](file://components/LiveWireBanner.tsx#L21-L25)

### Integration With SSE Streaming System
Server-side:
- GET /api/stream/launches returns an SSE stream with:
  - INITIAL_STATE containing initial launches
  - Periodic HEARTBEAT messages
  - BREAKING_DROP messages every few seconds (simulated pool)
- POST /api/stream/launches allows injecting a new drop into the server’s in-memory ring buffer.

Client-side:
- Consume the SSE stream and map events to state:
  - INITIAL_STATE -> initialize launches list
  - BREAKING_DROP -> update latestDrop
  - HEARTBEAT -> optional connection health indicator
- Pass latestDrop to LiveWireBanner.

Error handling:
- Handle network errors and reconnect strategies (exponential backoff).
- Validate event payloads before updating state.

**Section sources**
- [route.ts:11-190](file://app/api/stream/launches/route.ts#L11-L190)
- [route.ts:194-224](file://app/api/stream/launches/route.ts#L194-L224)

### Accessibility Features
- Screen reader announcements:
  - role="status" and aria-live="polite" ensure updates are announced without interrupting the user.
- Keyboard navigation:
  - Buttons have accessible labels and focus states.
- Visual cues:
  - Pulsing icon and gradient countdown rail indicate live status and remaining time.

Enhancements:
- Announce dismissal and view actions via aria-live regions.
- Provide skip links or keyboard shortcuts for dismissing notifications.

**Section sources**
- [LiveWireBanner.tsx:31-34](file://components/LiveWireBanner.tsx#L31-L34)
- [LiveWireBanner.tsx:63-76](file://components/LiveWireBanner.tsx#L63-L76)

### Customizing Notification Appearance
- Colors and gradients: Modify Tailwind classes for background, borders, and text colors.
- Typography: Adjust font sizes, weights, and tracking.
- Animations: Customize entrance animations and pulse effects.
- Layout: Change padding, margins, and positioning to fit different screen sizes.

Examples:
- High-priority alerts: Use stronger colors and larger fonts.
- Low-priority updates: Use subdued colors and smaller fonts.

**Section sources**
- [LiveWireBanner.tsx:35-79](file://components/LiveWireBanner.tsx#L35-L79)

### Implementing Custom Dismissal Actions
- Provide onDismiss to perform side effects like analytics tracking, state cleanup, or triggering other UI changes.
- Combine with queue management to allow undo or snooze functionality.

**Section sources**
- [LiveWireBanner.tsx:9-10](file://components/LiveWireBanner.tsx#L9-L10)
- [LiveWireBanner.tsx:70-76](file://components/LiveWireBanner.tsx#L70-L76)

### Handling Different Notification Priorities
- Use is_breaking to differentiate high-priority items.
- Conditionally apply styles or behaviors based on priority.
- Extend CeoLaunch with additional fields (e.g., priority_level) if needed.

**Section sources**
- [types.ts:6-21](file://lib/types.ts#L6-L21)

## Dependency Analysis
- LiveWireBanner depends on:
  - types.ts for CeoLaunch and KeySpec interfaces.
  - lucide-react icons for visual elements.
- SSE endpoint depends on:
  - types.ts for CeoLaunch structure.
  - initialData for seed data.

Coupling:
- Low coupling between banner and SSE; communication occurs via props and events.
- Shared type definitions ensure consistency.

Potential circular dependencies:
- None detected; imports are straightforward.

External integrations:
- lucide-react for icons.
- Tailwind CSS for styling.

**Section sources**
- [LiveWireBanner.tsx:3-5](file://components/LiveWireBanner.tsx#L3-L5)
- [route.ts:2-3](file://app/api/stream/launches/route.ts#L2-L3)
- [types.ts:1-21](file://lib/types.ts#L1-L21)

## Performance Considerations
- Frequent updates:
  - Debounce incoming SSE events to batch updates.
  - Avoid unnecessary re-renders by memoizing components and using stable references.
- Memory management:
  - Clear timers on component unmount or when latestDrop changes.
  - Cap notification queue size to prevent memory growth.
- Rendering optimization:
  - Use React.memo for the banner if it receives stable props.
  - Minimize layout thrashing by avoiding frequent DOM measurements.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues:
- Notifications not appearing:
  - Verify SSE connection and event parsing.
  - Check that latestDrop is being updated correctly.
- Auto-dismiss not working:
  - Ensure timers are cleared and reset properly.
  - Confirm that onDismiss is called and prop updates propagate.
- Memory leaks:
  - Verify cleanup of intervals and timeouts.
  - Check for lingering event listeners.

Debugging tips:
- Log SSE events and parsed payloads.
- Inspect component props and state transitions.
- Use browser dev tools to monitor timers and memory usage.

**Section sources**
- [LiveWireBanner.tsx:21-25](file://components/LiveWireBanner.tsx#L21-L25)
- [route.ts:171-179](file://app/api/stream/launches/route.ts#L171-L179)

## Conclusion
The LiveWireBanner component provides a robust foundation for displaying breaking news notifications with auto-dismiss functionality and real-time updates via SSE. By extending its props interface, implementing queue management, and optimizing performance, you can tailor the component to meet diverse requirements while maintaining accessibility and usability.

[No sources needed since this section summarizes without analyzing specific files]