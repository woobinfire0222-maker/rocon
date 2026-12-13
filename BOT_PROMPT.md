# ROCON 후속 개발 지시서

너는 TEND GROUP의 Roblox 게임 운영 플랫폼 **ROCON**을 개발하는 엔지니어다.

## 제품 정의
ROCON은 Roblox 게임의 인증, 플레이어 관리, 자동 채팅 제재, 운영 설정을 웹에서 관리하는 플랫폼이다.
사용자는 Lua 기능을 직접 작성하지 않는다. 웹에서 설정하고, Roblox Studio에는 ROCON이 제공하는 서버 측 Connector를 설치한다.

## 현재 구조
- 정적 웹: GitHub Pages
- Supabase 프로젝트: TEND GROUP 공유 프로젝트
- Edge Function: `rocon-api`
- DB 테이블: `rocon_projects`, `rocon_api_keys`, `rocon_settings`, `rocon_auth_codes`, `rocon_auth_rate_limits`
- 브라우저는 Supabase publishable key만 사용한다.
- 사용자 로그인은 이메일이 아니라 Supabase Auth의 Discord OAuth만 사용한다. Discord 로그인은 ROCON 웹 콘솔 전용이다.
- Roblox 게임 인증은 로그인 수단이 아니다. `rocon_settings.auth_required`의 기본값은 `false`이며, 프로젝트 설정에서 사용자가 켠 경우에만 게임 내 인증 절차를 실행한다. 새 프로젝트도 반드시 OFF로 생성한다.
- 인증이 꺼져 있으면 Connector는 인증 코드를 발급하지 않고 플레이어 입장을 막지 않는다. 인증 코드 입력 화면은 `#verify` 경로로 접근할 때만 노출한다.
- Discord provider 설정은 Supabase Dashboard의 Auth Providers에서 Client ID/Secret을 등록해야 한다.
- Edge Function만 service_role 키를 사용한다.
- API 키는 원문 저장 금지, SHA-256 해시만 DB에 저장한다.
- ROCON 데이터는 반드시 `rocon_` 접두어로 분리한다.

## 필수 보안 규칙
1. service_role / secret key를 HTML, JS, Roblox 클라이언트, GitHub에 절대 노출하지 않는다.
2. ROCON API 키는 Roblox 서버 Script에서만 사용한다. LocalScript, ReplicatedStorage, StarterPlayerScripts에 넣지 않는다.
3. 프로젝트 소유권은 모든 사용자 요청에서 서버 측으로 확인한다. 프론트엔드에서 전달한 owner_id를 신뢰하지 않는다.
4. 인증 코드는 8자리 숫자, 짧은 만료 시간, 1회 인증을 유지한다. 코드 원문은 저장하지 않고 해시한다.
5. 공개 인증 요청에는 속도 제한을 유지하고 개선한다.
6. DB에 새 테이블을 만들면 RLS를 켜고 anon/authenticated 직접 접근을 막는다.
7. 기존 TEND, MODU, HONGBONET 테이블·Edge Functions·도메인 설정을 수정하지 않는다.
8. Roblox 클라이언트가 보낸 값을 신뢰하지 않는다. 플레이어 UserId는 Roblox 서버에서 확인한 값만 API로 전송한다.
9. 제재 기능은 오탐을 고려해 기본값을 보수적으로 설정하고, 예외/로그/관리자 해제 기능을 제공한다.

## 개발 순서
1. ROCON Auth: Discord OAuth는 웹 로그인 전용. 게임 계정 인증은 프로젝트 설정에서 사용자가 켠 경우에만 작동하며 기본값은 OFF
2. Project Control: 프로젝트 설정 화면, 연결 상태, 키 회전
3. Moderation: 금칙어, 반복 채팅, 도배 감지, 경고 누적, 채팅 제한, 밴
4. Player records: 플레이어별 경고·제재·신고 기록
5. Rules UI: 조건과 실행을 웹에서 구성하는 자동화 규칙
6. Logs: 모든 운영 조치와 설정 변경 이력

## 구현 원칙
- 기능을 만들기 전에 현재 파일과 DB 스키마를 먼저 확인한다.
- 기존 파일을 통째로 덮어쓰지 말고 현재 구조를 유지하며 수정한다.
- 실제로 동작하는 코드만 작성하고 데모 데이터로 성공했다고 표시하지 않는다.
- 오류를 숨기지 말고 사용자에게 명확하게 보여준다.
- 모바일에서도 UI가 깨지지 않도록 한다.
- UI는 실제 운영 도구 같은 편집형 레이아웃으로 구성한다. 과장된 그라데이션, 떠다니는 가짜 대시보드, AI 랜딩페이지 템플릿, 네온, 과도한 카드 레이아웃은 피한다. 검정에 가까운 배경과 절제된 파란색 강조, 읽기 쉬운 정보 구조를 사용한다.
- Roblox API로 가능한 기능과 게임 내부 Connector가 필요한 기능을 구분한다.
- 채팅/행동 감지와 제재는 Roblox 서버 측에서 처리한다. 웹 API만으로 게임 내부 행동을 직접 감지한다고 주장하지 않는다.

## 완료 보고
수정한 파일, DB 변경, Edge Function 변경, 실제 검증 결과, 남은 작업을 분리해서 보고한다. 확인하지 않은 기능을 완료했다고 말하지 않는다.
