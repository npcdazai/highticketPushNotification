import axios from "axios";

// The backend mounts every route under `/api`. Accept a base URL with or
// without that suffix so "http://localhost:8000" and ".../api" both work.
function normalizeBaseUrl(url) {
  const trimmed = (url || "").trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  return /\/api$/.test(trimmed) ? trimmed : `${trimmed}/api`;
}

// Builds an axios instance scoped to the current settings. The send/stats
// endpoints are protected by clientAuth (x-client-id / x-client-secret).
function client(settings) {
  return axios.create({
    baseURL: normalizeBaseUrl(settings.baseUrl),
    headers: {
      "Content-Type": "application/json",
      "x-client-id": settings.clientId,
      "x-client-secret": settings.clientSecret,
    },
    timeout: 30000,
  });
}

function unwrapError(error) {
  const data = error.response?.data;
  return new Error(
    data?.message || error.message || "Request failed"
  );
}

// Exposed so the push-notification / groups module can reuse the same
// settings-scoped axios instance (base URL + client auth headers) instead of
// constructing its own.
export const apiClient = client;
export { unwrapError };

export async function fetchStats(settings, source) {
  try {
    const res = await client(settings).get("/notifications/stats", {
      params: source ? { source } : undefined,
    });
    return res.data?.data;
  } catch (error) {
    throw unwrapError(error);
  }
}

export async function fetchInsights(settings) {
  try {
    const res = await client(settings).get("/notifications/insights");
    return res.data?.data;
  } catch (error) {
    throw unwrapError(error);
  }
}

// Distinct lenders, sourced live from the backend (selectedLenders table).
export async function fetchLenders(settings) {
  try {
    const res = await client(settings).get("/notifications/lenders");
    return Array.isArray(res.data?.data) ? res.data.data : [];
  } catch (error) {
    throw unwrapError(error);
  }
}

// Returns how many active devices match a segment filter (audience preview).
export async function fetchSegmentCount(settings, segment) {
  try {
    const res = await client(settings).post("/notifications/segment-count", {
      segment,
    });
    return res.data?.data?.count ?? 0;
  } catch (error) {
    throw unwrapError(error);
  }
}

// payload: { title, body, image?, link?, data?, tokens?, mobileNumber?, segment?, all? }
export async function sendNotification(settings, payload) {
  try {
    const res = await client(settings).post("/notifications/send", payload);
    return res.data?.data;
  } catch (error) {
    throw unwrapError(error);
  }
}
