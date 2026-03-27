# Architecture

## Overview

`tizen-computer-use` is designed as a phased system for controlling Tizen TV and headed IoT devices through AI-driven automation.

The architecture is centered on two separations:
- Transport abstraction: device control should evolve by phase without breaking the CLI and agent-facing surface
- Provider abstraction: AI backends should be replaceable without changing the rest of the runtime

## High-Level Structure

```mermaid
flowchart TD
    User[User / CLI Invocation]
    CLI[tizen-cu CLI]
    Agent[Agent Loop]
    Provider[AI Provider Layer]
    Transport[Transport Layer]
    Device[Tizen Device]

    User --> CLI
    CLI --> Agent
    Agent --> Provider
    Agent --> Transport
    Provider --> Agent
    Transport --> Device
    Device --> Transport
```

## Runtime Flow

In Phase 1, the runtime loop is screenshot-driven:

1. The CLI starts a command or agent task.
2. The agent loop captures the current device screen.
3. The selected provider receives the current context and screenshot.
4. The provider returns one or more actions.
5. The transport/input layer executes those actions on the Tizen device.
6. A new screenshot is captured and fed back into the next turn.

```mermaid
sequenceDiagram
    participant U as User
    participant C as CLI
    participant A as Agent Loop
    participant P as Provider
    participant T as Transport
    participant D as Tizen Device

    U->>C: Run tizen-cu command
    C->>A: Start task
    A->>T: Capture screenshot
    T->>D: enlightenment_info -dump_screen / winfo
    D-->>T: Screenshot + device state
    T-->>A: Screenshot result
    A->>P: Send context + screenshot
    P-->>A: Return actions
    A->>T: Execute actions
    T->>D: Inject touch / key / scroll
    D-->>T: Updated screen state
    T-->>A: Follow-up screenshot
```

## Main Components

### CLI Layer

Responsible for:
- parsing user commands
- selecting command mode
- forwarding provider and runtime options

Examples:
- `tizen-cu screenshot`
- `tizen-cu click`
- `tizen-cu press`
- `tizen-cu agent`

### Agent Loop

Responsible for:
- building turn-by-turn execution state
- capturing screenshots
- sending context to the provider
- executing returned actions
- feeding tool results or follow-up screenshots into the next turn

The agent loop is the coordination layer between provider reasoning and transport execution.

### Provider Layer

Responsible for:
- translating runtime context into provider-specific API calls
- normalizing provider outputs into internal action objects
- hiding provider-specific message formats and tool conventions

Current providers:
- Anthropic
- OpenAI
- Gemini

### Transport Layer

Responsible for:
- screenshot acquisition
- pointer and keyboard event generation
- device communication through SDB in Phase 1

In Phase 1, the transport is implemented with:
- `enlightenment_info -dump_screen`
- `winfo -touchgen`
- `winfo -keygen`
- `winfo -mousegen`
- `sdb pull`

## Phase-Based Evolution

The external workflow should remain stable while the internal transport changes by phase.

```mermaid
flowchart LR
    CLI[tizen-cu CLI]
    Agent[Agent Loop]
    Provider[Provider Layer]

    subgraph Phase1[Phase 1: SDB Transport]
        T1[SDB + enlightenment_info + winfo]
    end

    subgraph Phase2[Phase 2: Aurum gRPC]
        T2[Aurum gRPC + UI Tree]
    end

    subgraph Phase3[Phase 3: Native On-Device]
        T3[Native Capture + Native Input + N-API]
    end

    CLI --> Agent
    Agent --> Provider
    Agent --> T1
    Agent --> T2
    Agent --> T3
```

## Phase Details

### Phase 1: SDB-Based Control

Characteristics:
- Development machine controls the target device remotely
- Screenshot-based state observation
- Input is generated through `winfo`
- Best suited for fast iteration and early integration

Strengths:
- Simple to bootstrap
- Works without device-side native packaging
- Good enough for early end-to-end testing

Limitations:
- Depends on SDB
- Depends on root-enabled screenshot capture
- UI understanding is limited to screenshots and heuristics

### Phase 2: Aurum gRPC and UI-Aware Control

Goals:
- add more stable UI state access
- reduce reliance on screenshot-only reasoning
- enable element-oriented control

Expected changes:
- transport implementation changes internally
- external CLI and provider-facing runtime should remain largely stable

### Phase 3: Native On-Device Execution

Goals:
- remove SDB dependency for runtime control
- capture screen and inject input directly on the device
- support higher performance and more standalone deployment

Expected changes:
- native capture path
- native input path
- Node/N-API bridge or equivalent binding layer

## Design Principles

- Keep transport replaceable by phase
- Keep provider integrations isolated
- Prefer stable internal action objects over provider-specific message shapes
- Treat screenshot-driven control as a baseline, not the final state model
- Preserve a simple CLI surface even as internals evolve

## Current Constraints

- Phase 1 state detection is still screenshot-heavy
- Mini-app transitions may not always produce strong OS-level state changes
- Root access is required for the current screenshot path
- Real-device behavior still needs repeated validation
