// Local persistence for connection settings and send history.
//
// Precedence (highest wins): env vars > saved localStorage > built-in default.
// Making env authoritative means a `.env.local` is the source of truth for
// local dev and can't be shadowed by stale settings saved in the browser.

const SETTINGS_KEY = "webpush_panel_settings";
const HISTORY_KEY = "webpush_panel_history";
const GROUPS_KEY = "webpush_panel_groups";

const DEFAULT_SETTINGS = {
  baseUrl: "http://localhost:8000/api",
  clientId: "",
  clientSecret: "",
};

// Only keys actually provided via env are included, so they override saved
// values without blanking out fields the user set in the UI.
const ENV_OVERRIDES = {
  ...(import.meta.env.VITE_API_BASE_URL && {
    baseUrl: import.meta.env.VITE_API_BASE_URL,
  }),
  ...(import.meta.env.VITE_CLIENT_ID && {
    clientId: import.meta.env.VITE_CLIENT_ID,
  }),
  ...(import.meta.env.VITE_CLIENT_SECRET && {
    clientSecret: import.meta.env.VITE_CLIENT_SECRET,
  }),
};

export function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
    return { ...DEFAULT_SETTINGS, ...saved, ...ENV_OVERRIDES };
  } catch {
    return { ...DEFAULT_SETTINGS, ...ENV_OVERRIDES };
  }
}

export function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
  } catch {
    return [];
  }
}

export function pushHistory(entry) {
  const history = [entry, ...loadHistory()].slice(0, 25);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  return history;
}

export function clearHistory() {
  localStorage.removeItem(HISTORY_KEY);
}

// --- Saved segments / groups (name -> filter object) ---

export function loadGroups() {
  try {
    return JSON.parse(localStorage.getItem(GROUPS_KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveGroup(name, segment) {
  const groups = loadGroups().filter((g) => g.name !== name);
  const next = [{ name, segment }, ...groups];
  localStorage.setItem(GROUPS_KEY, JSON.stringify(next));
  return next;
}

export function deleteGroup(name) {
  const next = loadGroups().filter((g) => g.name !== name);
  localStorage.setItem(GROUPS_KEY, JSON.stringify(next));
  return next;
}
