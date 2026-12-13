# ROCON

Roblox 게임 운영 관리 플랫폼 — TEND GROUP

## 현재 구현
- ROCON 소개 페이지
- Supabase Auth Discord OAuth 로그인 UI (Discord OAuth 자격 증명 등록 필요)
- 프로젝트 생성 및 목록 조회
- 프로젝트별 API 키 발급 / 재발급 (원문은 발급 시 1회 표시)
- Roblox ServerScriptService용 Connector 코드 생성
- 프로젝트 설정에서 선택적으로 켜는 8자리 일회용 게임 계정 인증 (기본 OFF)
- 프로젝트별 인증 설정 조회

## 저장소 구성
- `index.html`: 소개 페이지 및 프로젝트 콘솔
- `style.css`: 반응형 UI
- `app.js`: Supabase Auth 및 ROCON API 연동
- `BOT_PROMPT.md`: 후속 개발 에이전트용 작업 지시서
- Supabase Edge Function: `rocon-api`

## Supabase
현재 TEND GROUP의 Supabase 프로젝트에 `rocon_` 접두어 전용 테이블을 추가했습니다. 기존 서비스 테이블은 수정하지 않았습니다.
- `rocon_projects`
- `rocon_api_keys`
- `rocon_settings`
- `rocon_auth_codes`
- `rocon_auth_rate_limits`

모든 ROCON 테이블은 RLS가 활성화되어 있으며 anon/authenticated 역할의 직접 접근을 차단합니다. 서버 측 Edge Function만 service_role 권한으로 접근합니다.

## 배포
GitHub Pages에서 이 저장소의 `main` 브랜치 / root 폴더를 배포 대상으로 설정하세요. 커스텀 도메인을 사용하려면 DNS와 GitHub Pages의 Custom domain을 별도로 설정해야 합니다.

## 게임 인증 설정\n- Discord 로그인과 Roblox 게임 인증은 서로 별개입니다. ROCON 로그인에는 게임 인증 코드가 필요하지 않습니다.\n- 프로젝트 설정에서 '게임 계정 인증'을 켜면 연결 스크립트가 플레이어에게 일회용 코드를 표시합니다. 기본값은 OFF입니다.\n- 인증 코드를 입력하려면 사이트 주소 뒤에 `#verify`를 붙여 인증 화면으로 이동합니다.\n\n## Roblox 연결
1. 프로젝트 생성 후 API 키를 보관합니다.
2. 연결 스크립트를 생성합니다.
3. Roblox Studio에서 Game Settings > Security의 HTTP Requests를 활성화합니다.
4. 일반 Script를 ServerScriptService에 추가하고 생성 코드를 붙여넣습니다.
5. API 키가 포함된 스크립트를 LocalScript나 ReplicatedStorage에 넣거나 공개하지 마세요.

## 주의
- 현재 Connector는 인증 코드 플로우의 초기 버전입니다.
- 게임 서버 요청은 Edge Function의 프로젝트 API 키로 인증됩니다.
- 자동 채팅 제재와 행동 감지는 아직 실제 게임 로직에 연결되지 않았으며 후속 구현 대상입니다.
- Roblox 게임에서 플레이어 인증 GUI가 표시되려면 PlayerGui가 생성되어야 하며, 게임의 HTTP Requests 설정이 필요합니다.
