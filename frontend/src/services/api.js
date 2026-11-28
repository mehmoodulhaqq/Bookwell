import { isSupabaseConfigured, supabase } from "./supabase";

const configuredBase = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
export const API_BASE_URL = configuredBase.replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, { status = 0, data = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export async function apiRequest(path, options = {}) {
  const route = String(path || "");
  const url = API_BASE_URL + (route.startsWith("/") ? route : "/" + route);
  const headers = new Headers(options.headers || {});
  headers.set("Accept", "application/json");

  if (isSupabaseConfigured && !headers.has("Authorization")) {
    try {
      const { data } = await supabase.auth.getSession();
      if (data.session?.access_token) {
        headers.set("Authorization", "Bearer " + data.session.access_token);
      }
    } catch {
      // Public catalogue requests can still proceed if local session lookup fails.
    }
  }

  let body = options.body;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  if (body !== undefined && body !== null && !isFormData && typeof body !== "string") {
    headers.set("Content-Type", headers.get("Content-Type") || "application/json");
    body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
      body,
      credentials: options.credentials || "include",
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new ApiError("Unable to reach the Bookwell server. Check your connection and try again.");
  }

  if (response.status === 204) return null;

  const text = await response.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); }
    catch { data = text; }
  }

  if (!response.ok) {
    const message = data && typeof data === "object"
      ? data.message || data.error
      : typeof data === "string" ? data : "";
    throw new ApiError(message || "Request failed with status " + response.status + ".", {
      status: response.status,
      data,
    });
  }

  return data;
}

export const api = {
  request: apiRequest,
  get(path, options = {}) {
    return apiRequest(path, { ...options, method: "GET" });
  },
  post(path, body, options = {}) {
    return apiRequest(path, { ...options, method: "POST", body });
  },
  put(path, body, options = {}) {
    return apiRequest(path, { ...options, method: "PUT", body });
  },
  patch(path, body, options = {}) {
    return apiRequest(path, { ...options, method: "PATCH", body });
  },
  delete(path, options = {}) {
    return apiRequest(path, { ...options, method: "DELETE" });
  },
};

export default api;
