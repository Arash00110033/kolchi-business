/*
=========================================================
API CLIENT
=========================================================

Responsibility:
- Centralize HTTP requests
- Handle JSON responses
- Handle API errors
- Provide common HTTP methods
- Support authenticated requests

=========================================================
*/

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "http://127.0.0.1:9000/api/v1";

/*
=========================================================
REQUEST
=========================================================
*/

let refreshPromise = null;

async function refreshAccessToken() {
  if (typeof window === "undefined") return null;

  const accessKey = "kolchi-access-token";
  const refreshKey = "kolchi-refresh-token";
  const refresh = localStorage.getItem(refreshKey);

  if (!refresh) {
    localStorage.removeItem(accessKey);
    return null;
  }

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/auth/refresh/`, {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ refresh }),
        });

        const data = await response.json().catch(() => null);
        if (!response.ok || !data?.access) {
          localStorage.removeItem(accessKey);
          localStorage.removeItem(refreshKey);
          return null;
        }

        localStorage.setItem(accessKey, data.access);
        if (data.refresh) localStorage.setItem(refreshKey, data.refresh);
        return data.access;
      } catch (_) {
        return null;
      }
    })().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}
async function request(endpoint, options = {}) {
  const {
    method = "GET",
    body,
    headers = {},
    params,
    retryAuth = true,
    ...rest
  } = options;

  const requestHeaders = {
    Accept: "application/json",
    ...headers,
  };

  if (body !== undefined) {
    if (!(typeof FormData !== "undefined" && body instanceof FormData)) {
    requestHeaders["Content-Type"] = "application/json";
    }
  }

  const query = new URLSearchParams();

  if (params && typeof params === "object") {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        query.set(key, String(value));
      }
    });
  }

  const requestUrl = query.toString()
    ? `${API_BASE_URL}${endpoint}?${query.toString()}`
    : `${API_BASE_URL}${endpoint}`;

  const response = await fetch(requestUrl, {
    method,
    headers: requestHeaders,
    body: body === undefined ? undefined : (typeof FormData !== "undefined" && body instanceof FormData ? body : JSON.stringify(body)),
    ...rest,
  });

  let data = null;

  const contentType = response.headers.get("content-type");

  if (contentType && contentType.includes("application/json")) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    const authHeader = requestHeaders.Authorization || requestHeaders.authorization;
    const isAuthEndpoint = /^\/auth\/(login|register|refresh|logout)\/?$/.test(endpoint);

    if (
      response.status === 401 &&
      retryAuth &&
      !isAuthEndpoint &&
      typeof authHeader === "string" &&
      authHeader.startsWith("Bearer ")
    ) {
      const newToken = await refreshAccessToken();

      if (newToken) {
        return request(endpoint, {
          ...options,
          headers: {
            ...headers,
            Authorization: `Bearer ${newToken}`,
          },
          retryAuth: false,
        });
      }

      localStorage.removeItem("kolchi-access-token");
    }

    const error = new Error(
      typeof data === "string"
        ? data
        : data?.detail || "خطایی در ارتباط با سرور رخ داد."
    );

    error.status = response.status;
    error.data = data;

    throw error;
  }

  return data;
}

/*
=========================================================
HTTP METHODS
=========================================================
*/

export async function get(endpoint, options = {}) {
  return request(endpoint, {
    ...options,
    method: "GET",
  });
}

export async function post(endpoint, body, options = {}) {
  return request(endpoint, {
    ...options,
    method: "POST",
    body,
  });
}

export async function put(endpoint, body, options = {}) {
  return request(endpoint, {
    ...options,
    method: "PUT",
    body,
  });
}

export async function patch(endpoint, body, options = {}) {
  return request(endpoint, {
    ...options,
    method: "PATCH",
    body,
  });
}

export async function del(endpoint, options = {}) {
  return request(endpoint, {
    ...options,
    method: "DELETE",
  });
}

/*
=========================================================
AUTHENTICATED REQUEST
=========================================================
*/

export function withAuth(token, options = {}) {
  return {
    ...options,
    headers: {
      ...options.headers,
      Authorization: `Bearer ${token}`,
    },
  };
}

/*
=========================================================
DEFAULT API CLIENT
=========================================================
*/

const apiClient = {
  request,
  get,
  post,
  put,
  patch,
  delete: del,
  withAuth,
};

export default apiClient;
