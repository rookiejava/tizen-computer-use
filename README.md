# tizen-computer-use

CLI for AI-driven control of Tizen TV and headed IoT devices.

The project is being built in phases:
- Phase 1: SDB-based screenshot and input control
- Phase 2: Aurum gRPC and UI-aware control
- Phase 3: Native on-device transport without SDB

Current implementation status: Phase 1 is implemented and under stabilization.

## What It Does

Today, the project can:
- Capture device screenshots through `enlightenment_info -dump_screen`
- Send touch, mouse wheel, and keyboard input through `winfo`
- Run an agent loop on top of screenshot-based state observation
- Switch AI providers through environment configuration

## Current Scope

Phase 1 currently assumes:
- a development machine connected to a Tizen device through `sdb`
- root-enabled screenshot capture on the device
- screenshot-driven control rather than accessibility-tree-driven control

This is the current working baseline, not the final architecture.

## Requirements

- Node.js 20+ recommended
- `sdb` installed and available in `PATH`
- A connected Tizen TV or headed IoT device
- Root-enabled access for `enlightenment_info`
- API credentials for at least one supported provider

## Installation

```bash
npm install
npm run build
npm link
```

## Configuration

Copy `.env.example` to `.env` and configure the provider you want to use.

Key variables:
- `AI_PROVIDER`: `anthropic`, `openai`, or `gemini`
- `ANTHROPIC_API_KEY`
- `ANTHROPIC_MODEL`
- `OPENAI_API_KEY`
- `GEMINI_API_KEY`
- `GEMINI_MODEL`
- `TIZEN_DISPLAY_WIDTH`
- `TIZEN_DISPLAY_HEIGHT`
- `TIZEN_DEVICE_SERIAL`

Anthropic notes:
- Default model: `claude-haiku-4-5-20251001`
- Computer-use beta/tool version is selected automatically from the configured model

## CLI Usage

### Direct commands

```bash
tizen-cu screenshot --output ./screen.png
tizen-cu screenshot --json
tizen-cu click 960 540
tizen-cu click 960 540 --button right
tizen-cu click 960 540 --count 2
tizen-cu type "hello world"
tizen-cu press enter
tizen-cu press back --count 3
tizen-cu scroll down --amount 3 --x 960 --y 540
```

### Agent mode

```bash
tizen-cu agent "Netflix 앱을 열고 추천 콘텐츠를 찾아줘"
tizen-cu agent "현재 화면을 설명해줘" --provider openai
AI_PROVIDER=gemini tizen-cu agent "설정 앱을 열어줘"
```

Screenshot sizing:
- `tizen-cu agent` defaults to `800px` longest edge
- `tizen-cu screenshot` defaults to `1568px` longest edge
- `--device <serial>` or `TIZEN_DEVICE_SERIAL` can be used when multiple devices are connected

Examples:

```bash
tizen-cu agent "작업" --screenshot-quality 800
tizen-cu agent "작업" --screenshot-quality 1568
```

## Architecture Direction

The project is intentionally split along two boundaries:

- Transport layer: the internal control mechanism should be replaceable by phase
- Provider layer: AI backends should remain interchangeable

For a dedicated architecture overview, see [docs/architecture.md](./docs/architecture.md).

### Phase 1

- Screenshot transport: `enlightenment_info -dump_screen` -> `sdb pull`
- Input transport: `winfo -touchgen`, `winfo -keygen`, `winfo -mousegen`
- State model: screenshot-driven

### Phase 2

- Aurum gRPC integration
- More reliable UI-aware control
- Accessibility or UI-tree-oriented interaction

### Phase 3

- Native capture/input transport on the device
- Removal of the SDB dependency for runtime control

## Known Limitations

- Phase 1 depends on SDB and root-enabled screenshot capture
- State recognition is still primarily screenshot-based
- Mini-app transitions may not produce strong process/window changes
- Real-device scenario validation is still ongoing
- Gemini integration uses screenshot + JSON action generation rather than official computer-use tooling

## Roadmap

- Stabilize Phase 1 on real devices
- Start Phase 2 investigation with Aurum gRPC
- Move toward on-device native transport in Phase 3

## License

Apache License 2.0. See [LICENSE](./LICENSE).
