export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

let refreshPromise = null;

async function parseResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  return isJson ? response.json() : null;
}

async function rawFetch(path, options = {}) {
  const response = await fetch(path, {
    credentials: "include",
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {}),
    },
  });
  const payload = await parseResponse(response);
  return { response, payload };
}

function shouldAttemptRefresh(path, response, payload) {
  if (response.status !== 401) return false;
  if (path.startsWith("/api/auth/")) return false;
  const code = payload?.error?.code;
  return code === "TOKEN_EXPIRED" || code === "UNAUTHENTICATED";
}

export async function refreshSessionOnce() {
  if (!refreshPromise) {
    refreshPromise = rawFetch("/api/auth/refresh", { method: "POST" })
      .then(({ response }) => response.ok)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function apiFetch(path, options = {}, { allowRefresh = true } = {}) {
  let { response, payload } = await rawFetch(path, options);

  if (allowRefresh && shouldAttemptRefresh(path, response, payload)) {
    const refreshed = await refreshSessionOnce();
    if (refreshed) {
      ({ response, payload } = await rawFetch(path, options));
    }
  }

  if (!response.ok) {
    const code = payload?.error?.code || "REQUEST_FAILED";
    const message = payload?.error?.message || `Request failed (${response.status})`;
    throw new ApiError(response.status, code, message);
  }

  return payload;
}
