import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const SUPABASE_URL = "https://jdzkfwstfdhumxaahltu.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_iy5gzAfji-A37-jrTc2Blw_0vWMDumm";
const API_URL = SUPABASE_URL + "/functions/v1/rocon-api";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const $ = id => document.getElementById(id);
let projects = [];
let selectedProjectId = "";
let selectedProject = null;
let currentSettings = {};
let issuedKey = "";
let issuedProjectId = "";
const pageNames = {overview:"대시보드",projects:"게임 프로젝트",chat:"채팅 관리",players:"플레이어 관리",verification:"계정 인증",connection:"게임 연결 / API 키"};

async function api(action, payload = {}) {
  const { data, error } = await supabase.functions.invoke("rocon-api", { body:{action,...payload} });
  if (error) {
    let detail = error.message || "요청에 실패했습니다.";
    try { if (error.context?.json) { const body = await error.context.json(); detail = body.error || detail; } } catch {}
    throw new Error(detail);
  }
  if (data?.error) throw new Error(data.error);
  return data;
}
function notice(id, text, kind="") {
  const el=$(id); if(!el) return;
  el.textContent=text; el.className="notice "+kind;
}
function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function userLabel(user){
  const m=user?.user_metadata||{};
  return m.global_name||m.full_name||m.name||m.user_name||"Discord 사용자";
}
function setUser(user){
  $("authScreen").hidden=!!user; $("appShell").hidden=!user;
  if(user){
    const label=userLabel(user), initial=label.trim().charAt(0).toUpperCase()||"U";
    $("userName").textContent=label; $("welcomeName").textContent=label+"님, 안녕하세요.";
    $("userAvatar").textContent=initial; $("topAvatar").textContent=initial;
  }
}
function navigate(page){
  if(!pageNames[page]) page="overview";
  document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+page));
  document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
  $("pageBreadcrumb").textContent=pageNames[page];
  $("sidebar").classList.remove("open");
  history.replaceState(null,"","#"+page);
}
document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.page)));
document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.goto)));
$("menuToggle").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
document.addEventListener("click",e=>{if(window.innerWidth<=700&&!$("sidebar").contains(e.target)&&!$("menuToggle").contains(e.target))$("sidebar").classList.remove("open");});

async function loadProjects(){
  const result=await api("list_projects");
  projects=result.projects||[];
  renderProjects();
  renderOverview();
  renderProjectSelectors();
  if(selectedProjectId && !projects.some(p=>p.id===selectedProjectId)) selectedProjectId="";
  if(!selectedProjectId && projects.length) selectedProjectId=projects[0].id;
  selectedProject=projects.find(p=>p.id===selectedProjectId)||null;
  renderProjectSelectors();
  updateStats();
  if(selectedProject) await loadSettings();
}
function renderProjects(){
  $("projectCount").textContent=projects.length+"개";
  if(!projects.length){$("projectList").innerHTML='<div class="empty-state">아직 등록된 프로젝트가 없습니다. 위에서 첫 게임을 등록하세요.</div>';return;}
  $("projectList").innerHTML=projects.map(p=>`
    <div class="project-row"><div class="project-symbol">r</div><div class="project-info"><b>${escapeHtml(p.name)}</b><small>Place ID: ${p.place_id||"미등록"} · 등록일 ${new Date(p.created_at).toLocaleDateString("ko-KR")}</small></div><span class="status-pill ${p.connection_status==="connected"?"connected":""}">${p.connection_status==="connected"?"연결됨":"연결 대기"}</span><div class="project-actions"><button class="button-secondary" data-select="${p.id}">관리하기</button><button class="button-secondary" data-key="${p.id}">API 키</button></div></div>`).join("");
  $("projectList").querySelectorAll("[data-select]").forEach(b=>b.addEventListener("click",async()=>{selectedProjectId=b.dataset.select;selectedProject=projects.find(p=>p.id===selectedProjectId);renderProjectSelectors();await loadSettings();navigate("chat");}));
  $("projectList").querySelectorAll("[data-key]").forEach(b=>b.addEventListener("click",()=>{selectedProjectId=b.dataset.key;selectedProject=projects.find(p=>p.id===selectedProjectId);renderProjectSelectors();navigate("connection");}));
}
function renderOverview(){
  if(!projects.length){$("overviewProjects").innerHTML='<div class="empty-state">아직 등록된 프로젝트가 없습니다.</div>';return;}
  $("overviewProjects").innerHTML=projects.slice(0,4).map(p=>`
  <div class="overview-project"><div class="project-symbol">r</div><div class="overview-project-info"><b>${escapeHtml(p.name)}</b><small>Place ID: ${p.place_id||"미등록"}</small></div><span class="status-pill ${p.connection_status==="connected"?"connected":""}">${p.connection_status==="connected"?"연결됨":"대기 중"}</span></div>`).join("");
}
function renderProjectSelectors(){
  const select=$("connectionProject"),old=selectedProjectId;
  select.innerHTML='<option value="">프로젝트를 선택하세요</option>'+projects.map(p=>'<option value="'+escapeHtml(p.id)+'">'+escapeHtml(p.name)+'</option>').join("");
  select.value=old||"";
  $("chatProjectLabel").textContent=selectedProject?selectedProject.name:"프로젝트 선택 필요";
  const p=projects.find(x=>x.id===select.value);
  $("connectionStatus").innerHTML=p?'<i></i> '+(p.connection_status==="connected"?"연결됨":"연결 대기"):'<i></i> 프로젝트 선택 필요';
  $("connectionStatus").classList.toggle("connected",p?.connection_status==="connected");
}
function updateStats(){
  $("statProjects").textContent=projects.length;
  $("statConnected").textContent=projects.filter(p=>p.connection_status==="connected").length;
  let count=0;
  if(currentSettings.chat_enabled)count++;
  if(currentSettings.spam_enabled)count++;
  if(currentSettings.warnings_enabled)count++;
  if(currentSettings.auth_required)count++;
  $("statFeatures").textContent=count;
}
async function loadSettings(){
  if(!selectedProject)return;
  $("chatProjectLabel").textContent=selectedProject.name;
  try{
    const result=await api("get_project_settings",{project_id:selectedProject.id});
    currentSettings=result.settings?.settings||{};
    currentSettings.auth_required=result.settings?.auth_required===true;
    $("chatEnabled").checked=currentSettings.chat_enabled===true;
    $("forbiddenWords").value=Array.isArray(currentSettings.forbidden_words)?currentSettings.forbidden_words.join("\n"):"";
    $("chatAction").value=currentSettings.chat_action||"warn";
    $("spamEnabled").checked=currentSettings.spam_enabled===true;
    $("spamCount").value=currentSettings.spam_count||4;
    $("spamWindow").value=currentSettings.spam_window||8;
    $("spamAction").value=currentSettings.spam_action||"warn";
    $("warningsEnabled").checked=currentSettings.warnings_enabled===true;
    $("warningLimit").value=currentSettings.warning_limit||3;
    $("warningAction").value=currentSettings.warning_action||"kick";
    $("authRequired").checked=result.settings?.auth_required===true;
    $("authTtl").value=String(result.settings?.auth_code_ttl_seconds||300);
    updateStats();
  }catch(error){notice("chatMessage",error.message,"error");}
}
function requireProject(id){if(!selectedProject){notice(id,"먼저 게임 프로젝트를 선택하세요.","error");return false;}return true;}
async function saveConfig(partial, noticeId){
  if(!requireProject(noticeId))return;
  const merged={...currentSettings,...partial};
  notice(noticeId,"설정을 저장하는 중...");
  try{
    await api("update_settings",{project_id:selectedProject.id,settings:merged});
    currentSettings=merged; updateStats(); notice(noticeId,"설정을 저장했습니다.","success");
  }catch(error){notice(noticeId,error.message,"error");}
}
$("projectForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const name=$("projectName").value.trim(),raw=$("placeId").value.trim(),place_id=raw?Number(raw):null;
  if(raw&&(!Number.isSafeInteger(place_id)||place_id<=0)){notice("projectMessage","Place ID는 양의 정수로 입력하세요.","error");return;}
  const btn=$("projectForm").querySelector("button");btn.disabled=true;notice("projectMessage","프로젝트 생성 중...");
  try{
    const result=await api("create_project",{name,place_id});
    selectedProjectId=result.project.id;selectedProject=result.project;issuedKey=result.api_key;issuedProjectId=result.project.id;
    $("projectName").value="";$("placeId").value="";
    await loadProjects();showIssuedKey(issuedKey,issuedProjectId);navigate("connection");
    notice("keyMessage","프로젝트가 생성되었고 API 키가 발급되었습니다.","success");
  }catch(error){notice("projectMessage",error.message,"error");}
  finally{btn.disabled=false;}
});
$("connectionProject").addEventListener("change",async e=>{
  selectedProjectId=e.target.value;selectedProject=projects.find(p=>p.id===selectedProjectId)||null;
  renderProjectSelectors();if(selectedProject)await loadSettings();
  $("issuedKeyPanel").hidden=true;issuedKey="";
});
function connectorScript(projectId){
 return `-- ROCON Connector
-- Place this Script in ServerScriptService.
-- Paste your project API key into API_KEY below.
-- Keep this key on the server. Never use a LocalScript.

local HttpService = game:GetService("HttpService")
local API_URL = "${SUPABASE_URL}/functions/v1/rocon-api"
local PROJECT_ID = "${projectId}"
local API_KEY = "PASTE_YOUR_ROCON_API_KEY_HERE"

local function getSettings()
    local response = HttpService:RequestAsync({
        Url = API_URL,
        Method = "POST",
        Headers = {
            ["Content-Type"] = "application/json",
            ["x-rocon-key"] = API_KEY
        },
        Body = HttpService:JSONEncode({ action = "get_settings" })
    })
    if not response.Success then
        warn("[ROCON] Settings request failed:", response.StatusCode)
        return nil
    end
    local decoded = HttpService:JSONDecode(response.Body)
    return decoded.settings
end

local currentSettings = nil
local function refreshSettings()
    local ok, result = pcall(getSettings)
    if ok and result then
        currentSettings = result
        print("[ROCON] Settings synchronized for project " .. PROJECT_ID)
        -- ROCON-managed game features read currentSettings from this point.
    else
        warn("[ROCON] Could not synchronize project settings:", result)
    end
end

refreshSettings()
while true do
    task.wait(30)
    refreshSettings()
end
`;
}
function showIssuedKey(key,projectId){
  issuedKey=key;issuedProjectId=projectId;
  $("apiKeyValue").textContent=key;
  $("scriptValue").textContent=connectorScript(projectId);
  $("issuedKeyPanel").hidden=false;
  $("issuedKeyPanel").scrollIntoView({behavior:"smooth",block:"center"});
}
$("issueKey").addEventListener("click",async()=>{
  if(!selectedProject){notice("keyMessage","먼저 프로젝트를 선택하세요.","error");return;}
  const btn=$("issueKey");btn.disabled=true;notice("keyMessage","새 API 키 발급 중...");
  try{
    const result=await api("rotate_key",{project_id:selectedProject.id});
    showIssuedKey(result.api_key,selectedProject.id);
    notice("keyMessage","새 키가 발급되었습니다. 이전 키는 폐기되었습니다.","success");
  }catch(error){notice("keyMessage",error.message,"error");}
  finally{btn.disabled=false;}
});
$("copyKey").addEventListener("click",async()=>{if(!issuedKey)return;await navigator.clipboard.writeText(issuedKey);$("copyKey").textContent="복사 완료";});
$("copyScript").addEventListener("click",async()=>{await navigator.clipboard.writeText($("scriptValue").textContent);$("copyScript").textContent="복사 완료";});
$("saveChat").addEventListener("click",()=>saveConfig({
  chat_enabled:$("chatEnabled").checked,
  forbidden_words:$("forbiddenWords").value.split(/[\n,]/).map(x=>x.trim()).filter(Boolean).slice(0,50),
  chat_action:$("chatAction").value
},"chatMessage"));
$("saveSpam").addEventListener("click",()=>saveConfig({
  spam_enabled:$("spamEnabled").checked,
  spam_count:Math.max(2,Math.min(10,Number($("spamCount").value)||4)),
  spam_window:Math.max(2,Math.min(60,Number($("spamWindow").value)||8)),
  spam_action:$("spamAction").value
},"spamMessage"));
$("savePlayers").addEventListener("click",()=>saveConfig({
  warnings_enabled:$("warningsEnabled").checked,
  warning_limit:Math.max(2,Math.min(20,Number($("warningLimit").value)||3)),
  warning_action:$("warningAction").value
},"playersMessage"));
$("saveVerification").addEventListener("click",async()=>{
  if(!requireProject("verificationMessage"))return;
  notice("verificationMessage","설정을 저장하는 중...");
  try{
    await api("update_settings",{project_id:selectedProject.id,auth_required:$("authRequired").checked,auth_code_ttl_seconds:Number($("authTtl").value)});
    currentSettings.auth_required=$("authRequired").checked;updateStats();
    notice("verificationMessage","계정 인증 설정을 저장했습니다.","success");
  }catch(error){notice("verificationMessage",error.message,"error");}
});
document.querySelectorAll("[data-chat-tab]").forEach(btn=>btn.addEventListener("click",()=>{
  document.querySelectorAll("[data-chat-tab]").forEach(x=>x.classList.toggle("active",x===btn));
  $("chatFilters").hidden=btn.dataset.chatTab!=="filters";$("chatSpam").hidden=btn.dataset.chatTab!=="spam";
}));
$("discordLoginBtn").addEventListener("click",async()=>{
  const btn=$("discordLoginBtn");btn.disabled=true;notice("loginMessage","Discord 로그인 페이지로 이동합니다.");
  const {error}=await supabase.auth.signInWithOAuth({provider:"discord",options:{redirectTo:location.origin+location.pathname,scopes:"identify email"}});
  if(error){notice("loginMessage",error.message,"error");btn.disabled=false;}
});
$("logoutBtn").addEventListener("click",async()=>{await supabase.auth.signOut();});
supabase.auth.onAuthStateChange((_event,session)=>{
  setUser(session?.user||null);
  if(session?.user)loadProjects().catch(e=>notice("projectMessage",e.message,"error"));
});
const {data:{session}}=await supabase.auth.getSession();
setUser(session?.user||null);
if(session?.user){
  try{await loadProjects();const initial=location.hash.slice(1);if(pageNames[initial])navigate(initial);}
  catch(error){notice("projectMessage",error.message,"error");}
}else if(location.hash==="#verify"){history.replaceState(null,"",location.pathname);}
