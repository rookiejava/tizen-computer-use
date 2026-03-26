# tizen-computer-use

Tizen TV/IoT 기기를 AI agent로 자율 제어하는 CLI 도구.

## 설치

npm install
npm run build
npm link

## 사전 조건

- SDB가 설치되어 있고 기기와 연결된 상태
- .env 파일 설정 (.env.example 참고)

## 사용법

### 직접 명령어

tizen-cu screenshot --output ./screen.png
tizen-cu click 960 540
tizen-cu click 960 540 --button right
tizen-cu click 960 540 --count 2
tizen-cu type "hello world"
tizen-cu press enter
tizen-cu press back --count 3
tizen-cu scroll down --amount 3 --x 960 --y 540
tizen-cu screenshot --json

### Agent 모드

# 기본 (anthropic)
tizen-cu agent "Netflix 앱을 열고 추천 콘텐츠를 찾아줘"

# OpenAI로 교체
tizen-cu agent "현재 화면을 설명해줘" --provider openai

# .env로 기본 프로바이더 설정
AI_PROVIDER=openai tizen-cu agent "볼륨을 올려줘"

## 세션 재개 (Codex 사용 시)

새 Codex 세션 시작 시 아래 문장을 첫 줄에 붙여넣을 것:
"AGENTS.md와 docs/progress.md를 읽고 현재 상태를 파악한 뒤 작업을 이어서 진행해줘."

## Phase 로드맵

- Phase 1 (현재): SDB transport — PC에서 TV 원격 제어
- Phase 2: Aurum gRPC — UI 트리 기반 안정적 제어
- Phase 3: Native C + N-API — SDB 없는 온디바이스 실행
