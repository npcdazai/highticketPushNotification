// Push-notification templates, groups and the app-lead-tracker (user picker).
//
// These reuse the SAME backend endpoints as the SMLCreadyCms admin panel
// (`/push-notification/admin/*` and `/leads/admin/app-lead-tracker`). Every
// call goes through the panel's settings-scoped axios instance, so the
// configured base URL and client-auth headers apply uniformly.

import { apiClient, unwrapError } from "./api";

// --- Templates ---------------------------------------------------------------

export async function listTemplates(settings) {
  try {
    const res = await apiClient(settings).get(
      "/push-notification/admin/templates"
    );
    return res.data?.data || [];
  } catch (error) {
    throw unwrapError(error);
  }
}

export async function getTemplate(settings, id) {
  try {
    const res = await apiClient(settings).get(
      `/push-notification/admin/templates/${id}`
    );
    return res.data?.data || null;
  } catch (error) {
    throw unwrapError(error);
  }
}

// payload: { title, message, group_xid, imageUrl? }
export async function createTemplate(settings, payload) {
  try {
    const res = await apiClient(settings).post(
      "/push-notification/admin/templates",
      payload
    );
    return res.data;
  } catch (error) {
    throw unwrapError(error);
  }
}

export async function updateTemplate(settings, id, payload) {
  try {
    const res = await apiClient(settings).put(
      `/push-notification/admin/templates/${id}`,
      payload
    );
    return res.data;
  } catch (error) {
    throw unwrapError(error);
  }
}

export async function deleteTemplate(settings, id) {
  try {
    const res = await apiClient(settings).delete(
      `/push-notification/admin/templates/${id}`
    );
    return res.data;
  } catch (error) {
    throw unwrapError(error);
  }
}

// payload: { templateId }
export async function sendPushNotification(settings, payload) {
  try {
    const res = await apiClient(settings).post(
      "/push-notification/admin/send",
      payload
    );
    return res.data;
  } catch (error) {
    throw unwrapError(error);
  }
}

// payload: { templateId, scheduledAt (ISO) }
export async function schedulePushNotification(settings, payload) {
  try {
    const res = await apiClient(settings).post(
      "/push-notification/admin/schedule",
      payload
    );
    return res.data;
  } catch (error) {
    throw unwrapError(error);
  }
}

// --- Groups ------------------------------------------------------------------

export async function listGroups(settings) {
  try {
    const res = await apiClient(settings).get(
      "/push-notification/admin/group"
    );
    return res.data?.data?.data || [];
  } catch (error) {
    throw unwrapError(error);
  }
}

export async function getGroup(settings, id) {
  try {
    const res = await apiClient(settings).get(
      `/push-notification/admin/group/${id}`
    );
    return res.data?.data || null;
  } catch (error) {
    throw unwrapError(error);
  }
}

export async function getGroupMembers(settings, id) {
  try {
    const res = await apiClient(settings).get(
      `/push-notification/admin/group/${id}/members`
    );
    return res.data?.data?.users || [];
  } catch (error) {
    throw unwrapError(error);
  }
}

export async function createGroup(settings, groupName) {
  try {
    const res = await apiClient(settings).post(
      "/push-notification/admin/group",
      { groupName }
    );
    return res.data;
  } catch (error) {
    throw unwrapError(error);
  }
}

export async function renameGroup(settings, id, name) {
  try {
    const res = await apiClient(settings).put(
      `/push-notification/admin/group/${id}`,
      { name }
    );
    return res.data;
  } catch (error) {
    throw unwrapError(error);
  }
}

export async function syncGroup(settings, type) {
  try {
    const res = await apiClient(settings).post(
      `/push-notification/admin/groups/sync/${type}`
    );
    return res.data;
  } catch (error) {
    throw unwrapError(error);
  }
}

export async function syncAllGroups(settings) {
  try {
    const res = await apiClient(settings).post(
      "/push-notification/admin/groups/sync-all"
    );
    return res.data;
  } catch (error) {
    throw unwrapError(error);
  }
}

// payload: { title, groupId, userIds }
export async function addGroupUsers(settings, payload) {
  try {
    const res = await apiClient(settings).post(
      "/push-notification/admin/groups/add-users",
      payload
    );
    return res.data;
  } catch (error) {
    throw unwrapError(error);
  }
}

// --- App lead tracker (user picker) -----------------------------------------

function buildLeadTrackerParams(pageNo = 1, limit = 10, filters = {}) {
  const params = new URLSearchParams();
  params.append("currentPage", pageNo);
  params.append("perPage", limit);
  if (filters.type) params.append("type", filters.type);
  if (filters.search) params.append("search", filters.search);
  if (filters.gender) params.append("gender", filters.gender);
  if (filters.minIncome !== undefined && filters.minIncome !== null)
    params.append("minIncome", filters.minIncome);
  if (filters.maxIncome !== undefined && filters.maxIncome !== null)
    params.append("maxIncome", filters.maxIncome);
  if (filters.fromDate) params.append("fromDate", filters.fromDate);
  if (filters.toDate) params.append("toDate", filters.toDate);
  if (filters.stage) params.append("stage", filters.stage);
  if (filters.mode) params.append("mode", filters.mode);
  return params.toString();
}

export async function getAppLeadTracker(settings, pageNo = 1, limit = 10, filters = {}) {
  try {
    const res = await apiClient(settings).get(
      `/leads/admin/app-lead-tracker?${buildLeadTrackerParams(
        pageNo,
        limit,
        filters
      )}`
    );
    return {
      rows: res.data?.data?.rows || [],
      total: res.data?.data?.pagination?.total || 0,
    };
  } catch (error) {
    throw unwrapError(error);
  }
}
