# 진행 상황

## 완료된 작업
- [x] 프로젝트 초기 셋업 (package.json, tsconfig, 전체 파일 구조)
- [x] src/types.ts
- [x] src/transport.ts
- [x] src/screenshot.ts
- [x] src/input.ts
- [x] src/keyboard.ts
- [x] src/index.ts
- [x] src/providers/base.ts
- [x] src/providers/anthropic.ts
- [x] src/providers/openai.ts
- [x] src/providers/index.ts
- [x] src/agent-loop.ts
- [x] src/cli.ts
- [x] 컴파일 확인 (npm run build 통과)
- [x] 실기기 테스트 — sdb root on 필요 확인 및 transport.ts 수정
- [x] 실기기 테스트 — sdb shell input 없음 확인
- [x] winfo (enlightenment_info symlink) 로 input 교체
- [x] touchgen / keygen / mousegen 동작 확인
- [x] getDisplayInfo() — screen_info 자동 감지
- [x] getWindowContext() — topvwins 컨텍스트 수집
- [x] Gemini provider 추가 (gemini-2.5-flash, JSON 응답 방식)
- [x] root 상태 캐시로 sdb root on 중복 실행 제거
- [x] dotenv quiet 설정으로 팁 메시지 억제
- [x] Gemini provider 초기화 시 사용 모델명 로그 출력
- [x] Gemini agent loop 엔드투엔드 테스트 완료
- [x] npm link 전역 등록 완료
- [x] Phase 1 최종 완료
- [x] Gemini 액션 타입 정규화 추가 (click/move/type/key 별칭 처리)
- [x] 스크린샷 해상도 조절 옵션 추가 (agent 기본값 800px)
- [x] Anthropic 시스템 프롬프트 추가 (출력 토큰 절약)
- [x] Anthropic tool_use/tool_result 히스토리 누적 구조 수정
- [x] 이미지 히스토리 최신 1장 유지 — removeImagesFromHistory() 추가
- [x] 액션 후 대기 시간 추가 (click 1500ms, key 300ms)
- [x] 무한 루프 감지 (같은 액션 3회 반복 시 중단)
- [x] 시스템 프롬프트 강화
- [x] 로그 상세화
- [x] getWindowContext() 정확도 개선
- [x] dump_screen stale 파일 문제 수정 (/tmp/dump_screen.png 선삭제)
- [x] Anthropic key payload 호환 처리 (input.text 및 반복 키 문자열 지원)
- [x] 액션 대기 시간 재조정 (click 800ms, key 120ms)
- [x] Anthropic computer-use 버전 모델명 기반 자동 선택

## 현재 진행 중
Phase 1 완료. Phase 2 준비 중.

## 다음 할 일
- [ ] Cafe Finder 풀 시나리오 재테스트
- [ ] 비용 측정 (개선 후)
- [ ] Phase 1 최종 완료 확인

## 이슈 및 메모
- enlightenment_info는 root 권한 필요 → execSdb rootRequired: true 로 처리
- sdb root on 은 idempotent (중복 실행 무해)
- root 권한 확보는 프로세스당 1회만 수행하도록 캐시

## 세션 재개 방법
새 Codex 세션 시작 시 아래 문장을 첫 줄에 붙여넣을 것:
"AGENTS.md와 docs/progress.md를 읽고 현재 상태를 파악한 뒤 작업을 이어서 진행해줘."
