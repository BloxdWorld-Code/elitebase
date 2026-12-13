import { API_URL, request } from "./api.js";

let state = { orgs: [], projects: [], activeOrgId: null, activeProject: null };

document.getElementById("loginBtn").onclick = () => handleAuth("login");
document.getElementById("signupBtn").onclick = () => handleAuth("signup");
document.getElementById("logoutBtn").onclick = () => {
  localStorage.removeItem("eb_token");
  location.reload();
};
document.getElementById("newOrgBtn").onclick = createOrg;
document.getElementById("newProjBtn").onclick = createProject;
document.getElementById("runSqlBtn").onclick = runSQL;

if (localStorage.getItem("eb_token")) loadDashboard();

async function handleAuth(type) {
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
  const data = await request(`/auth/${type}`, "POST", { email, password });

  if (data.error) {
    document.getElementById("authError").innerText = data.error;
    return;
  }
  localStorage.setItem("eb_token", data.token);
  loadDashboard();
}

async function loadDashboard() {
  document.getElementById("authSection").classList.add("hidden");
  document.getElementById("dashSection").classList.remove("hidden");
  document.getElementById("logoutBtn").classList.remove("hidden");

  const data = await request("/dashboard");
  state.orgs = data.orgs || [];
  state.projects = data.projects || [];
  if (!state.activeOrgId && state.orgs.length > 0) state.activeOrgId = state.orgs[0].id;
  render();
}

function render() {
  document.getElementById("orgCount").innerText = state.orgs.length;
  const orgList = document.getElementById("orgList");
  orgList.innerHTML = "";

  state.orgs.forEach((org) => {
    const mbUsed = (org.storage_used_bytes / (1024 * 1024)).toFixed(2);
    const pct = Math.min(100, (org.storage_used_bytes / org.storage_limit_bytes) * 100).toFixed(1);
    const active = org.id === state.activeOrgId ? "border-emerald-500" : "border-zinc-800";

    const div = document.createElement("div");
    div.className = `p-3 rounded bg-zinc-950 border ${active} cursor-pointer`;
    div.innerHTML = `
      <div class="font-medium text-sm">${org.name}</div>
      <div class="text-xs text-zinc-400 mt-1">${mbUsed} MB / 1024 MB (${pct}%)</div>
      <div class="w-full bg-zinc-800 h-1.5 rounded mt-1.5 overflow-hidden">
        <div class="bg-emerald-500 h-full" style="width: ${pct}%"></div>
      </div>`;
    div.onclick = () => {
      state.activeOrgId = org.id;
      render();
    };
    orgList.appendChild(div);
  });

  const orgProjects = state.projects.filter((p) => p.org_id === state.activeOrgId);
  document.getElementById("projCount").innerText = orgProjects.length;
  const projList = document.getElementById("projList");
  projList.innerHTML = "";

  orgProjects.forEach((p) => {
    const div = document.createElement("div");
    div.className = "p-2.5 rounded bg-zinc-950 border border-zinc-800 hover:border-emerald-500 cursor-pointer text-sm";
    div.innerText = p.name;
    div.onclick = () => selectProject(p);
    projList.appendChild(div);
  });
}

function selectProject(p) {
  state.activeProject = p;
  document.getElementById("projectDetails").classList.remove("hidden");
  document.getElementById("activeProjName").innerText = p.name;
  document.getElementById("activeProjId").innerText = p.id;
  document.getElementById("projUrl").value = `${API_URL}/v1/${p.id}`;
  document.getElementById("anonKey").value = p.anon_key;
  document.getElementById("serviceKey").value = p.service_role_key;
}

async function createOrg() {
  const name = prompt("Organization Name:");
  if (!name) return;
  const data = await request("/orgs", "POST", { name });
  if (data.error) return alert(data.error);
  loadDashboard();
}

async function createProject() {
  if (!state.activeOrgId) return alert("Create an organization first.");
  const name = prompt("Project Name:");
  if (!name) return;
  const data = await request("/projects", "POST", { org_id: state.activeOrgId, name });
  if (data.error) return alert(data.error);
  loadDashboard();
}

async function runSQL() {
  const query = document.getElementById("sqlInput").value;
  const p = state.activeProject;
  const data = await request(`/v1/${p.id}/sql`, "POST", { query }, { apikey: p.service_role_key });
  document.getElementById("sqlOutput").innerText = JSON.stringify(data, null, 2);
  loadDashboard();
}
