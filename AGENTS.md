# tizen-computer-use AGENTS.md

## 프로젝트 목표
Tizen OS(TV/IoT Headed)를 AI agent가 자율 제어하는 CLI 도구.
usecomputer(github.com/remorses/usecomputer) 인터페이스 호환.

## 타겟 플랫폼
- Tizen TV / IoT Headed
- SDB가 연결된 상태 가정 (Phase 1~2)
- Phase 3에서 SDB 없는 온디바이스 실행으로 전환

## 아키텍처 원칙
1. transport 레이어 분리: Phase마다 내부 구현만 교체, 인터페이스는 유지
2. provider 레이어 분리: AI 프로바이더를 .env의 AI_PROVIDER로 교체 가능
3. 세션 연속성: 작업 완료 시마다 docs/progress.md 업데이트 필수

## 로드맵

### Phase 1 — SDB transport (현재)
- screenshot: enlightenment_info -dump_screen → sdb pull
- input: sdb shell input tap / swipe / keyevent
- CLI: tizen-cu 명령어 + Claude agent loop
- provider: anthropic (기본), openai 교체 가능
- 완료 기준: sdb 연결된 PC에서 TV 원격 제어 동작

### Phase 2 — Aurum gRPC (안정화)
- Aurum으로 UI 트리 기반 안정적 입력 제어
- AT-SPI2 accessibility snapshot
- MCP server로 Codex 직접 연동
- 완료 기준: 좌표 대신 UI 요소 이름으로 제어 가능

### Phase 3 — Native C + N-API 바인딩 (온디바이스)
- tbm_surface API로 SDB 없는 고성능 캡처
- uinput 직접 제어 (커널 레벨 입력 inject)
- Tizen 앱/서비스로 패키징, 온디바이스 agent 실행
- usecomputer의 Zig N-API와 동일한 역할을 Tizen Native C로 구현
- 완료 기준: SDB 없이 기기 단독 실행 가능

## 현재 진행 단계
Phase 1 완료 — Phase 2 (Aurum gRPC) 준비 중

## 주요 기술 결정 기록
- 언어: TypeScript (Node.js)
- CLI: Commander.js
- 기본 AI: Anthropic SDK, claude-opus-4-5, computer_20251124 tool
- 스크린샷: enlightenment_info -dump_screen (Phase 1)
- enlightenment_info 실행 시 sdb root on 필요
- sdb shell input 명령어 Tizen에 없음 → winfo 사용
- winfo = enlightenment_info 심링크
- 입력 순서: init_device → generate → deinit_device (try/finally 필수)
- touch: winfo -touchgen --axis=x,y
- key: winfo -keygen --name=keyname
- scroll: winfo -mousegen --wheel=n
- 해상도 자동 감지: winfo -screen_info 파싱
- Gemini provider 추가 (gemini-2.5-flash)
- Gemini는 공식 computer use 미지원 → 스크린샷 + JSON 응답 방식
- 멀티턴: 매 턴 새 요청 (히스토리 없이 task 재전달)
- provider 추상화: src/providers/ 디렉토리, AI_PROVIDER env로 선택
- transport.ts의 execSdb()에 rootRequired 옵션으로 처리
- agent 모드 기본 스크린샷 해상도: 800px (토큰 절약)
- screenshot 명령어 기본 해상도: 1568px
- --screenshot-quality 옵션으로 조절 가능
- Anthropic 기본 모델: claude-haiku-3-5 (비용 절약)
- ANTHROPIC_MODEL env로 오버라이드 가능
- Anthropic computer-use 버전은 모델명에 따라 자동 선택
- getWindowContext(): topvwins 파싱으로 포그라운드 앱 감지
- /usr/apps/<패키지명>/bin/<앱명>.dll 패턴으로 앱 이름 추출
- fullscreen 여부로 앱 전환 감지
