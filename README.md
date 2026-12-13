# ROCON

Roblox 게임 운영 플랫폼 — TEND GROUP

## 제품 흐름
1. Discord로 ROCON 웹 콘솔에 로그인합니다.
2. 게임 프로젝트를 등록하고 API 키를 발급합니다.
3. 생성된 Server Connector를 Roblox Studio의 ServerScriptService에 설치합니다.
4. 웹에서 운영 규칙을 설정하고 플레이어·활동 기록을 관리합니다.

## 웹 콘솔
- 대시보드: 접속자, 플레이어 기록, 이벤트, 대기 명령
- 플레이어: 플레이어 목록, 경고·킥·밴 명령
- 자동화 규칙: 금칙어, 반복 채팅 감지, 경고 누적 제재
- 활동 기록: 게임 접속과 운영 이벤트
- 게임 연결: 프로젝트 등록, API 키 발급/재발급, 설치 스크립트

## Roblox Connector
- 서버 Script 전용이며 ServerScriptService에 설치합니다.
- HTTP Requests를 활성화해야 합니다.
- 15초마다 접속자 목록을 전송하고, 운영 명령을 확인합니다.
- 5초마다 설정을 동기화하고 대기 명령을 확인합니다.
- 접속 시 플레이어의 영구/기간제 밴 상태를 확인합니다.
- Player.Chatted 이벤트를 통해 금칙어와 반복 채팅을 감지하고 경고 기록 및 제재 명령을 생성합니다.
- Player.Chatted는 메시지 전송 이후 발생하므로 메시지가 다른 플레이어에게 표시되기 전에 차단하는 기능은 아닙니다.

## Supabase 데이터
ROCON 전용 테이블만 사용합니다.
- rocon_projects
- rocon_api_keys
- rocon_settings
- rocon_auth_codes
- rocon_auth_rate_limits
- rocon_player_records
- rocon_player_presence
- rocon_events
- rocon_commands

ROCON 운영 데이터 테이블에는 RLS를 활성화하고 anon/authenticated의 직접 접근을 차단했습니다. 서비스 역할 접근은 Edge Function 내부에서만 사용합니다. 기존 TEND, MODU, HONGBONET 테이블과 기능은 변경하지 않습니다.

## 보안
- 브라우저에는 Supabase publishable key만 둡니다.
- API 키 원문은 저장하지 않고 SHA-256 해시만 저장합니다.
- API 키는 발급 시 한 번만 표시합니다.
- API 키를 LocalScript, ReplicatedStorage, StarterPlayerScripts, 공개 저장소에 넣지 마세요.
- 모든 웹 콘솔 프로젝트 요청은 Edge Function에서 소유권을 확인합니다.

## 배포
- 정적 사이트: GitHub Pages, main 브랜치 root
- Edge Function: rocon-api
- Supabase Auth Discord Provider의 Client ID/Secret 설정이 필요합니다.

## 현재 범위 및 제한
- 플레이어 접속 현황, 플레이어 기록, 이벤트 기록, 경고/킥/밴 명령 전달을 구현했습니다.
- 채팅 감지는 Player.Chatted 기반 사후 감지입니다. 사전 메시지 차단을 보장하지 않습니다.
- 경고 누적 기간제 제재는 서버에 저장되고 재접속 시 확인됩니다.
- 운영자 권한 분리, 사용자 메모 편집 UI, 직접 구성하는 조건형 자동화 빌더, 설정 변경 감사 로그, TextChatService 사전 차단은 후속 작업입니다.
- 실제 Roblox 서버에서의 end-to-end 테스트는 별도로 필요합니다.
