import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const SUPABASE_URL="https://jdzkfwstfdhumxaahltu.supabase.co";
const SUPABASE_PUBLISHABLE_KEY="sb_publishable_iy5gzAfji-A37-jrTc2Blw_0vWMDumm";
const supabase=createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY);
const tendSupabase=createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{auth:{storageKey:"tend-group-account-auth",persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
let activeSupabase=supabase;
let activeAuthType="discord";
const $=id=>document.getElementById(id);
let projects=[],selectedProject=null,settings={},consoleData={online_players:[],players:[],events:[],pending_commands:0},issuedKey="";
const names={overview:"대시보드",players:"플레이어",broadcast:"서버 공지",server:"서버 제어",automation:"자동화 규칙",notifications:"인게임 UI 디자인",activity:"활동 기록",connect:"게임 연결","project-settings":"프로젝트 관리"};
async function api(action,payload={}){const {data,error}=await activeSupabase.functions.invoke("rocon-api",{body:{action,...payload}});if(error){let msg=error.message||"요청에 실패했습니다.";try{const b=await error.context?.json?.();msg=b?.error||msg}catch{}throw new Error(msg)}if(data?.error)throw new Error(data.error);return data}
function notice(id,msg,kind=""){const el=$(id);if(el){el.textContent=msg;el.className="notice "+kind}}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function userName(u){const m=u?.user_metadata||{};return m.global_name||m.full_name||m.name||m.user_name||"Discord 사용자"}
function setUser(u){$("authScreen").hidden=!!u;$("appShell").hidden=!u;if(u){const n=userName(u),i=n.trim()[0]?.toUpperCase()||"U";$("userName").textContent=n;$("userAvatar").textContent=i;$("topAvatar").textContent=i}else{$("userName").textContent="Discord 사용자";$("userAvatar").textContent="U";$("topAvatar").textContent="U"}}
function nav(page){if(!names[page])page="overview";document.querySelectorAll(".page").forEach(x=>x.classList.toggle("active",x.id==="page-"+page));document.querySelectorAll(".nav-item").forEach(x=>x.classList.toggle("active",x.dataset.page===page));$("pageBreadcrumb").textContent=names[page];$("sidebar").classList.remove("open");history.replaceState(null,"","#"+page);window.scrollTo({top:0,behavior:"smooth"})}
// Unified login method chooser: TEND GROUP account and Discord remain independent.
  (function installUnifiedLoginChooser(){
    let allowDiscordClick=false;
    const returnUrl="https://tendsite.shop/account/?return=rocon";
    const modal=document.createElement("div");
    modal.id="unified-login-chooser";
    modal.hidden=true;
    modal.innerHTML='<div class="ulc-backdrop" data-ulc-close></div><section class="ulc-dialog" role="dialog" aria-modal="true" aria-labelledby="ulc-title"><button class="ulc-close" type="button" data-ulc-close aria-label="닫기">×</button><div class="ulc-brand">ACCOUNT</div><h2 id="ulc-title">로그인 방식 선택</h2><p>사용할 계정을 선택해 주세요.</p><button type="button" class="ulc-option" data-ulc-tend><span class="ulc-icon">T</span><span><b>TEND GROUP 계정</b><small>TEND GROUP 계정으로 로그인</small></span><span>→</span></button><button type="button" class="ulc-option" data-ulc-discord><span class="ulc-icon ulc-discord">◉</span><span><b>Discord 계정</b><small>Discord 계정으로 로그인</small></span><span>→</span></button></section>';
    const style=document.createElement("style");
    style.textContent='#unified-login-chooser[hidden]{display:none!important}#unified-login-chooser{position:fixed;inset:0;z-index:99999;display:grid;place-items:center;font-family:inherit}.ulc-backdrop{position:absolute;inset:0;background:rgba(12,15,20,.62);backdrop-filter:blur(5px)}.ulc-dialog{position:relative;width:min(420px,calc(100% - 36px));padding:30px;border-radius:22px;background:#fff;color:#17191d;box-shadow:0 24px 80px #0003}.ulc-close{position:absolute;right:16px;top:12px;border:0;background:transparent;font-size:28px;color:#777;cursor:pointer}.ulc-brand{font-size:11px;font-weight:800;letter-spacing:1.5px;color:#777}.ulc-dialog h2{font-size:24px;margin:12px 0 6px}.ulc-dialog>p{color:#737780;font-size:14px;margin:0 0 22px}.ulc-option{display:flex;align-items:center;gap:13px;width:100%;padding:15px;border:1px solid #e7e8eb;border-radius:14px;background:#fff;color:#17191d;text-align:left;margin-top:10px;cursor:pointer}.ulc-option:hover{background:#f7f8fa;border-color:#c9cbd0}.ulc-option>span:nth-child(2){flex:1}.ulc-option b,.ulc-option small{display:block}.ulc-option small{font-size:12px;color:#777;margin-top:4px}.ulc-option>span:last-child{font-size:20px;color:#888}.ulc-icon{display:grid;place-items:center;width:38px;height:38px;border-radius:12px;background:#202124;color:#fff;font-weight:800}.ulc-discord{background:#5865f2}';
    document.head.append(style);document.body.append(modal);
    const open=()=>{modal.hidden=false;modal.querySelector("[data-ulc-tend]").focus()};
    const close=()=>{modal.hidden=true};
    document.addEventListener("click",e=>{
      const trigger=e.target.closest('#discordLoginBtn, [data-login]');
      if(trigger&&!allowDiscordClick){e.preventDefault();e.stopImmediatePropagation();open();return}
      if(e.target.closest("[data-ulc-close]")){close();return}
      if(e.target.closest("[data-ulc-tend]")){close();location.href=returnUrl;return}
      if(e.target.closest("[data-ulc-discord]")){close();const target=document.querySelector('#discordLoginBtn, [data-login]');if(target){allowDiscordClick=true;target.click();allowDiscordClick=false}}
    },true);
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!modal.hidden)close()});
  })();
document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>nav(b.dataset.page)));
document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>nav(b.dataset.goto)));
$("menuToggle").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
document.addEventListener("click",e=>{if(innerWidth<=700&&!$("sidebar").contains(e.target)&&!$("menuToggle").contains(e.target))$("sidebar").classList.remove("open")});
function projectOptions(){const opts='<option value="">프로젝트 선택</option>'+projects.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join("");$("globalProject").innerHTML=opts;$("connectionProject").innerHTML=opts;$("globalProject").value=selectedProject?.id||"";$("connectionProject").value=selectedProject?.id||"";["playersProjectName","automationProjectName","activityProjectName","broadcastProjectName","serverProjectName","noticeProjectLabel"].forEach(id=>$(id).textContent=selectedProject?.name||"프로젝트 선택 필요");$("projectDangerZone").hidden=!selectedProject}
async function loadProjects(){const r=await api("list_projects");projects=r.projects||[];if(!selectedProject||!projects.some(p=>p.id===selectedProject.id))selectedProject=projects[0]||null;projectOptions();$("emptyWelcome").hidden=projects.length>0;$("overviewContent").hidden=!projects.length;if(selectedProject){await Promise.all([loadSettings(),loadConsole()])}else{settings={};consoleData={online_players:[],players:[],events:[],pending_commands:0};renderOverview();renderPlayers();renderEvents()}}
async function loadSettings(){if(!selectedProject)return;const r=await api("get_project_settings",{project_id:selectedProject.id});settings=r.settings?.settings||{};$("moderationEnabled").checked=!!settings.moderation_enabled;$("forbiddenWords").value=(settings.forbidden_words||[]).join("\n");$("chatAction").value=settings.chat_action||"warn";$("spamEnabled").checked=!!settings.spam_enabled;$("spamCount").value=settings.spam_count||4;$("spamWindow").value=settings.spam_window||8;$("warningsEnabled").checked=!!settings.warnings_enabled;$("warningLimit").value=settings.warning_limit||3;$("warningAction").value=settings.warning_action||"kick";$("welcomeEnabled").checked=!!settings.welcome_enabled;$("welcomeMessage").value=settings.welcome_message||"";$("maintenanceEnabled").checked=!!settings.maintenance_enabled;$("maintenanceMessage").value=settings.maintenance_message||"현재 게임 점검 중입니다.";$("allowlistEnabled").checked=!!settings.allowlist_enabled;$("allowlistUserIds").value=(settings.allowlist_user_ids||[]).join("\n");$("minAccountAge").value=Number(settings.min_account_age_days||0);
$("joinNoticeEnabled").checked=!!settings.join_notice_enabled;$("leaveNoticeEnabled").checked=!!settings.leave_notice_enabled;
$("joinNoticeMessage").value=settings.join_notice_message||"{player}님이 게임에 입장했습니다.";
$("leaveNoticeMessage").value=settings.leave_notice_message||"{player}님이 게임에서 퇴장했습니다.";
$("chatCooldownEnabled").checked=!!settings.chat_cooldown_enabled;$("chatCooldownSeconds").value=Number(settings.chat_cooldown_seconds||3);
$("capsFilterEnabled").checked=!!settings.caps_filter_enabled;$("capsThreshold").value=Number(settings.caps_threshold||75);
$("repeatCharEnabled").checked=!!settings.repeat_char_enabled;$("repeatCharLimit").value=Number(settings.repeat_char_limit||6);
$("linkFilterEnabled").checked=!!settings.link_filter_enabled;
$("maxLengthEnabled").checked=!!settings.max_length_enabled;$("maxMessageLength").value=Number(settings.max_message_length||180);
$("duplicateMessageEnabled").checked=!!settings.duplicate_message_enabled;$("duplicateCount").value=Number(settings.duplicate_count||4);
$("noticeTheme").value=settings.notice_theme||"clean";$("noticePosition").value=settings.notice_position||"top-center";$("noticeAnimation").value=settings.notice_animation||"slide";
$("noticeDuration").value=String(settings.notice_duration||5);$("noticeAccent").value=settings.notice_accent||"#3169d5";
$("noticeShowIcon").checked=settings.notice_show_icon!==false;$("noticeShowProgress").checked=settings.notice_show_progress!==false;
$("noticeCompact").checked=!!settings.notice_compact;$("noticeTitleAnnouncement").value=settings.notice_title_announcement||"게임 공지";
$("noticeTitleWarning").value=settings.notice_title_warning||"운영 경고";$("noticeTitleWelcome").value=settings.notice_title_welcome||"환영합니다";
renderNoticePreview();renderOverview()}
async function loadConsole(){if(!selectedProject)return;try{consoleData=await api("get_console_data",{project_id:selectedProject.id});selectedProject.connection_status=consoleData.connection_status||selectedProject.connection_status;selectedProject.last_connected_at=consoleData.last_connected_at||selectedProject.last_connected_at;renderOverview();renderPlayers();renderEvents()}catch(e){console.warn(e)}}
function renderOverview(){if(!selectedProject)return;$("overviewSubtitle").textContent=selectedProject.name+" 운영 현황";$("statOnline").textContent=consoleData.online_players?.length||0;$("statPlayers").textContent=consoleData.players?.length||0;$("statEvents").textContent=(consoleData.events||[]).filter(e=>Date.now()-new Date(e.created_at).getTime()<86400000).length;$("statCommands").textContent=consoleData.pending_commands||0;const online=selectedProject.connection_status==="connected"&&Date.now()-new Date(selectedProject.last_connected_at||0).getTime()<90000;$("connectionSummary").innerHTML='<span class="status-dot '+(online?"online":"")+'"></span><b>'+(online?"게임 연결됨":"연결 대기")+'</b><small>'+(online?"게임 서버가 최근 신호를 보냈습니다.":"게임에 연결 스크립트를 설치하고 실행하세요.")+'</small>';$("enabledFeatureCount").textContent=[settings.moderation_enabled,settings.spam_enabled,settings.warnings_enabled].filter(Boolean).length+"개";$("recentEvents").innerHTML=eventMarkup((consoleData.events||[]).slice(0,6))}
function eventMarkup(events){if(!events.length)return '<div class="empty-state">아직 게임 이벤트가 없습니다. 게임을 실행하면 접속 및 운영 기록이 여기에 표시됩니다.</div>';return events.map(e=>'<div class="event-row"><span class="event-marker '+esc(e.severity)+'"></span><div class="event-copy"><b>'+esc(e.message||e.event_type)+'</b><small>'+esc(e.username||"시스템")+(e.roblox_user_id?" · User ID "+esc(e.roblox_user_id):"")+'</small></div><span class="event-time">'+new Date(e.created_at).toLocaleString("ko-KR",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})+'</span></div>').join("")}
function renderEvents(){const q=($("activitySearch")?.value||"").trim().toLowerCase(),type=$("activityType")?.value||"all";const list=(consoleData.events||[]).filter(e=>(type==="all"||e.event_type===type)&&(!q||[e.message,e.username,e.event_type,String(e.roblox_user_id||"")].join(" ").toLowerCase().includes(q)));$("activityCount").textContent=list.length+"개 표시";$("activityList").innerHTML=eventMarkup(list)}
function renderPlayers(){const online=new Set((consoleData.online_players||[]).map(p=>String(p.roblox_user_id)));const q=$("playerSearch").value.trim().toLowerCase();const list=(consoleData.players||[]).filter(p=>(p.username||"").toLowerCase().includes(q)||String(p.roblox_user_id).includes(q));$("playerCountLabel").textContent=list.length+"명";if(!selectedProject){$("playersBody").innerHTML='<tr><td colspan="5" class="empty-state">먼저 게임 프로젝트를 등록하세요.</td></tr>';return}if(!list.length){$("playersBody").innerHTML='<tr><td colspan="5" class="empty-state">플레이어 기록이 없습니다. 게임 서버에 접속자가 들어오면 자동으로 기록됩니다.</td></tr>';return}$("playersBody").innerHTML=list.map(p=>{const isOn=online.has(String(p.roblox_user_id));const ban=p.is_permanent_ban?"영구 밴":p.ban_until&&new Date(p.ban_until)>new Date()?"밴 적용 중":"";return '<tr><td><span class="player-name">'+esc(p.username||"Unknown")+'</span><small>User ID '+esc(p.roblox_user_id)+(ban?" · "+ban:"")+'</small></td><td><span class="'+(isOn?"online-tag":"offline-tag")+'">'+(isOn?"접속 중":"오프라인")+'</span></td><td>'+'<span class="warning-count '+(Number(p.warning_count||0)>0?'has-warnings':'')+'">'+Number(p.warning_count||0)+'회</span></td><td>'+ (p.last_seen_at?new Date(p.last_seen_at).toLocaleString("ko-KR"):"기록 없음")+'</td><td><div class="action-buttons"><button class="button-secondary" data-action="warn" data-id="'+esc(p.roblox_user_id)+'" data-name="'+esc(p.username)+'">경고</button><button class="button-secondary" data-action="kick" data-id="'+esc(p.roblox_user_id)+'" data-name="'+esc(p.username)+'">킥</button><button class="button-secondary" data-action="ban" data-id="'+esc(p.roblox_user_id)+'" data-name="'+esc(p.username)+'">밴</button>'+(ban?'<button class="button-secondary" data-action="unban" data-id="'+esc(p.roblox_user_id)+'" data-name="'+esc(p.username)+'">해제</button>':'')+'<button class="button-secondary" data-action="profile" data-id="'+esc(p.roblox_user_id)+'" data-name="'+esc(p.username)+'">상세</button><button class="button-secondary" data-action="note" data-id="'+esc(p.roblox_user_id)+'" data-name="'+esc(p.username)+'">메모</button><button class="button-secondary" data-action="reset" data-id="'+esc(p.roblox_user_id)+'" data-name="'+esc(p.username)+'">경고 초기화</button></div></td></tr>'}).join("");$("playersBody").querySelectorAll("[data-action]").forEach(b=>b.addEventListener("click",()=>{if(b.dataset.action==="profile")openPlayerProfile(b.dataset.id,b.dataset.name);else if(b.dataset.action==="note")openPlayerNote(b.dataset.id,b.dataset.name);else if(b.dataset.action==="reset")resetPlayerWarnings(b.dataset.id,b.dataset.name);else openAction(b.dataset.action,b.dataset.id,b.dataset.name)}))}
function openPlayerProfile(id,name){const p=(consoleData.players||[]).find(x=>String(x.roblox_user_id)===String(id));if(!p)return;const online=(consoleData.online_players||[]).some(x=>String(x.roblox_user_id)===String(id));const banned=p.is_permanent_ban||(p.ban_until&&new Date(p.ban_until)>new Date());$("playerProfileTitle").textContent=p.username||name||"플레이어";$("playerProfileSubtitle").textContent="Roblox User ID "+id;$("playerProfileBody").innerHTML='<div class="profile-stats"><div><small>접속 상태</small><b>'+(online?"접속 중":"오프라인")+'</b></div><div><small>누적 경고</small><b>'+Number(p.warning_count||0)+'회</b></div><div><small>제재 상태</small><b>'+(banned?(p.is_permanent_ban?"영구 밴":"기간제 밴"):"정상")+'</b></div><div><small>최근 접속</small><b>'+(p.last_seen_at?esc(new Date(p.last_seen_at).toLocaleString("ko-KR")):"기록 없음")+'</b></div></div><div class="profile-note"><small>운영진 메모</small><p>'+(p.note?esc(p.note):"등록된 메모가 없습니다.")+'</p></div><h3>최근 플레이어 활동</h3>'+eventMarkup((consoleData.events||[]).filter(e=>String(e.roblox_user_id)===String(id)).slice(0,6));$("playerProfileModal").hidden=false}function closePlayerProfile(){$("playerProfileModal").hidden=true}$("closePlayerProfile").addEventListener("click",closePlayerProfile);$("closePlayerProfileBottom").addEventListener("click",closePlayerProfile);
let noteTarget=null;function openPlayerNote(id,name){if(!selectedProject)return;noteTarget={id:Number(id),name};const p=(consoleData.players||[]).find(x=>String(x.roblox_user_id)===String(id));$("playerNoteTitle").textContent=(name||"플레이어")+" 메모";$("playerNoteMeta").textContent="Roblox User ID "+id;$("playerNoteValue").value=p?.note||"";notice("playerNoteMessage","");$("playerNoteModal").hidden=false}function closePlayerNote(){$("playerNoteModal").hidden=true;noteTarget=null}$("closePlayerNote").addEventListener("click",closePlayerNote);$("cancelPlayerNote").addEventListener("click",closePlayerNote);$("savePlayerNote").addEventListener("click",async()=>{if(!noteTarget||!selectedProject)return;const b=$("savePlayerNote");b.disabled=true;notice("playerNoteMessage","저장 중...");try{await api("update_player_record",{project_id:selectedProject.id,roblox_user_id:noteTarget.id,note:$("playerNoteValue").value.trim()});notice("playerNoteMessage","메모를 저장했습니다.","success");await loadConsole();setTimeout(closePlayerNote,500)}catch(e){notice("playerNoteMessage",e.message,"error")}finally{b.disabled=false}});async function resetPlayerWarnings(id,name){if(!selectedProject||!confirm((name||"플레이어")+"의 경고 횟수를 0으로 초기화할까요?"))return;try{await api("update_player_record",{project_id:selectedProject.id,roblox_user_id:Number(id),reset_warnings:true});await loadConsole()}catch(e){alert(e.message)}}
let actionTarget=null;function openAction(type,id,name){if(!selectedProject)return;actionTarget={type,id:Number(id),name};const details={warn:{title:"플레이어 경고",label:"경고 기록",description:"경고 사유가 플레이어 운영 기록에 남습니다.",icon:"!",className:"action-warn"},kick:{title:"플레이어 내보내기",label:"일시 내보내기",description:"현재 접속 중인 게임 서버에서 플레이어를 내보냅니다.",icon:"↗",className:"action-kick"},ban:{title:"플레이어 이용 제한",label:"게임 이용 제한",description:"선택한 기간 동안 게임에 다시 접속할 수 없도록 제한합니다.",icon:"—",className:"action-ban"},unban:{title:"플레이어 밴 해제",label:"이용 제한 해제",description:"저장된 밴 상태를 해제해 다시 접속할 수 있도록 합니다.",icon:"✓",className:"action-unban"}}[type]||{};$("modalTitle").textContent=details.title||"플레이어 조치";$("modalPlayer").textContent=(name||"Unknown")+" · Roblox User ID "+id;$("actionTypeBanner").className="action-type-banner "+(details.className||"");$("actionTypeIcon").textContent=details.icon||"!";$("actionTypeLabel").textContent=details.label||"플레이어 조치";$("actionTypeDescription").textContent=details.description||"선택한 운영 조치를 실행합니다.";$("durationWrap").hidden=type!=="ban";$("actionReason").value="";$("actionMessage").textContent="";$("actionModal").hidden=false}
function closeModal(){$("actionModal").hidden=true;actionTarget=null}
$("closeModal").addEventListener("click",closeModal);$("cancelAction").addEventListener("click",closeModal);
$("confirmAction").addEventListener("click",async()=>{if(!actionTarget||!selectedProject)return;const b=$("confirmAction");b.disabled=true;notice("actionMessage","명령을 전달하는 중...");try{await api("player_action",{project_id:selectedProject.id,roblox_user_id:actionTarget.id,username:actionTarget.name,command_type:actionTarget.type,reason:$("actionReason").value.trim()||"운영자 조치",duration_minutes:Number($("banDuration").value)});notice("actionMessage","명령이 등록되었습니다.","success");await loadConsole();setTimeout(closeModal,700)}catch(e){notice("actionMessage",e.message,"error")}finally{b.disabled=false}});
function csvCell(value){const s=String(value??"");return '"'+s.replace(/"/g,'""')+'"'}
function downloadCsv(filename,rows){if(!rows.length){alert("내보낼 데이터가 없습니다.");return}const csv="\uFEFF"+rows.map(row=>row.map(csvCell).join(",")).join("\r\n");const blob=new Blob([csv],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url)}
function exportPlayers(){const online=new Set((consoleData.online_players||[]).map(p=>String(p.roblox_user_id)));const rows=[["Username","Roblox User ID","Status","Warnings","Ban","Last Seen","Staff Note"],...(consoleData.players||[]).map(p=>[p.username,p.roblox_user_id,online.has(String(p.roblox_user_id))?"online":"offline",p.warning_count,p.is_permanent_ban?"permanent":p.ban_until||"",p.last_seen_at,p.note])];downloadCsv("rocon-players.csv",rows)}
function exportEvents(){const rows=[["Created At","Event Type","Severity","Username","Roblox User ID","Message"],...(consoleData.events||[]).map(e=>[e.created_at,e.event_type,e.severity,e.username,e.roblox_user_id,e.message])];downloadCsv("rocon-activity.csv",rows)}
$("exportPlayers").addEventListener("click",exportPlayers);$("exportEvents").addEventListener("click",exportEvents);
async function saveServerControls(){if(!selectedProject){notice("serverControlMessage","먼저 게임을 선택하세요.","error");return}const ids=$("allowlistUserIds").value.split(/[\n,]/).map(x=>x.trim()).filter(Boolean);if(ids.some(x=>!/^\d+$/.test(x)||!Number.isSafeInteger(Number(x))||Number(x)<=0)||ids.length>100){notice("serverControlMessage","허용 목록은 숫자 Roblox User ID 최대 100개로 입력하세요.","error");return}const merged={...settings,maintenance_enabled:$("maintenanceEnabled").checked,maintenance_message:$("maintenanceMessage").value.trim().slice(0,180)||"현재 게임 점검 중입니다.",allowlist_enabled:$("allowlistEnabled").checked,allowlist_user_ids:[...new Set(ids)].map(Number),min_account_age_days:Math.max(0,Math.min(3650,Number($("minAccountAge").value)||0))};const b=$("saveServerControls");b.disabled=true;notice("serverControlMessage","서버 제어 설정 저장 중...");try{await api("update_settings",{project_id:selectedProject.id,settings:merged});settings=merged;notice("serverControlMessage","서버 제어 설정을 저장했습니다. 연결된 서버에 수 초 내 반영됩니다.","success");renderOverview()}catch(e){notice("serverControlMessage",e.message,"error")}finally{b.disabled=false}}
$("saveServerControls").addEventListener("click",saveServerControls);
async function saveAutomation(){if(!selectedProject){notice("automationMessage","먼저 게임을 등록하세요.","error");return}const merged={...settings,moderation_enabled:$("moderationEnabled").checked,forbidden_words:$("forbiddenWords").value.split(/[\n,]/).map(x=>x.trim()).filter(Boolean).slice(0,50),chat_action:$("chatAction").value,spam_enabled:$("spamEnabled").checked,spam_count:Math.max(2,Math.min(10,Number($("spamCount").value)||4)),spam_window:Math.max(2,Math.min(60,Number($("spamWindow").value)||8)),warnings_enabled:$("warningsEnabled").checked,warning_limit:Math.max(2,Math.min(20,Number($("warningLimit").value)||3)),warning_action:$("warningAction").value,welcome_enabled:$("welcomeEnabled").checked,welcome_message:$("welcomeMessage").value.trim().slice(0,180),
join_notice_enabled:$("joinNoticeEnabled").checked,leave_notice_enabled:$("leaveNoticeEnabled").checked,
join_notice_message:$("joinNoticeMessage").value.trim().slice(0,120),leave_notice_message:$("leaveNoticeMessage").value.trim().slice(0,120),
chat_cooldown_enabled:$("chatCooldownEnabled").checked,chat_cooldown_seconds:Math.max(1,Math.min(30,Number($("chatCooldownSeconds").value)||3)),
caps_filter_enabled:$("capsFilterEnabled").checked,caps_threshold:Math.max(50,Math.min(100,Number($("capsThreshold").value)||75)),
repeat_char_enabled:$("repeatCharEnabled").checked,repeat_char_limit:Math.max(4,Math.min(20,Number($("repeatCharLimit").value)||6)),
link_filter_enabled:$("linkFilterEnabled").checked,max_length_enabled:$("maxLengthEnabled").checked,
max_message_length:Math.max(50,Math.min(500,Number($("maxMessageLength").value)||180)),
duplicate_message_enabled:$("duplicateMessageEnabled").checked,duplicate_count:Math.max(2,Math.min(10,Number($("duplicateCount").value)||4))};notice("automationMessage","저장 중...");try{await api("update_settings",{project_id:selectedProject.id,moderation_enabled:merged.moderation_enabled,settings:merged});settings=merged;notice("automationMessage","운영 규칙을 저장했습니다.","success");renderOverview()}catch(e){notice("automationMessage",e.message,"error")}}
$("saveAutomation").addEventListener("click",saveAutomation);
function renderNoticePreview(){
 const type=$("noticePreviewType")?.value||"announcement";
 const theme=$("noticeTheme")?.value||"clean",position=$("noticePosition")?.value||"top-center";
 const accent=$("noticeAccent")?.value||"#3169d5";
 const title=type==="warning"?$("noticeTitleWarning").value||"운영 경고":type==="welcome"?$("noticeTitleWelcome").value||"환영합니다":"게임 공지";
 const card=$("noticePreviewCard");if(!card)return;
 card.dataset.theme=theme;card.dataset.position=position;card.style.setProperty("--notice-accent",accent);
 card.classList.toggle("compact",$("noticeCompact").checked);
 $("noticePreviewTitle").textContent=title;
 $("noticePreviewBody").textContent=type==="warning"?"운영 규칙을 확인해 주세요. 동일한 문제가 반복되면 추가 조치가 적용될 수 있습니다.":type==="welcome"?"게임에 오신 것을 환영합니다! 즐거운 시간 보내세요.":"서버 점검이 예정되어 있습니다. 잠시 후 일부 기능이 제한될 수 있습니다.";
 $("noticePreviewIcon").hidden=!$("noticeShowIcon").checked;
 $("noticePreviewProgress").hidden=!$("noticeShowProgress").checked;
 card.dataset.animation=$("noticeAnimation").value;
 card.dataset.duration=$("noticeDuration").value;
}
["noticeTheme","noticePosition","noticeAnimation","noticeDuration","noticeAccent","noticeShowIcon","noticeShowProgress","noticeCompact","noticeTitleAnnouncement","noticeTitleWarning","noticeTitleWelcome","noticePreviewType"].forEach(id=>$(id).addEventListener("input",renderNoticePreview));
$("noticePreviewType").addEventListener("change",renderNoticePreview);
async function saveNoticeSettings(){
 if(!selectedProject){notice("noticeDesignMessage","먼저 게임을 선택하세요.","error");return}
 const merged={...settings,notice_theme:$("noticeTheme").value,notice_position:$("noticePosition").value,
 notice_animation:$("noticeAnimation").value,notice_duration:Math.max(3,Math.min(12,Number($("noticeDuration").value)||5)),
 notice_accent:$("noticeAccent").value,notice_show_icon:$("noticeShowIcon").checked,
 notice_show_progress:$("noticeShowProgress").checked,notice_compact:$("noticeCompact").checked,
 notice_title_announcement:$("noticeTitleAnnouncement").value.trim().slice(0,32)||"게임 공지",
 notice_title_warning:$("noticeTitleWarning").value.trim().slice(0,32)||"운영 경고",
 notice_title_welcome:$("noticeTitleWelcome").value.trim().slice(0,32)||"환영합니다"};
 const b=$("saveNoticeSettings");b.disabled=true;notice("noticeDesignMessage","디자인 설정 저장 중...");
 try{await api("update_settings",{project_id:selectedProject.id,settings:merged});settings=merged;notice("noticeDesignMessage","인게임 UI 디자인을 저장했습니다. 연결된 게임 서버에 반영됩니다.","success")}
 catch(e){notice("noticeDesignMessage",e.message,"error")}finally{b.disabled=false}
}
$("saveNoticeSettings").addEventListener("click",saveNoticeSettings);
$("previewNoticeButton").addEventListener("click",()=>{const card=$("noticePreviewCard");card.classList.remove("preview-play");void card.offsetWidth;card.classList.add("preview-play")});

$("playerSearch").addEventListener("input",renderPlayers);$("activitySearch").addEventListener("input",renderEvents);$("activityType").addEventListener("change",renderEvents);$("refreshData").addEventListener("click",()=>loadConsole());
$("globalProject").addEventListener("change",async e=>{selectedProject=projects.find(p=>p.id===e.target.value)||null;projectOptions();if(selectedProject){await Promise.all([loadSettings(),loadConsole()])}else{settings={};consoleData={online_players:[],players:[],events:[],pending_commands:0};renderOverview();renderPlayers();renderEvents()}});
$("addProjectTop").addEventListener("click",()=>nav("connect"));
$("shutdownServer").addEventListener("click",async()=>{if(!selectedProject)return;if(!confirm("현재 연결된 게임 서버의 모든 플레이어를 내보낼까요? 이 작업은 되돌릴 수 없습니다."))return;const b=$("shutdownServer");b.disabled=true;notice("serverControlMessage","서버 종료 명령을 전달하는 중...");try{const r=await api("shutdown_server",{project_id:selectedProject.id});notice("serverControlMessage","서버 종료 명령을 대기열에 등록했습니다. 감지된 접속자: "+r.online_count+"명","success");await loadConsole()}catch(e){notice("serverControlMessage",e.message,"error")}finally{b.disabled=false}});
function updateAnnouncementPreview(){const value=$("announcementText").value;$("announcementCount").textContent=value.length+" / 200";$("announcementPreviewText").textContent=value.trim()||"공지 내용을 입력하면 미리보기가 표시됩니다.";$("announcementPreviewText").classList.toggle("is-placeholder",!value.trim())}$("announcementText").addEventListener("input",updateAnnouncementPreview);updateAnnouncementPreview();
$("sendAnnouncement").addEventListener("click",async()=>{if(!selectedProject){notice("announcementMessage","먼저 게임을 선택하세요.","error");return}const message=$("announcementText").value.trim();if(!message){notice("announcementMessage","공지 내용을 입력하세요.","error");return}const b=$("sendAnnouncement");b.disabled=true;notice("announcementMessage","게임 서버에 공지를 전달하는 중...");try{const r=await api("broadcast_announcement",{project_id:selectedProject.id,message});$("announcementText").value="";notice("announcementMessage","명령을 대기열에 등록했습니다. 현재 감지된 접속자: "+r.online_count+"명","success");await loadConsole()}catch(e){notice("announcementMessage",e.message,"error")}finally{b.disabled=false}});
$("projectForm").addEventListener("submit",async e=>{e.preventDefault();const name=$("projectName").value.trim(),raw=$("placeId").value.trim(),place_id=raw?Number(raw):null;if(raw&&(!Number.isSafeInteger(place_id)||place_id<=0)){notice("projectMessage","Place ID는 양의 정수로 입력하세요.","error");return}const b=e.currentTarget.querySelector("button");b.disabled=true;notice("projectMessage","게임 등록 중...");try{const r=await api("create_project",{name,place_id});issuedKey=r.api_key;selectedProject=r.project;await loadProjects();showKey(issuedKey);nav("connect");notice("keyMessage","게임이 등록되고 API 키가 발급되었습니다.","success");$("projectName").value="";$("placeId").value=""}catch(err){notice("projectMessage",err.message,"error")}finally{b.disabled=false}});
$("connectionProject").addEventListener("change",e=>{selectedProject=projects.find(p=>p.id===e.target.value)||null;projectOptions();$("issuedKeyPanel").hidden=true;issuedKey="";if(selectedProject)loadSettings()});
function connectorScript(projectId, apiKey){return `-- ROCON Server Connector
-- Put this normal Script in ServerScriptService.
-- Enable Game Settings > Security > Allow HTTP Requests.
-- Never place this key in a LocalScript or ReplicatedStorage.

local Players = game:GetService("Players")
local HttpService = game:GetService("HttpService")
local API_URL = "${SUPABASE_URL}/functions/v1/rocon-api"
local API_KEY = "${apiKey}"
local PROJECT_ID = "${projectId}"

local settings = {}
local settingsLoaded = false
local recentMessages = {}
local warningCounts = {}
local lastChatAt = {}
local duplicateHistory = {}
local processedCommands = {}
local function request(action, data)
    data = data or {}
    data.action = action
    local response = HttpService:RequestAsync({
        Url = API_URL, Method = "POST",
        Headers = {["Content-Type"]="application/json", ["x-rocon-key"]=API_KEY},
        Body = HttpService:JSONEncode(data)
    })
    if not response.Success then error("ROCON API "..tostring(response.StatusCode)) end
    return HttpService:JSONDecode(response.Body)
end
local function report(kind, message, player, severity)
    pcall(function()
        request("report_event", {event_type=kind, message=message,
            roblox_user_id=player and player.UserId or nil,
            username=player and player.Name or "", severity=severity or "info"})
    end)
end
local TweenService = game:GetService("TweenService")
local function notify(player, message, title, style)
    pcall(function()
        local playerGui = player:WaitForChild("PlayerGui", 8)
        if not playerGui then return end
        local gui = Instance.new("ScreenGui")
        gui.Name = "ROCONNotice_" .. tostring(math.floor(os.clock()*1000))
        gui.ResetOnSpawn = false
        gui.DisplayOrder = 50
        gui.IgnoreGuiInset = false
        local themes = {
            clean = {Color3.fromRGB(255,255,255), Color3.fromRGB(30,42,60), Color3.fromRGB(235,240,247), 0},
            dark = {Color3.fromRGB(23,31,45), Color3.fromRGB(245,248,252), Color3.fromRGB(54,66,84), 0},
            glass = {Color3.fromRGB(245,248,255), Color3.fromRGB(31,45,66), Color3.fromRGB(255,255,255), 0.08},
            minimal = {Color3.fromRGB(255,255,255), Color3.fromRGB(45,55,72), Color3.fromRGB(255,255,255), 0}
        }
        local theme = themes[tostring(settings.notice_theme or "clean")] or themes.clean
        local baseAccent = style == "warning" and Color3.fromRGB(210,137,45)
            or style == "success" and Color3.fromRGB(35,145,102)
            or Color3.fromRGB(47,105,214)
        local hex = tostring(settings.notice_accent or "")
        if hex:match("^#%x%x%x%x%x%x$") then
            local r=tonumber(hex:sub(2,3),16);local g=tonumber(hex:sub(4,5),16);local b=tonumber(hex:sub(6,7),16)
            baseAccent=Color3.fromRGB(r,g,b)
        end
        local position = tostring(settings.notice_position or "top-center")
        local anchor,shown,hidden
        if position == "top-right" then
            anchor=Vector2.new(1,0);shown=UDim2.new(1,-18,0,18);hidden=UDim2.new(1,560,0,18)
        elseif position == "bottom-center" then
            anchor=Vector2.new(0.5,1);shown=UDim2.new(0.5,0,1,-18);hidden=UDim2.new(0.5,0,1,120)
        else
            anchor=Vector2.new(0.5,0);shown=UDim2.new(0.5,0,0,18);hidden=UDim2.new(0.5,0,0,-120)
        end
        local compact=settings.notice_compact==true
        local height=compact and 64 or 86
        local stackIndex=0
        for _,child in ipairs(playerGui:GetChildren()) do
            if string.sub(child.Name,1,11)=="ROCONNotice" then stackIndex+=1 end
        end
        local offset=stackIndex*(height+10)
        if position=="bottom-center" then
            shown=UDim2.new(0.5,0,1,-18-offset);hidden=UDim2.new(0.5,0,1,120+offset)
        elseif position=="top-right" then
            shown=UDim2.new(1,-18,0,18+offset);hidden=UDim2.new(1,560,0,18+offset)
        else
            shown=UDim2.new(0.5,0,0,18+offset);hidden=UDim2.new(0.5,0,0,-120-offset)
        end
        local card=Instance.new("CanvasGroup")
        card.Name="Card";card.AnchorPoint=anchor;card.Position=hidden
        card.Size=UDim2.new(1,-32,0,height);card.BackgroundColor3=theme[1]
        card.BackgroundTransparency=theme[4];card.BorderSizePixel=0;card.Parent=gui
        local limit=Instance.new("UISizeConstraint");limit.MinSize=Vector2.new(250,height);limit.MaxSize=Vector2.new(520,height);limit.Parent=card
        Instance.new("UICorner",card).CornerRadius=UDim.new(0,16)
        local stroke=Instance.new("UIStroke",card);stroke.Color=theme[3];stroke.Thickness=1
        local accent=Instance.new("Frame");accent.Size=UDim2.new(0,4,1,-22);accent.Position=UDim2.new(0,0,0,11)
        accent.BackgroundColor3=baseAccent;accent.BorderSizePixel=0;accent.Parent=card
        Instance.new("UICorner",accent).CornerRadius=UDim.new(1,0)
        local showIcon=settings.notice_show_icon~=false
        local left=showIcon and 66 or 18
        if showIcon then
            local icon=Instance.new("TextLabel");icon.Size=UDim2.new(0,36,0,36);icon.Position=UDim2.new(0,16,0.5,-18)
            icon.BackgroundColor3=baseAccent:Lerp(Color3.new(1,1,1),0.86);icon.TextColor3=baseAccent
            icon.Text=style=="warning" and "!" or style=="success" and "✓" or "↗"
            icon.Font=Enum.Font.GothamBold;icon.TextSize=18;icon.Parent=card
            Instance.new("UICorner",icon).CornerRadius=UDim.new(0,11)
        end
        local titleText=title or (style=="warning" and settings.notice_title_warning or style=="success" and settings.notice_title_welcome or settings.notice_title_announcement) or "ROCON 알림"
        local titleLabel=Instance.new("TextLabel");titleLabel.BackgroundTransparency=1
        titleLabel.Position=UDim2.new(0,left,0,compact and 10 or 14);titleLabel.Size=UDim2.new(1,-left-18,0,18)
        titleLabel.Font=Enum.Font.GothamBold;titleLabel.TextSize=13;titleLabel.TextColor3=theme[2]
        titleLabel.TextXAlignment=Enum.TextXAlignment.Left;titleLabel.Text=titleText;titleLabel.Parent=card
        local body=Instance.new("TextLabel");body.BackgroundTransparency=1
        body.Position=UDim2.new(0,left,0,compact and 30 or 36);body.Size=UDim2.new(1,-left-18,0,compact and 25 or 36)
        body.Font=Enum.Font.Gotham;body.TextSize=12;body.TextColor3=theme[2]:Lerp(Color3.fromRGB(130,140,155),0.42)
        body.TextWrapped=true;body.TextTruncate=Enum.TextTruncate.AtEnd;body.TextXAlignment=Enum.TextXAlignment.Left
        body.TextYAlignment=Enum.TextYAlignment.Top;body.Text=tostring(message);body.Parent=card
        local duration=math.max(3,math.min(12,tonumber(settings.notice_duration) or 5))
        if settings.notice_show_progress~=false then
            local bar=Instance.new("Frame");bar.AnchorPoint=Vector2.new(0,1);bar.Position=UDim2.new(0,left,1,-7)
            bar.Size=UDim2.new(1,-left-18,0,3);bar.BackgroundColor3=theme[3];bar.BorderSizePixel=0;bar.Parent=card
            Instance.new("UICorner",bar).CornerRadius=UDim.new(1,0)
            local progress=Instance.new("Frame");progress.Size=UDim2.new(1,0,1,0);progress.BackgroundColor3=baseAccent
            progress.BorderSizePixel=0;progress.Parent=bar;Instance.new("UICorner",progress).CornerRadius=UDim.new(1,0)
            TweenService:Create(progress,TweenInfo.new(duration,Enum.EasingStyle.Linear),{Size=UDim2.new(0,0,1,0)}):Play()
        end
        gui.Parent=playerGui
        local animation=tostring(settings.notice_animation or "slide")
        if animation=="fade" then
            card.Position=shown
            card.GroupTransparency=1
            TweenService:Create(card,TweenInfo.new(0.3,Enum.EasingStyle.Quad,Enum.EasingDirection.Out),{GroupTransparency=0}):Play()
        elseif animation=="pop" then
            card.Position=shown
            card.Size=UDim2.new(1,-48,0,height-8)
            TweenService:Create(card,TweenInfo.new(0.32,Enum.EasingStyle.Back,Enum.EasingDirection.Out),{Size=UDim2.new(1,-32,0,height)}):Play()
        else
            TweenService:Create(card,TweenInfo.new(0.38,Enum.EasingStyle.Quint,Enum.EasingDirection.Out),{Position=shown}):Play()
        end
        task.delay(duration,function()
            if gui.Parent then
                if animation=="fade" then
                    TweenService:Create(card,TweenInfo.new(0.24,Enum.EasingStyle.Quad,Enum.EasingDirection.In),{GroupTransparency=1}):Play()
                else
                    TweenService:Create(card,TweenInfo.new(0.26,Enum.EasingStyle.Quad,Enum.EasingDirection.In),{Position=hidden}):Play()
                end
                task.wait(0.3);if gui.Parent then gui:Destroy() end
            end
        end)
    end)
end
local function refreshSettings()
    local ok, result = pcall(function() return request("get_settings") end)
    if ok and result and result.settings then settings = result.settings.settings or {}; settingsLoaded = true end
end
local function executeCommands()
    local ok, result = pcall(function() return request("get_commands", {connector_version=2}) end)
    if not ok or not result then return end
    for _, command in ipairs(result.commands or {}) do
        local isGlobal = command.command_type == "announce" or command.command_type == "shutdown"
        if not isGlobal or not processedCommands[command.id] then
            local handled = false
            if command.command_type == "shutdown" then
                for _, target in ipairs(Players:GetPlayers()) do target:Kick("ROCON 운영자가 서버를 종료했습니다.") end
                handled = true
            elseif command.command_type == "announce" then
                local message = tostring(command.payload and command.payload.message or "")
                if message ~= "" then
                    local payload = command.payload or {}
                    local hasTargetList = type(payload.target_user_ids) == "table"
                    local targetIds = {}
                    for _, userId in ipairs(payload.target_user_ids or {}) do
                        targetIds[tonumber(userId)] = true
                    end
                    for _, target in ipairs(Players:GetPlayers()) do
                        if not hasTargetList or targetIds[target.UserId] then
                            local claimOk, claim = pcall(function()
                                return request("claim_announcement", {
                                    command_id=command.id,
                                    roblox_user_id=target.UserId
                                })
                            end)
                            if claimOk and claim and claim.claimed then
                                notify(target, message, settings.notice_title_announcement or "게임 공지", "announcement")
                            end
                        end
                    end
                    handled = true
                end
            else
                local player = Players:GetPlayerByUserId(tonumber(command.roblox_user_id))
                if command.command_type == "unban" then
                    handled = true
                elseif command.command_type == "ban" then
                    if player then player:Kick("ROCON 이용 제한: "..tostring(command.reason)) end
                    handled = true
                elseif player then
                    if command.command_type == "warn" then
                        notify(player, tostring(command.reason or "운영 규칙을 확인해 주세요."), settings.notice_title_warning or "운영 경고", "warning")
                        handled = true
                    elseif command.command_type == "kick" then
                        player:Kick("ROCON 운영 조치: "..tostring(command.reason))
                        handled = true
                    end
                end
            end
            if handled then
                if isGlobal then processedCommands[command.id] = os.time() end
                pcall(function() request("ack_command", {command_id=command.id}) end)
            end
        end
    end
    for id, seenAt in pairs(processedCommands) do
        if os.time() - seenAt > 600 then processedCommands[id] = nil end
    end
end
local function handleViolation(player, reason, action)
    local ok, result = pcall(function()
        return request("record_warning", {
            roblox_user_id=player.UserId,
            username=player.Name,
            reason=reason,
            violation_action=action or "warn"
        })
    end)
    if not ok then
        warn("[ROCON] 경고 기록 저장 실패:", result)
        notify(player, "채팅 규칙 위반이 감지되었습니다.")
    end
end
local function onPlayer(player)
    if not settingsLoaded then refreshSettings() end
    report("player_join", player.Name.." 접속", player)
    local ok, state = pcall(function() return request("check_player", {roblox_user_id=player.UserId}) end)
    if ok and state and state.banned then
        player:Kick("ROCON에서 이용이 제한된 계정입니다.")
        return
    end
    local allowIds = {}
    for _, allowedId in ipairs(settings.allowlist_user_ids or {}) do allowIds[tonumber(allowedId)] = true end
    local isAllowed = allowIds[player.UserId] == true
    if settings.maintenance_enabled and not isAllowed then
        player:Kick(tostring(settings.maintenance_message or "현재 게임 점검 중입니다."))
        return
    end
    if settings.allowlist_enabled and not isAllowed then
        player:Kick("이 게임은 허용된 플레이어만 입장할 수 있습니다.")
        return
    end
    local minAge = math.max(0, tonumber(settings.min_account_age_days) or 0)
    if minAge > 0 and player.AccountAge < minAge and not isAllowed then
        player:Kick("계정 생성 후 "..tostring(minAge).."일이 지나야 입장할 수 있습니다.")
        return
    end
    if settings.welcome_enabled and tostring(settings.welcome_message or "") ~= "" then notify(player, tostring(settings.welcome_message):sub(1,180), settings.notice_title_welcome or "환영합니다", "success") end
    if settings.join_notice_enabled then
        local joinText=tostring(settings.join_notice_message or "{player}님이 게임에 입장했습니다."):gsub("{player}",player.Name)
        for _, target in ipairs(Players:GetPlayers()) do notify(target,joinText,"플레이어 입장","default") end
    end
    player.Chatted:Connect(function(message)
        if not settings.moderation_enabled and not settings.spam_enabled then return end
        local lower = string.lower(message)
        if settings.moderation_enabled then
            for _, word in ipairs(settings.forbidden_words or {}) do
                if word ~= "" and string.find(lower, string.lower(word), 1, true) then
                    handleViolation(player, "금칙어 감지", settings.chat_action or "warn")
                    return
                end
            end
        end
        local now = os.clock()
        if settings.chat_cooldown_enabled then
            local previous=lastChatAt[player.UserId] or 0
            if now-previous < math.max(1,tonumber(settings.chat_cooldown_seconds) or 3) then
                handleViolation(player,"채팅 입력 간격 제한 위반",settings.chat_action or "warn")
                lastChatAt[player.UserId]=now
                return
            end
            lastChatAt[player.UserId]=now
        end
        if settings.caps_filter_enabled and #message>=8 then
            local letters=0;local upper=0
            for c in message:gmatch("%a") do letters+=1;if c==string.upper(c) then upper+=1 end end
            local ratio=letters>0 and (upper/letters*100) or 0
            if ratio >= math.max(50,tonumber(settings.caps_threshold) or 75) then
                handleViolation(player,"과도한 대문자 채팅 감지",settings.chat_action or "warn");return
            end
        end
        if settings.repeat_char_enabled then
            local limit=math.max(4,tonumber(settings.repeat_char_limit) or 6)
            local repeated=false;local last="";local run=0
            for _,codepoint in utf8.codes(message) do
                local ch=utf8.char(codepoint)
                if ch==last then run+=1 else last=ch;run=1 end
                if run>=limit then repeated=true;break end
            end
            if repeated then handleViolation(player,"문자 반복 도배 감지",settings.chat_action or "warn");return end
        end
        if settings.link_filter_enabled and (string.find(lower,"http://",1,true) or string.find(lower,"https://",1,true) or string.find(lower,"www.",1,true)) then
            handleViolation(player,"외부 링크 채팅 감지",settings.chat_action or "warn");return
        end
        if settings.max_length_enabled and (utf8.len(message) or #message) > math.max(50,tonumber(settings.max_message_length) or 180) then
            handleViolation(player,"채팅 길이 제한 초과",settings.chat_action or "warn");return
        end
        if settings.duplicate_message_enabled then
            local history=duplicateHistory[player.UserId] or {}
            local duplicateCount=0
            local window=tonumber(settings.spam_window) or 8
            for i=#history,1,-1 do
                if now-history[i].time>window then table.remove(history,i)
                elseif history[i].text==lower then duplicateCount+=1 end
            end
            table.insert(history,{text=lower,time=now})
            duplicateHistory[player.UserId]=history
            if duplicateCount+1 >= math.max(2,tonumber(settings.duplicate_count) or 4) then
                duplicateHistory[player.UserId]={}
                handleViolation(player,"동일 메시지 반복 감지",settings.chat_action or "warn");return
            end
        end
        if settings.spam_enabled then
            local now = os.clock()
            local state = recentMessages[player.UserId] or {items={}}
            table.insert(state.items, {text=lower,time=now})
            for i=#state.items,1,-1 do
                if now-state.items[i].time > (tonumber(settings.spam_window) or 8) then table.remove(state.items,i) end
            end
            recentMessages[player.UserId] = state
            local repeats = 0
            for _, item in ipairs(state.items) do if item.text == lower then repeats += 1 end end
            if repeats >= (tonumber(settings.spam_count) or 4) then
                state.items = {}
                handleViolation(player, "반복 채팅 감지", settings.chat_action or "warn")
            end
        end
    end)
end
Players.PlayerAdded:Connect(onPlayer)
Players.PlayerRemoving:Connect(function(player)
    report("player_leave", player.Name.." 퇴장", player)
    if settings.leave_notice_enabled then
        local leaveText=tostring(settings.leave_notice_message or "{player}님이 게임에서 퇴장했습니다."):gsub("{player}",player.Name)
        for _, target in ipairs(Players:GetPlayers()) do if target ~= player then notify(target,leaveText,"플레이어 퇴장","default") end end
    end
    recentMessages[player.UserId] = nil
    warningCounts[player.UserId] = nil
    lastChatAt[player.UserId] = nil
    duplicateHistory[player.UserId] = nil
end)
for _, player in ipairs(Players:GetPlayers()) do task.spawn(onPlayer, player) end

task.spawn(function()
    while true do
        local list = {}
        for _, player in ipairs(Players:GetPlayers()) do
            table.insert(list, {user_id=player.UserId, username=player.Name})
        end
        pcall(function() request("heartbeat", {players=list}) end)
        task.wait(15)
    end
end)
task.spawn(function()
    while true do
        refreshSettings()
        executeCommands()
        task.wait(5)
    end
end)
print("[ROCON] Connector started for project ${projectId}")
`}
function showKey(key){issuedKey=key;$("apiKeyValue").textContent=key;$("scriptValue").textContent=connectorScript(selectedProject.id,key);$("issuedKeyPanel").hidden=false}
$("openDeleteProject").addEventListener("click",()=>{
  if(!selectedProject)return;
  $("deleteProjectSummary").textContent=selectedProject.name+" · "+(selectedProject.place_id?"Place ID "+selectedProject.place_id:"Place ID 미등록");
  $("deleteProjectName").value="";
  $("confirmDeleteProject").disabled=true;
  notice("deleteProjectMessage","");
  $("deleteProjectModal").hidden=false;
  $("deleteProjectName").focus();
});
function closeDeleteModal(){ $("deleteProjectModal").hidden=true; }
$("closeDeleteProject").addEventListener("click",closeDeleteModal);
$("cancelDeleteProject").addEventListener("click",closeDeleteModal);
$("deleteProjectModal").addEventListener("click",e=>{if(e.target===$("deleteProjectModal"))closeDeleteModal()});
$("deleteProjectName").addEventListener("input",()=>{
  $("confirmDeleteProject").disabled=$("deleteProjectName").value!== (selectedProject?.name||"");
});
$("confirmDeleteProject").addEventListener("click",async()=>{
  if(!selectedProject||$("deleteProjectName").value!==selectedProject.name)return;
  const button=$("confirmDeleteProject");
  button.disabled=true;button.textContent="삭제 중...";
  notice("deleteProjectMessage","프로젝트와 연결 데이터를 삭제하고 있습니다.");
  try{
    await api("delete_project",{project_id:selectedProject.id,confirm_name:$("deleteProjectName").value});
    closeDeleteModal();
    selectedProject=null;issuedKey="";settings={};
    $("issuedKeyPanel").hidden=true;
    await loadProjects();
    nav("overview");
    notice("projectMessage","프로젝트가 삭제되었습니다.");
  }catch(e){
    notice("deleteProjectMessage",e.message,"error");
    button.disabled=false;
  }finally{button.textContent="영구 삭제";}
});
$("issueKey").addEventListener("click",async()=>{if(!selectedProject){notice("keyMessage","먼저 게임을 등록하세요.","error");return}const b=$("issueKey");b.disabled=true;notice("keyMessage","키 발급 중...");try{const r=await api("rotate_key",{project_id:selectedProject.id});showKey(r.api_key);notice("keyMessage","새 키가 발급되었습니다. 이전 키는 폐기되었습니다.","success")}catch(e){notice("keyMessage",e.message,"error")}finally{b.disabled=false}});
$("copyKey").addEventListener("click",async()=>{if(issuedKey){await navigator.clipboard.writeText(issuedKey);$("copyKey").textContent="복사 완료"}});
$("copyScript").addEventListener("click",async()=>{await navigator.clipboard.writeText($("scriptValue").textContent);$("copyScript").textContent="복사 완료"});
async function startDiscordLogin(){const b=$("discordLoginBtn");b.disabled=true;notice("loginMessage","Discord 로그인으로 이동합니다.");try{const {error}=await supabase.auth.signInWithOAuth({provider:"discord",options:{redirectTo:location.origin+location.pathname,scopes:"identify email"}});if(error)throw error}catch(e){notice("loginMessage",e.message||"로그인에 실패했습니다.","error");b.disabled=false}}$("discordLoginBtn").addEventListener("click",startDiscordLogin);document.querySelectorAll("[data-login]").forEach(b=>b.addEventListener("click",()=>startDiscordLogin()));
$("logoutBtn").addEventListener("click",async()=>{const b=$("logoutBtn");b.disabled=true;try{const {error}=await activeSupabase.auth.signOut({scope:"local"});if(error)throw error;history.replaceState(null,"",location.pathname)}catch(e){notice("loginMessage","Discord 로그아웃에 실패했습니다. 다시 시도해 주세요.","error")}finally{b.disabled=false}});
async function syncTendAccount(){const {data:{session},error}=await tendSupabase.auth.getSession();if(error)console.warn("ROCON TEND GROUP session:",error);const label=$("tendAccountStatus"),button=$("tendAccountLogoutBtn");if(label)label.textContent=session?.user?"TEND GROUP 계정 연결됨":"TEND GROUP 계정 미연결";if(button)button.hidden=!session?.user}
$("tendAccountLogoutBtn").addEventListener("click",async()=>{const b=$("tendAccountLogoutBtn");b.disabled=true;const {error}=await tendSupabase.auth.signOut({scope:"local"});b.disabled=false;if(error)notice("loginMessage","TEND GROUP 계정 로그아웃에 실패했습니다.","error");else{await syncTendAccount();notice("loginMessage","TEND GROUP 계정에서 로그아웃했습니다.","success")}});
supabase.auth.onAuthStateChange((_e,s)=>{if(activeAuthType==="discord"){activeSupabase=supabase;setUser(s?.user||null);if(s?.user)loadProjects().catch(e=>notice("projectMessage",e.message,"error"))}});
tendSupabase.auth.onAuthStateChange(()=>{setTimeout(async()=>{await syncTendAccount();if(activeAuthType==="tend"){const {data:{session}}=await tendSupabase.auth.getSession();activeSupabase=tendSupabase;setUser(session?.user||null);if(session?.user)loadProjects().catch(e=>notice("projectMessage",e.message,"error"))}},0)});
const tendParams=new URLSearchParams(location.hash.slice(1));const tendAccess=tendParams.get("tend_access_token"),tendRefresh=tendParams.get("tend_refresh_token");if(tendAccess&&tendRefresh){try{const {error}=await tendSupabase.auth.setSession({access_token:tendAccess,refresh_token:tendRefresh});if(error)throw error;const {data:verified,error:verifyError}=await tendSupabase.auth.getUser();if(verifyError||!verified?.user)throw verifyError||new Error("세션 확인 실패");history.replaceState(null,"",location.pathname+location.search)}catch(error){console.error("ROCON TEND GROUP handoff failed:",error);notice("loginMessage","TEND GROUP 계정 연결에 실패했습니다. 다시 로그인해 주세요.","error")}}await syncTendAccount();const {data:{session:tendSession}}=await tendSupabase.auth.getSession();const {data:{session:discordSession}}=await supabase.auth.getSession();const session=tendSession?.user?tendSession:discordSession;activeAuthType=tendSession?.user?"tend":"discord";activeSupabase=activeAuthType==="tend"?tendSupabase:supabase;setUser(session?.user||null);if(session?.user){try{await loadProjects();const p=location.hash.slice(1);if(names[p])nav(p)}catch(e){notice("projectMessage",e.message,"error")}}
setInterval(()=>{if(! $("appShell").hidden&&selectedProject)loadConsole()},15000);
