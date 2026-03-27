# tizen-computer-use AGENTS.md

## Project Goal

Build a CLI that allows AI agents to control Tizen TV and headed IoT devices.

## Current Status

- Phase 1 is implemented and under stabilization
- Current work is still focused on SDB-based transport and real-device reliability
- Phase 2 and Phase 3 remain architectural targets, not active implementation phases yet

## Architecture Rules

1. Keep the transport layer replaceable across phases without changing the external CLI shape.
2. Keep provider-specific logic isolated under `src/providers/`.
3. Preserve session continuity by updating status documents after meaningful milestones.

## Phase Overview

### Phase 1 — SDB transport

- Screenshot: `enlightenment_info -dump_screen` -> `sdb pull`
- Input: `winfo -touchgen`, `winfo -keygen`, `winfo -mousegen`
- Agent loop: screenshot-driven control
- Goal: reliable remote control from a development machine

### Phase 2 — Aurum gRPC

- Replace screenshot-only control with more reliable UI-aware control
- Investigate accessibility and UI-tree integration
- Goal: element-oriented control rather than coordinate-first control

### Phase 3 — Native on-device transport

- Move capture and input injection on-device
- Remove the runtime dependency on SDB
- Goal: standalone device-side execution

## Tizen-Specific Constraints

- `enlightenment_info` requires root access
- Tizen does not provide the expected Android-style `sdb shell input` flow for this project
- `winfo` is used for input generation
- Input lifecycle matters: initialize device -> generate input -> deinitialize device
- `/tmp/dump_screen.png` must be removed before each capture to avoid stale screenshots

## Provider Notes

- Default Anthropic model: `claude-haiku-4-5-20251001`
- Anthropic computer-use beta/tool version must match the configured model generation
- Gemini is integrated through screenshot + JSON actions rather than official computer-use support
- Agent-mode screenshots default to `800px` longest edge for cost control

## State Detection Notes

- `getWindowContext()` is based on `winfo -topvwins`
- Foreground app detection is heuristic-based
- `/usr/apps/<pkg>/bin/<app>.dll` patterns are useful for extracting app names
- Mini-app transitions may not produce strong window/process changes, so screenshots remain critical

## Near-Term Priorities

- Validate the Cafe Finder scenario end to end
- Continue tuning reliability and latency on real hardware
- Confirm Phase 1 stability before investing real implementation effort into Phase 2
