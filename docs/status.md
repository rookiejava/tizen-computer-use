# Project Status

## Current Phase

Phase 1 is implemented and currently being stabilized on real devices.

The project can already capture screenshots, inject input, and run an agent loop through a provider abstraction, but reliability tuning and real-device validation are still in progress.

## Implemented in Phase 1

- TypeScript CLI with `tizen-cu` commands
- Screenshot capture through `enlightenment_info -dump_screen`
- Input injection through `winfo`
- Display size detection through `winfo -screen_info`
- Window-context extraction through `winfo -topvwins`
- Anthropic provider integration
- Gemini provider integration
- Screenshot resizing controls for token and cost reduction
- Anthropic tool-use / tool-result history accumulation
- Compatibility handling for Anthropic repeated key payloads
- Protection against stale `/tmp/dump_screen.png` reuse
- Multi-device SDB selection through `--device` or `TIZEN_DEVICE_SERIAL`

## Current Priorities

- Re-test the Cafe Finder scenario end to end on real hardware
- Measure latency and token/cost impact after the recent agent-loop fixes
- Confirm that Phase 1 behavior is stable enough before Phase 2 implementation starts

## Known Constraints

- `enlightenment_info` requires root access on the target device
- Tizen input handling does not match the Android-style `sdb shell input` flow expected by many automation tools
- Mini-app transitions may not expose strong OS-level state changes
- Phase 1 remains screenshot-driven rather than UI-tree-driven

## Next Milestones

- Begin Phase 2 investigation around Aurum gRPC
- Improve app-state detection and loop control
- Move from coordinate-first control toward UI-aware control
