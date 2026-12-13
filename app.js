import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const SUPABASE_URL = "https://jdzkfwstfdhumxaahltu.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_iy5gzAfji-A37-jrTc2Blw_0vWMDumm";
const API_URL = SUPABASE_URL + "/functions/v1/rocon-api";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const $ = (id) => document.getElementById(id);
let activeProject = null;
let activeKey = null;
let settingsProject = null;

async function api(action, payload = {}) {
  const { data, error } = await supabase.functions.invoke("rocon-api", { body: { action, ...payload } });
  if (error) {
    let detail = error.message || "요청에 실패했습니다.";
    try { const ctx = error.context; if (ctx && typeof ctx.json === "function") { const body = await ctx.json(); detail = body.error || detail; } } catch {}
    throw new Error(detail);
  }
  if (data?.error) throw new Error(data.error);
  return data;
}
function message(el, text, kind = "") {
  if (!el) return;
  el.textContent = text;
  el.className = "form-message " + kind;
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
}
function showSignedIn(user) {
  $("signedOut").hidden = !!user;
  $("signedIn").hidden = !user;
  if (user) {
    const meta = user.user_metadata || {};
    $("userEmail").textContent = meta.global_name || meta.full_name || meta.name || meta.user_name || "Discord 사용자";
  }
}
async function loadProjects() {
  const data = await api("list_projects");
  const projects = data.projects || [];
  $("projectCount").textContent = projects.length + "개";
  const list = $("projectList");
  if (!projects.length) {
    list.innerHTML = '<div class="empty-state">아직 프로젝트가 없습니다. 위에서 첫 프로젝트를 만들어 보세요.</div>';
    return;
  }
  list.innerHTML = projects.map(p => `
    <div class="project-row">
      <div class="project-avatar">r</div>
      <div class="project-info"><b>${escapeHtml(p.name)}</b><small>Place ID: ${p.place_id || "미등록"} · ${p.connection_status === "connected" ? "연결됨" : "연결 대기"}</small></div>
      <div class="project-actions"><button class="quiet-btn" data-settings="${p.id}" data-name="${escapeHtml(p.name)}">설정</button><button class="quiet-btn" data-rotate="${p.id}">키 재발급</button></div>
    </div>`).join("");
  list.querySelectorAll("[data-rotate]").forEach(btn => btn.addEventListener("click", () => rotateAndShow(btn.dataset.rotate)));
  list.querySelectorAll("[data-settings]").forEach(btn => btn.addEventListener("click", () => openSettings(btn.dataset.settings, btn.dataset.name)));
}
async function openSettings(projectId, projectName) {
  settingsProject = projectId;
  $("settingsProjectName").textContent = projectName || "프로젝트 설정";
  $("settingsPanel").hidden = false;
  $("authRequired").disabled = true;
  $("moderationEnabled").disabled = true;
  message($("settingsMessage"), "설정을 불러오는 중...");
  $("settingsPanel").scrollIntoView({ behavior: "smooth", block: "center" });
  try {
    const result = await api("get_project_settings", { project_id: projectId });
    $("authRequired").checked = result.settings?.auth_required === true;
    $("moderationEnabled").checked = result.settings?.moderation_enabled === true;
    message($("settingsMessage"), "변경한 뒤 설정 저장을 누르세요.");
  } catch (error) {
    message($("settingsMessage"), error.message, "error");
  } finally {
    $("authRequired").disabled = false;
    $("moderationEnabled").disabled = false;
  }
}
async function rotateAndShow(projectId) {
  try {
    const result = await api("rotate_key", { project_id: projectId });
    activeProject = projectId;
    activeKey = result.api_key;
    $("apiKeyValue").textContent = activeKey;
    $("keyPanel").hidden = false;
    $("scriptPanel").hidden = true;
    $("keyPanel").scrollIntoView({ behavior: "smooth", block: "center" });
  } catch (error) { message($("projectMessage"), error.message, "error"); }
}
function buildRobloxScript(projectId, apiKey) {
  return `-- ROCON Connector | ServerScriptService
-- Project: ${projectId}
-- Keep this key in a server Script only. Never place it in a LocalScript.

local Players = game:GetService("Players")
local HttpService = game:GetService("HttpService")

local API_URL = "${API_URL}"
local PROJECT_ID = "${projectId}"
local API_KEY = "${apiKey}"

local function request(action, payload)
    payload = payload or {}
    payload.action = action
    local response = HttpService:RequestAsync({
        Url = API_URL,
        Method = "POST",
        Headers = {
            ["Content-Type"] = "application/json",
            ["x-rocon-key"] = API_KEY
        },
        Body = HttpService:JSONEncode(payload)
    })
    if not response.Success then
        error("ROCON request failed: " .. tostring(response.StatusCode))
    end
    return HttpService:JSONDecode(response.Body)
end

local function showVerification(player, code, ttl)
    local gui = Instance.new("ScreenGui")
    gui.Name = "ROCONVerification"
    gui.ResetOnSpawn = false
    gui.IgnoreGuiInset = true

    local frame = Instance.new("Frame")
    frame.AnchorPoint = Vector2.new(0.5, 0.5)
    frame.Position = UDim2.fromScale(0.5, 0.5)
    frame.Size = UDim2.fromOffset(360, 220)
    frame.BackgroundColor3 = Color3.fromRGB(22, 28, 38)
    frame.BorderSizePixel = 0
    frame.Parent = gui
    Instance.new("UICorner", frame).CornerRadius = UDim.new(0, 16)

    local title = Instance.new("TextLabel")
    title.BackgroundTransparency = 1
    title.Position = UDim2.fromOffset(20, 18)
    title.Size = UDim2.new(1, -40, 0, 30)
    title.Font = Enum.Font.GothamBold
    title.Text = "ROCON 계정 인증"
    title.TextColor3 = Color3.fromRGB(245, 247, 250)
    title.TextSize = 20
    title.Parent = frame

    local desc = Instance.new("TextLabel")
    desc.BackgroundTransparency = 1
    desc.Position = UDim2.fromOffset(20, 55)
    desc.Size = UDim2.new(1, -40, 0, 42)
    desc.Font = Enum.Font.Gotham
    desc.Text = "아래 코드를 ROCON 인증 페이지에 입력하세요."
    desc.TextColor3 = Color3.fromRGB(174, 186, 202)
    desc.TextSize = 12
    desc.Parent = frame

    local codeLabel = Instance.new("TextLabel")
    codeLabel.BackgroundColor3 = Color3.fromRGB(35, 48, 68)
    codeLabel.Position = UDim2.fromOffset(25, 105)
    codeLabel.Size = UDim2.new(1, -50, 0, 55)
    codeLabel.Font = Enum.Font.GothamBold
    codeLabel.Text = code
    codeLabel.TextColor3 = Color3.fromRGB(145, 180, 245)
    codeLabel.TextSize = 30
    codeLabel.Parent = frame
    Instance.new("UICorner", codeLabel).CornerRadius = UDim.new(0, 9)

    local timer = Instance.new("TextLabel")
    timer.BackgroundTransparency = 1
    timer.Position = UDim2.fromOffset(20, 168)
    timer.Size = UDim2.new(1, -40, 0, 25)
    timer.Font = Enum.Font.Gotham
    timer.Text = "woobinfire0222-maker.github.io/rocon/#verify 에서 인증 · " .. tostring(ttl) .. "초 남음"
    timer.TextColor3 = Color3.fromRGB(137, 151, 170)
    timer.TextSize = 10
    timer.Parent = frame

    gui.Parent = player:WaitForChild("PlayerGui", 10)
    return gui
end

local function authenticatePlayer(player)
    local response = request("get_settings")
    local settings = response.settings
    -- Verification is strictly opt-in. Missing settings also means OFF.
    if not settings or settings.auth_required ~= true then
        return
    end

    local result = request("create_auth_code", {
        roblox_user_id = player.UserId,
        roblox_username = player.Name
    })
    local gui = showVerification(player, result.code, result.ttl_seconds or 300)
    local verified = false
    local expiresAt = os.time() + (result.ttl_seconds or 300)

    while player.Parent == Players and os.time() < expiresAt do
        task.wait(4)
        local status = request("check_auth_code", { code_id = result.code_id })
        if status.verified then
            verified = true
            break
        end
        if status.expired then break end
    end

    if gui then gui:Destroy() end
    if player.Parent == Players and not verified then
        player:Kick("ROCON 계정 인증이 완료되지 않았습니다. 다시 접속해 주세요.")
    end
end

Players.PlayerAdded:Connect(function(player)
    task.spawn(function()
        local ok, err = pcall(authenticatePlayer, player)
        if not ok then
            warn("[ROCON] Optional verification could not run: " .. tostring(err))
        end
    end)
end)

print("[ROCON] Connector started for project " .. PROJECT_ID)
`;
}
$("discordLoginBtn").addEventListener("click", async () => {
  const button = $("discordLoginBtn");
  button.disabled = true;
  button.textContent = "Discord 연결 중...";
  message($("loginMessage"), "Discord 로그인 페이지로 이동합니다.");
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "discord",
    options: { redirectTo: window.location.origin + window.location.pathname, scopes: "identify email" }
  });
  if (error) {
    message($("loginMessage"), "Discord 로그인을 시작하지 못했습니다: " + error.message, "error");
    button.disabled = false;
    button.innerHTML = '<span class="discord-mark">◉</span> Discord로 계속하기 <span>→</span>';
  }
});
$("logoutBtn").addEventListener("click", async () => { await supabase.auth.signOut(); });
$("projectForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = $("projectName").value.trim();
  const placeRaw = $("placeId").value.trim();
  const place_id = placeRaw ? Number(placeRaw) : null;
  if (placeRaw && (!Number.isSafeInteger(place_id) || place_id <= 0)) {
    message($("projectMessage"), "Place ID는 양의 정수로 입력해 주세요.", "error");
    return;
  }
  try {
    message($("projectMessage"), "프로젝트를 생성하는 중...");
    const result = await api("create_project", { name, place_id });
    activeProject = result.project.id;
    activeKey = result.api_key;
    $("apiKeyValue").textContent = activeKey;
    $("keyPanel").hidden = false;
    $("scriptPanel").hidden = true;
    $("projectName").value = "";
    $("placeId").value = "";
    message($("projectMessage"), "프로젝트가 생성되었습니다. 연결 키를 안전하게 보관하세요.", "success");
    await loadProjects();
    $("keyPanel").scrollIntoView({ behavior: "smooth", block: "center" });
  } catch (error) { message($("projectMessage"), error.message, "error"); }
});
$("saveSettings").addEventListener("click", async () => {
  if (!settingsProject) return;
  const button = $("saveSettings");
  button.disabled = true;
  message($("settingsMessage"), "설정을 저장하는 중...");
  try {
    await api("update_settings", {
      project_id: settingsProject,
      auth_required: $("authRequired").checked,
      moderation_enabled: $("moderationEnabled").checked
    });
    message($("settingsMessage"), "설정을 저장했습니다.", "success");
  } catch (error) {
    message($("settingsMessage"), error.message, "error");
  } finally { button.disabled = false; }
});
$("closeSettings").addEventListener("click", () => { $("settingsPanel").hidden = true; settingsProject = null; });
$("closeKey").addEventListener("click", () => { $("keyPanel").hidden = true; activeKey = null; });
$("copyKey").addEventListener("click", async () => {
  if (!activeKey) return;
  await navigator.clipboard.writeText(activeKey);
  $("copyKey").textContent = "복사 완료";
});
$("generateScript").addEventListener("click", () => {
  if (!activeProject || !activeKey) return;
  $("scriptValue").textContent = buildRobloxScript(activeProject, activeKey);
  $("scriptPanel").hidden = false;
});
$("copyScript").addEventListener("click", async () => {
  await navigator.clipboard.writeText($("scriptValue").textContent);
  $("copyScript").textContent = "복사 완료";
});

const verifySection = $("verify");
const query = new URLSearchParams(location.search);
if (location.hash === "#verify" || query.has("code")) {
  verifySection.hidden = false;
  $("verifyCode").value = query.get("code") || "";
  if (location.hash === "#verify") verifySection.scrollIntoView({ behavior: "smooth" });
}
$("verifyForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const code = $("verifyCode").value.trim();
  message($("verifyMessage"), "인증 확인 중...");
  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "verify_auth_code", code })
    });
    const result = await response.json();
    if (!response.ok || result.error) throw new Error(result.error || "인증에 실패했습니다.");
    message($("verifyMessage"), result.message || "인증이 완료되었습니다.", "success");
    $("verifyCode").value = "";
  } catch (error) { message($("verifyMessage"), error.message, "error"); }
});
supabase.auth.onAuthStateChange(async (_event, session) => {
  showSignedIn(session?.user || null);
  if (session?.user) {
    try { await loadProjects(); }
    catch (error) { message($("projectMessage"), error.message, "error"); }
  }
});
const { data: { session } } = await supabase.auth.getSession();
showSignedIn(session?.user || null);
if (session?.user) {
  try { await loadProjects(); }
  catch (error) { message($("projectMessage"), error.message, "error"); }
}
