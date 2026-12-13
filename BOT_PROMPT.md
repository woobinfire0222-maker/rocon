# ROCON 개발 지침

ROCON은 Roblox 게임 운영 플랫폼이다. 사용자는 웹에서 설정하고 Roblox Studio에는 서버용 Connector만 설치한다. 사용자가 직접 Lua 기능을 작성하게 만들지 않는다.

## 현재 아키텍처
- 정적 웹: GitHub Pages
- 로그인: Supabase Auth Discord OAuth (웹 콘솔 전용)
- API: Supabase Edge Function rocon-api
- 데이터: Supabase 공유 프로젝트의 rocon_ 접두어 테이블만 사용
- 브라우저에는 publishable key만 둔다. service_role은 Edge Function 안에서만 사용한다.
- API 키 원문은 DB에 저장하지 않고 SHA-256 해시만 저장한다.
- Roblox 연결 키는 ServerScriptService의 일반 Script에만 넣는다.

## 현재 화면
- 대시보드
- 플레이어
- 자동화 규칙
- 활동 기록
- 게임 연결

화면은 처음 접속한 사용자가 다음 행동을 쉽게 이해할 수 있도록 구성한다. 불필요한 전문용어, 기능별로 쪼갠 복잡한 메뉴, 가짜 통계는 금지한다. 실제 DB에서 가져오지 않은 숫자를 실데이터처럼 표시하지 않는다.

## 현재 DB
- rocon_projects
- rocon_api_keys
- rocon_settings
- rocon_auth_codes
- rocon_auth_rate_limits
- rocon_player_records
- rocon_player_presence
- rocon_events
- rocon_commands

새 테이블은 반드시 rocon_ 접두어를 사용하고 RLS를 켜며 anon/authenticated 직접 접근을 차단한다. 기존 TEND, MODU, HONGBONET 데이터와 테이블, Edge Functions는 절대 수정하지 않는다.

## 현재 구현된 기능
- 프로젝트 생성 및 API 키 발급/재발급
- 게임 서버 heartbeat 및 접속자 현황
- 플레이어 기록 생성
- 이벤트 로그 저장 및 조회
- 웹에서 플레이어 경고, 킥, 밴 명령 등록
- 서버 Connector가 명령을 받아 실행
- 기간제/영구 밴 상태 저장 및 접속 시 검사
- 금칙어 및 반복 채팅 사후 감지
- 경고 누적에 따른 킥/1시간 밴

## Roblox Connector 주의
- Player.Chatted는 메시지가 전송된 후 발생하므로 진정한 사전 차단으로 설명하지 않는다.
- 사전 차단은 TextChatService 서버 측 통합을 별도로 설계하고, Roblox API 동작을 확인한 뒤 구현한다.
- 클라이언트가 보낸 UserId를 신뢰하지 않는다. 서버에서 확인한 Player.UserId만 사용한다.
- 운영 명령은 재시도와 중복 실행을 고려한다.
- 연결이 끊긴 상태에서 명령이 성공했다고 표시하지 않는다.
- 밴은 DB에 영속화하고 재접속 시 검사한다.

## 후속 개발 우선순위
1. 실제 Roblox 서버에서 설치/heartbeat/명령 실행 end-to-end 테스트
2. TextChatService 기반 사전 채팅 차단
3. 플레이어 메모 편집, 밴 해제, 제재 상세 이력
4. 운영자 권한 및 설정 변경 감사 로그
5. 사용자가 조건과 동작을 조합하는 자동화 규칙 빌더
6. 오류 상태, 재연결, 명령 재시도 및 운영 모니터링

## 보안 및 품질
- 프로젝트 소유권을 서버 측에서 매 요청 확인한다.
- API 키, service_role, OAuth secret을 공개 코드에 넣지 않는다.
- 변경 전에 현재 파일과 DB를 조회한다.
- 기존 서비스 기능을 임의로 정리하거나 이름을 바꾸지 않는다.
- 성공 여부를 실제로 확인하지 않았다면 완료했다고 말하지 않는다.
- 배포 후 스키마, Edge Function, 프론트엔드 동작을 각각 검증한다.
