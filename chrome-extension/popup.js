// ============ CONFIGURATION ============
// Set your production API URL here. Falls back to ngrok for local dev.
const API_BASE = "https://collective-mc8s.onrender.com" || "https://1cd4-2405-201-7-d1dc-a5ff-ff4a-7da3-9339.ngrok-free.app";

// Supabase config (same as your web app)
const SUPABASE_URL = "https://fgjnaqhmkteiatumlczs.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_AX6NIJT7RBqG_iQHKGk4Gw_inZC9rZn";

// ============ DOM ELEMENTS ============
const loginView = document.getElementById("loginView");
const saveView = document.getElementById("saveView");
const loginForm = document.getElementById("loginForm");
const loginBtn = document.getElementById("loginBtn");
const loginStatus = document.getElementById("loginStatus");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const saveBtn = document.getElementById("saveBtn");
const saveStatus = document.getElementById("saveStatus");
const signoutBtn = document.getElementById("signoutBtn");
const userEmailEl = document.getElementById("userEmail");

// ============ VIEW SWITCHING ============
function showLogin() {
  loginView.classList.remove("hidden");
  saveView.classList.add("hidden");
  loginStatus.textContent = "";
}

function showSave(email) {
  loginView.classList.add("hidden");
  saveView.classList.remove("hidden");
  saveStatus.textContent = "";
  userEmailEl.textContent = email || "";
}

// ============ SUPABASE AUTH (REST API) ============
async function signIn(email, password) {
  const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "apikey": SUPABASE_ANON_KEY,
    },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error_description || err.msg || "Sign in failed");
  }

  return response.json();
}

async function refreshSession(refreshToken) {
  const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "apikey": SUPABASE_ANON_KEY,
    },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });

  if (!response.ok) return null;
  return response.json();
}

// ============ TOKEN STORAGE ============
async function saveSession(data) {
  await chrome.storage.local.set({
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Date.now() + (data.expires_in * 1000),
    user_email: data.user?.email || "",
  });
}

async function getSession() {
  const data = await chrome.storage.local.get([
    "access_token",
    "refresh_token",
    "expires_at",
    "user_email",
  ]);

  if (!data.access_token) return null;

  // Token expired — try refresh
  if (data.expires_at && Date.now() > data.expires_at) {
    if (!data.refresh_token) return null;

    const refreshed = await refreshSession(data.refresh_token);
    if (!refreshed) return null;

    await saveSession(refreshed);
    return {
      access_token: refreshed.access_token,
      email: refreshed.user?.email || data.user_email || "",
    };
  }

  return {
    access_token: data.access_token,
    email: data.user_email || "",
  };
}

async function clearSession() {
  await chrome.storage.local.remove([
    "access_token",
    "refresh_token",
    "expires_at",
    "user_email",
  ]);
}

// ============ ACTIVE TAB ============
async function getActiveTabUrl() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0]?.url;
}

// ============ EVENT HANDLERS ============
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginBtn.disabled = true;
  loginStatus.textContent = "Signing in...";
  loginStatus.className = "";

  try {
    const data = await signIn(emailInput.value, passwordInput.value);
    await saveSession(data);
    showSave(data.user?.email);
  } catch (err) {
    loginStatus.textContent = err.message;
    loginStatus.className = "status-error";
  } finally {
    loginBtn.disabled = false;
  }
});

saveBtn.addEventListener("click", async () => {
  saveBtn.disabled = true;
  saveStatus.textContent = "Saving...";
  saveStatus.className = "";

  try {
    const session = await getSession();
    if (!session) {
      showLogin();
      loginStatus.textContent = "Session expired — please sign in again";
      loginStatus.className = "status-error";
      return;
    }

    const url = await getActiveTabUrl();
    if (!url) throw new Error("No active tab URL found");

    const response = await fetch(`${API_BASE}/api/save-link`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        url,
        source: "chrome-extension",
      }),
    });

    if (!response.ok) {
      if (response.status === 401) {
        await clearSession();
        showLogin();
        loginStatus.textContent = "Session expired — please sign in again";
        loginStatus.className = "status-error";
        return;
      }
      throw new Error(`Request failed (${response.status})`);
    }

    saveStatus.textContent = "Saved! ✓";
    saveStatus.className = "status-success";
    setTimeout(() => window.close(), 800);
  } catch (err) {
    saveStatus.textContent = err.message || "Failed — is your server running?";
    saveStatus.className = "status-error";
    saveBtn.disabled = false;
  }
});

signoutBtn.addEventListener("click", async () => {
  await clearSession();
  showLogin();
});

// ============ INIT ============
(async () => {
  const session = await getSession();
  if (session) {
    showSave(session.email);
  } else {
    showLogin();
  }
})();
