// API client for making requests to the backend
import API_BASE_URL from "lib/apiBase";
import {
  authResponseExpired,
  dispatchAuthExpired,
  shouldRefreshToken,
  tokenSecondsRemaining,
} from "lib/session";

let refreshPromise = null;

export const NETWORK_ERROR_MESSAGE =
  "Could not reach eduClub. Check your internet connection, then try again.";
// A school connection drops for a moment far more often than the server is
// down, so reads are retried before the learner is told anything.
const READ_RETRY_DELAYS_MS = [800, 2000];

// A host firewall's "are you human" page, a school network's filter page or a
// captive portal can come back as 200 with HTML in place of the API's JSON.
// Handed to a page as if it were the data, it broke screens with errors such as
// "m.filter is not a function" until a reload.
export const UNREADABLE_REPLY_MESSAGE =
  "eduClub's answer could not be read. Check your internet connection, then reload the page.";

// fetch() rejects only when no answer arrived at all: the connection dropped,
// a firewall stopped it, or the server was restarting. The browser's own text
// for that ("Failed to fetch") tells a learner nothing.
export async function fetchWithRetry(url, options, retryDelays = [], wait = defaultWait) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await fetch(url, options);
    } catch (error) {
      if (attempt >= retryDelays.length) {
        const networkError = new Error(NETWORK_ERROR_MESSAGE);
        networkError.network = true;
        networkError.cause = error;
        throw networkError;
      }
      await wait(retryDelays[attempt]);
    }
  }
}

function defaultWait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isJsonResponse(response) {
  return (response.headers.get("content-type") || "").includes("application/json");
}

// Marks a reply that claimed to be JSON but could not be parsed: one cut off
// part way, as happens when the host stops the server mid-answer under load.
const INVALID_JSON = Symbol("invalidJson");

async function parseApiResponse(response) {
  if (isJsonResponse(response)) {
    try {
      return await response.json();
    } catch (error) {
      return { error: "Server returned an invalid JSON response.", [INVALID_JSON]: true };
    }
  }

  const text = await response.text();
  return { error: text || response.statusText || "Request failed" };
}

class ApiClient {
  constructor() {
    this.baseUrl = API_BASE_URL;
  }

  getHeaders() {
    const token = localStorage.getItem("token");
    const headers = {
      "Content-Type": "application/json",
    };

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    return headers;
  }

  async parseResponse(response) {
    const payload = await parseApiResponse(response);

    if (!response.ok) {
      if (authResponseExpired(response.status, payload)) {
        dispatchAuthExpired();
        throw new Error("Your session has expired. Please sign in again, then retry.");
      }
      const error = new Error(payload.error || payload.message || "Request failed");
      error.status = response.status;
      error.payload = payload;
      throw error;
    }

    // Only "No Content" may succeed without JSON; anything else is not the API.
    // A reply that broke off part way is not data either: handed to a page as
    // { error } it crashed lists with "z.forEach is not a function".
    if ((response.status !== 204 && !isJsonResponse(response)) || payload?.[INVALID_JSON]) {
      const error = new Error(UNREADABLE_REPLY_MESSAGE);
      error.status = response.status;
      throw error;
    }

    return payload;
  }

  async refreshSessionIfNeeded(force = false) {
    const token = localStorage.getItem("token");
    if (!token) return null;

    const secondsRemaining = tokenSecondsRemaining(token);
    if (!force && secondsRemaining !== null && secondsRemaining > 0 && !shouldRefreshToken(token))
      return null;
    if (refreshPromise) return refreshPromise;

    refreshPromise = fetchWithRetry(`${this.baseUrl}/auth/refresh`, {
      method: "POST",
      headers: this.getHeaders(),
      credentials: "include",
    })
      .then((response) => this.parseResponse(response))
      .then((payload) => {
        if (payload?.token) localStorage.setItem("token", payload.token);
        if (payload?.user) localStorage.setItem("user", JSON.stringify(payload.user));
        return payload;
      })
      .finally(() => {
        refreshPromise = null;
      });

    return refreshPromise;
  }

  async request(method, endpoint, data) {
    if (endpoint !== "/auth/refresh") {
      await this.refreshSessionIfNeeded();
    }

    const options = {
      method,
      headers: this.getHeaders(),
      credentials: "include",
    };
    if (data !== undefined) {
      options.body = JSON.stringify(data);
    }

    // Only reads are repeated: a write that did arrive must not land twice.
    const response = await fetchWithRetry(
      `${this.baseUrl}${endpoint}`,
      options,
      method === "GET" ? READ_RETRY_DELAYS_MS : []
    );
    return this.parseResponse(response);
  }

  async get(endpoint) {
    return this.request("GET", endpoint);
  }

  /** A GET whose answer must be a list: anything else is an error, not data. */
  async getList(endpoint) {
    const payload = await this.get(endpoint);
    if (Array.isArray(payload)) return payload;
    const error = new Error(UNREADABLE_REPLY_MESSAGE);
    error.payload = payload;
    console.error(`Expected a list from ${endpoint}`, payload);
    throw error;
  }

  async download(endpoint) {
    await this.refreshSessionIfNeeded();
    const response = await fetchWithRetry(
      `${this.baseUrl}${endpoint}`,
      { method: "GET", headers: this.getHeaders(), credentials: "include" },
      READ_RETRY_DELAYS_MS
    );

    if (!response.ok) {
      return this.parseResponse(response);
    }

    const disposition = response.headers.get("content-disposition") || "";
    const filenameMatch = disposition.match(/filename="?([^";]+)"?/i);
    return {
      blob: await response.blob(),
      filename: filenameMatch?.[1] || "educlub-module.pdf",
    };
  }

  async post(endpoint, data) {
    return this.request("POST", endpoint, data);
  }

  async put(endpoint, data) {
    return this.request("PUT", endpoint, data);
  }

  async delete(endpoint) {
    return this.request("DELETE", endpoint);
  }
}

const apiClient = new ApiClient();

export { apiClient };
export { parseApiResponse };
export default apiClient;
