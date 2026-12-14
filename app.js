import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const SUPABASE_URL="https://jdzkfwstfdhumxaahltu.supabase.co";
const SUPABASE_PUBLISHABLE_KEY="sb_publishable_iy5gzAfji-A37-jrTc2Blw_0vWMDumm";
const supabase=createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY);
const $=id=>document.getElementById(id);
let projects=[],selectedProject=null,settings={},consoleData={online_players:[],players:[],events:[],pending_commands:0},issuedKey="";
const names={overview:"대시보드",players:"플레이어",broadcast:"서버 공지",server:"서버 제어",automation:"자동화 규칙",activity:"활동 기록",connect:"게임 연결"};
async function api(action,payload={}){const {data,error}=await supabase.functions.invoke("rocon-api",{body:{action,...payload}});if(error){let msg=error.message||"요청에 실패했습니다.";try{const b=await error.context?.json?.();msg=b?.error||msg}catch{}throw new Error(msg)}if(data?.error)throw new Error(data.error);return data}
function notice(id,msg,kind=""){const el=$(id);if(el){el.textContent=msg;el.className="notice "+kind}}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function userName(u){const m=u?.user_metadata||{};return m.global_name||m.full_name||m.name||m.user_name||"Discord 사용자"}
function setUser(u){$("authScreen").hidden=!!u;$("appShell").hidden=!u;if(u){const n=userName(u),i=n.trim()[0]?.toUpperCase()||"U";$("userName").textContent=n;$("userAvatar").textContent=i;$("topAvatar").textContent=i}else{$("userName").textContent="Discord 사용자";$("userAvatar").textContent="U";$("topAvatar").textContent="U"}}
function nav(page){if(!names[page])page="overview";document.querySelectorAll(".page").forEach(x=>x.classList.toggle("active",x.id==="page-"+page));document.querySelectorAll(".nav-item").forEach(x=>x.classList.toggle("active",x.dataset.page===page));$("pageBreadcrumb").textContent=names[page];$("sidebar").classList.remove("open");history.replaceState(null,"","#"+page);window.scrollTo({top:0,behavior:"smooth"})}
document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>nav(b.dataset.page)));
document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>nav(b.dataset.goto)));
$("menuToggle").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
document.addEventListener("click",e=>{if(innerWidth<=700&&!$("sidebar").contains(e.target)&&!$("menuToggle").contains(e.target))$("sidebar").classList.remove("open")});
function projectOptions(){const opts='<option value="">프로젝트 선택</option>'+projects.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join("");$("globalProject").innerHTML=opts;$("connectionProject").innerHTML=opts;$("globalProject").value=selectedProject?.id||"";$("connectionProject").value=selectedProject?.id||"";["playersProjectName","automationProjectName","activityProjectName","broadcastProjectName","serverProjectName"].forEach(id=>$(id).textContent=selectedProject?.name||"프로젝트 선택 필요");$("projectDangerZone").hidden=!selectedProject}
async function loadProjects(){const r=await api("list_projects");projects=r.projects||[];if(!selectedProject||!projects.some(p=>p.id===selectedProject.id))selectedProject=projects[0]||null;projectOptions();$("emptyWelcome").hidden=projects.length>0;$("overviewContent").hidden=!projects.length;if(selectedProject){await Promise.all([loadSettings(),loadConsole()])}else{settings={};consoleData={online_players:[],players:[],events:[],pending_commands:0};renderOverview();renderPlayers();renderEvents()}}
async function loadSettings(){if(!selectedProject)return;const r=await api("get_project_settings",{project_id:selectedProject.id});settings=r.settings?.settings||{};$("moderationEnabled").checked=!!settings.moderation_enabled;$("forbiddenWords").value=(settings.forbidden_words||[]).join("\n");$("chatAction").value=settings.chat_action||"warn";$("spamEnabled").checked=!!settings.spam_enabled;$("spamCount").value=settings.spam_count||4;$("spamWindow").value=settings.spam_window||8;$("warningsEnabled").checked=!!settings.warnings_enabled;$("warningLimit").value=settings.warning_limit||3;$("warningAction").value=settings.warning_action||"kick";$("welcomeEnabled").checked=!!settings.welcome_enabled;$("welcomeMessage").value=settings.welcome_message||"";$("maintenanceEnabled").checked=!!settings.maintenance_enabled;$("maintenanceMessage").value=settings.maintenance_message||"현재 게임 점검 중입니다.";$("allowlistEnabled").checked=!!settings.allowlist_enabled;$("allowlistUserIds").value=(settings.allowlist_user_ids||[]).join("\n");$("minAccountAge").value=Number(settings.min_account_age_days||0);renderOverview()}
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
async function saveAutomation(){if(!selectedProject){notice("automationMessage","먼저 게임을 등록하세요.","error");return}const merged={...settings,moderation_enabled:$("moderationEnabled").checked,forbidden_words:$("forbiddenWords").value.split(/[\n,]/).map(x=>x.trim()).filter(Boolean).slice(0,50),chat_action:$("chatAction").value,spam_enabled:$("spamEnabled").checked,spam_count:Math.max(2,Math.min(10,Number($("spamCount").value)||4)),spam_window:Math.max(2,Math.min(60,Number($("spamWindow").value)||8)),warnings_enabled:$("warningsEnabled").checked,warning_limit:Math.max(2,Math.min(20,Number($("warningLimit").value)||3)),warning_action:$("warningAction").value,welcome_enabled:$("welcomeEnabled").checked,welcome_message:$("welcomeMessage").value.trim().slice(0,180)};notice("automationMessage","저장 중...");try{await api("update_settings",{project_id:selectedProject.id,moderation_enabled:merged.moderation_enabled,settings:merged});settings=merged;notice("automationMessage","운영 규칙을 저장했습니다.","success");renderOverview()}catch(e){notice("automationMessage",e.message,"error")}}
$("saveAutomation").addEventListener("click",saveAutomation);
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
        local old = playerGui:FindFirstChild("ROCONNotice")
        if old then old:Destroy() end

        local palette = {
            default = {Color3.fromRGB(47, 105, 214), Color3.fromRGB(238, 244, 255), "i"},
            warning = {Color3.fromRGB(210, 137, 45), Color3.fromRGB(255, 247, 235), "!"},
            announcement = {Color3.fromRGB(47, 105, 214), Color3.fromRGB(238, 244, 255), "↗"},
            success = {Color3.fromRGB(35, 145, 102), Color3.fromRGB(235, 249, 242), "✓"}
        }
        local colors = palette[style or "default"] or palette.default
        local gui = Instance.new("ScreenGui")
        gui.Name = "ROCONNotice"
        gui.ResetOnSpawn = false
        gui.DisplayOrder = 50
        gui.IgnoreGuiInset = false

        local card = Instance.new("Frame")
        card.Name = "Card"
        card.AnchorPoint = Vector2.new(0.5, 0)
        card.Position = UDim2.new(0.5, 0, 0, -112)
        card.Size = UDim2.new(1, -32, 0, 86)
        card.BackgroundColor3 = Color3.fromRGB(255, 255, 255)
        card.BorderSizePixel = 0
        card.Parent = gui
        local limit = Instance.new("UISizeConstraint")
        limit.MinSize = Vector2.new(260, 86)
        limit.MaxSize = Vector2.new(520, 86)
        limit.Parent = card
        local corner = Instance.new("UICorner")
        corner.CornerRadius = UDim.new(0, 16)
        corner.Parent = card
        local stroke = Instance.new("UIStroke")
        stroke.Color = Color3.fromRGB(226, 232, 241)
        stroke.Thickness = 1
        stroke.Parent = card
        local shadow = Instance.new("ImageLabel")
        shadow.Name = "Shadow"
        shadow.BackgroundTransparency = 1
        shadow.Image = "rbxassetid://6014261993"
        shadow.ImageColor3 = Color3.fromRGB(24, 39, 62)
        shadow.ImageTransparency = 0.86
        shadow.ScaleType = Enum.ScaleType.Slice
        shadow.SliceCenter = Rect.new(49, 49, 450, 450)
        shadow.Size = UDim2.new(1, 28, 1, 28)
        shadow.Position = UDim2.new(0, -14, 0, -12)
        shadow.ZIndex = 0
        shadow.Parent = card
        local accent = Instance.new("Frame")
        accent.Size = UDim2.new(0, 4, 1, -24)
        accent.Position = UDim2.new(0, 0, 0, 12)
        accent.BackgroundColor3 = colors[1]
        accent.BorderSizePixel = 0
        accent.Parent = card
        local accentCorner = Instance.new("UICorner")
        accentCorner.CornerRadius = UDim.new(1, 0)
        accentCorner.Parent = accent
        local icon = Instance.new("TextLabel")
        icon.Size = UDim2.new(0, 38, 0, 38)
        icon.Position = UDim2.new(0, 17, 0, 24)
        icon.BackgroundColor3 = colors[2]
        icon.TextColor3 = colors[1]
        icon.Text = colors[3]
        icon.Font = Enum.Font.GothamBold
        icon.TextSize = 18
        icon.Parent = card
        Instance.new("UICorner", icon).CornerRadius = UDim.new(0, 12)
        local titleLabel = Instance.new("TextLabel")
        titleLabel.BackgroundTransparency = 1
        titleLabel.Position = UDim2.new(0, 68, 0, 15)
        titleLabel.Size = UDim2.new(1, -86, 0, 19)
        titleLabel.Font = Enum.Font.GothamBold
        titleLabel.TextSize = 13
        titleLabel.TextColor3 = Color3.fromRGB(31, 45, 66)
        titleLabel.TextXAlignment = Enum.TextXAlignment.Left
        titleLabel.Text = title or "ROCON 알림"
        titleLabel.Parent = card
        local body = Instance.new("TextLabel")
        body.BackgroundTransparency = 1
        body.Position = UDim2.new(0, 68, 0, 37)
        body.Size = UDim2.new(1, -86, 0, 34)
        body.Font = Enum.Font.Gotham
        body.TextSize = 12
        body.TextColor3 = Color3.fromRGB(94, 108, 128)
        body.TextWrapped = true
        body.TextTruncate = Enum.TextTruncate.AtEnd
        body.TextXAlignment = Enum.TextXAlignment.Left
        body.TextYAlignment = Enum.TextYAlignment.Top
        body.Text = tostring(message)
        body.Parent = card
        local bar = Instance.new("Frame")
        bar.AnchorPoint = Vector2.new(0, 1)
        bar.Position = UDim2.new(0, 68, 1, -8)
        bar.Size = UDim2.new(1, -84, 0, 3)
        bar.BackgroundColor3 = Color3.fromRGB(237, 241, 247)
        bar.BorderSizePixel = 0
        bar.Parent = card
        Instance.new("UICorner", bar).CornerRadius = UDim.new(1, 0)
        local progress = Instance.new("Frame")
        progress.Size = UDim2.new(1, 0, 1, 0)
        progress.BackgroundColor3 = colors[1]
        progress.BorderSizePixel = 0
        progress.Parent = bar
        Instance.new("UICorner", progress).CornerRadius = UDim.new(1, 0)

        gui.Parent = playerGui
        TweenService:Create(card, TweenInfo.new(0.38, Enum.EasingStyle.Quint, Enum.EasingDirection.Out), {
            Position = UDim2.new(0.5, 0, 0, 18)
        }):Play()
        TweenService:Create(progress, TweenInfo.new(5.2, Enum.EasingStyle.Linear), {
            Size = UDim2.new(0, 0, 1, 0)
        }):Play()
        task.delay(5.2, function()
            if gui.Parent then
                TweenService:Create(card, TweenInfo.new(0.28, Enum.EasingStyle.Quad, Enum.EasingDirection.In), {
                    Position = UDim2.new(0.5, 0, 0, -112)
                }):Play()
                task.wait(0.3)
                if gui.Parent then gui:Destroy() end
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
                local targets = Players:GetPlayers()
                if message ~= "" and #targets > 0 then
                    for _, target in ipairs(targets) do notify(target, message, "게임 공지", "announcement") end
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
                        notify(player, tostring(command.reason or "운영 규칙을 확인해 주세요."), "운영 경고", "warning")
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
    if settings.welcome_enabled and tostring(settings.welcome_message or "") ~= "" then notify(player, tostring(settings.welcome_message):sub(1,180), "환영합니다", "success") end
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
    recentMessages[player.UserId] = nil
    warningCounts[player.UserId] = nil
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
$("logoutBtn").addEventListener("click",async()=>{const b=$("logoutBtn");b.disabled=true;try{const {error}=await supabase.auth.signOut({scope:"local"});if(error)throw error;history.replaceState(null,"",location.pathname)}catch(e){notice("loginMessage","로그아웃하지 못했습니다. 다시 시도해 주세요.","error")}finally{b.disabled=false}});
supabase.auth.onAuthStateChange((_e,s)=>{setUser(s?.user||null);if(s?.user)loadProjects().catch(e=>notice("projectMessage",e.message,"error"))});
const {data:{session}}=await supabase.auth.getSession();setUser(session?.user||null);if(session?.user){try{await loadProjects();const p=location.hash.slice(1);if(names[p])nav(p)}catch(e){notice("projectMessage",e.message,"error")}}
setInterval(()=>{if(! $("appShell").hidden&&selectedProject)loadConsole()},15000);
