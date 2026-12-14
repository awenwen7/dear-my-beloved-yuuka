const config = window.duoConfig || {};
export const host = (config.url || "").replace(/\/$/, "");
export const configured =
  /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(host) &&
  /^sb_publishable_[A-Za-z0-9_-]+$/.test(config.key);

export function createRequest(onUnauthorized) {
  async function request(path, { token, method = "GET", body, signal, binary } = {}) {
    const headers = { apikey: config.key };
    if (token) headers.Authorization = "Bearer " + token;
    if (body instanceof Blob) headers["Content-Type"] = body.type;
    else if (body) {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(body);
    }
    const result = await fetch(host + path, {
      headers,
      method,
      body,
      signal,
      cache: "no-store",
      credentials: "omit",
      redirect: "error",
    });
    if (!result.ok) {
      if (result.status === 401 && token) onUnauthorized(token);
      throw new Error("Request failed");
    }
    if (binary) return result.blob();
    if (method === "GET" || path.startsWith("/auth/v1/token")) return result.json();
  }
  return request;
}
