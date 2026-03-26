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

## 현재 진행 중
- [ ] 실기기 연결 테스트 준비

## 다음 할 일
- [ ] click/scroll/press 실기기 동작 확인
- [ ] agent loop 엔드투엔드 테스트
- [ ] Gemini agent loop 엔드투엔드 테스트
- [ ] npm link 전역 등록
- [ ] Phase 1 최종 마무리 커밋

## 이슈 및 메모
- enlightenment_info는 root 권한 필요 → execSdb rootRequired: true 로 처리
- sdb root on 은 idempotent (중복 실행 무해)
- root 권한 확보는 프로세스당 1회만 수행하도록 캐시

## 세션 재개 방법
새 Codex 세션 시작 시 아래 문장을 첫 줄에 붙여넣을 것:
"AGENTS.md와 docs/progress.md를 읽고 현재 상태를 파악한 뒤 작업을 이어서 진행해줘."
