import { API_BASE_URL, UPLOAD_BASE_URL } from "@/lib/api-config";
import { clearAuthData, refreshAccessToken, getAuthToken } from "@/lib/auth-utils";

let redirectScheduled = false;
let refreshInflight: Promise<string | null> | null = null;
/** The cookie signs in. Only a browser that blocks it needs the key of this tab. */
let keyNeeded = false;

function loginPathForCurrentApp(): string {
  return "/signin";
}

function shouldIgnoreUrlForSessionExpiry(urlString: string): boolean {
  try {
    const u = urlString.includes("://") ? new URL(urlString) : new URL(urlString, API_BASE_URL);
    const p = u.pathname;
    return (
      p === "/api/auth/login" ||
      p === "/api/auth/register" ||
      p === "/api/auth/logout" ||
      p === "/api/auth/refresh" ||
      p === "/api/auth/me" ||
      /\/api\/streams\/[^/]+\/join$/.test(p)
    );
  } catch {
    return false;
  }
}

/** Here a 401 is about the password or the renewal itself. */
const SIGN_IN_OUT = /\/api\/auth\/(login|register|logout|refresh)\b/;

function isOurApiUrl(urlString: string): boolean {
  if (!urlString) return false;
  try {
    if (urlString.startsWith(API_BASE_URL)) return true;
    const u = urlString.includes("://") ? new URL(urlString) : new URL(urlString, window.location.origin);
    return u.pathname.startsWith("/api/");
  } catch {
    return urlString.includes("/api/");
  }
}

function readBearerFromHeaders(h: Headers): string | null {
  const v = h.get("Authorization") || h.get("authorization");
  if (typeof v !== "string" || !v.startsWith("Bearer ")) return null;
  const raw = v.slice(7).trim();
  if (!raw || raw === "null" || raw === "undefined") return null;
  if (raw.split(".").length !== 3) return null;
  return raw;
}

/** True only for a real JWT Bearer — not "Bearer null" / empty. */
function extractBearerJwt(input: RequestInfo | URL, init?: RequestInit): string | null {
  if (typeof input === "object" && input instanceof Request) {
    const merged = new Headers(input.headers);
    if (init?.headers) {
      const extra = new Headers(init.headers as HeadersInit);
      extra.forEach((value, key) => merged.set(key, value));
    }
    return readBearerFromHeaders(merged);
  }
  return readBearerFromHeaders(new Headers(init?.headers as HeadersInit | undefined));
}

function resolveUrlString(input: RequestInfo | URL): string {
  if (typeof input === "string") {
    return input.startsWith("http") ? input : `${API_BASE_URL}${input.startsWith("/") ? "" : "/"}${input}`;
  }
  if (input instanceof URL) return input.href;
  if (typeof input === "object" && input instanceof Request) return input.url;
  return "";
}

function silentLogoutRedirect(): void {
  if (redirectScheduled) return;
  redirectScheduled = true;
  clearAuthData();
  window.location.replace(loginPathForCurrentApp());
}

function invalidTokenMessage(text: string): boolean {
  const t = text.toLowerCase();
  return t.includes("invalid token") || t.includes("tokenexpirederror") || t.includes("jwt expired");
}

/** One refresh for everybody who asks at the same time: the refresh cookie can be used once. */
export async function tryRefreshOnce(): Promise<string | null> {
  if (!refreshInflight) {
    refreshInflight = refreshAccessToken(API_BASE_URL).finally(() => {
      refreshInflight = null;
    });
  }
  return refreshInflight;
}

/**
 * The key for a file that goes straight to the server, or null: then it goes the way of all other calls.
 * It travels with the key alone, never with cookies: a cookie of somebody who used this computer before
 * can still lie at that address. After a reload there is no key, so it is renewed BEFORE the file is sent.
 */
export async function keyForDirectUpload(): Promise<string | null> {
  if (UPLOAD_BASE_URL === API_BASE_URL) return null;
  return getAuthToken() ?? tryRefreshOnce();
}

/**
 * Normalize outbound API fetches:
 * - always credentials:include for our API (httpOnly cookies)
 * - strip Bearer null / garbage
 * - the cookie signs in, the memory JWT only where the cookie is blocked. A read then has no
 *   special header: with one, the browser first asks the API for permission, a second trip.
 * - on real JWT 401: refresh once, then logout
 */
export function installAuthFetchInterceptor(): void {
  if (typeof window === "undefined") return;
  const w = window as Window & { __aslilearnAuthFetchPatched?: boolean };
  if (w.__aslilearnAuthFetchPatched) return;
  w.__aslilearnAuthFetchPatched = true;

  const nativeFetch = window.fetch.bind(window);

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = resolveUrlString(input);
    const apiCall = isOurApiUrl(url);

    let headers = new Headers(
      init?.headers || (input instanceof Request ? input.headers : undefined),
    );

    // Remove broken Authorization: Bearer null from legacy call sites
    const rawAuth = headers.get("Authorization") || headers.get("authorization");
    if (rawAuth) {
      const jwt = readBearerFromHeaders(headers);
      if (!jwt) {
        headers.delete("Authorization");
        headers.delete("authorization");
      }
    }

    const memoryToken = getAuthToken();
    if (apiCall) {
      const own = readBearerFromHeaders(headers);
      if (keyNeeded && memoryToken && !own) headers.set("Authorization", `Bearer ${memoryToken}`);
      if (!keyNeeded && own === memoryToken) headers.delete("Authorization");
      const method = (init?.method || (input instanceof Request ? input.method : "GET")).toUpperCase();
      if (method === "GET" || method === "HEAD") headers.delete("Content-Type"); // nothing is sent along
    }

    const uploadKey = init?.body instanceof FormData && url.startsWith(API_BASE_URL) ? await keyForDirectUpload() : null;
    if (uploadKey) {
      headers.set("Authorization", `Bearer ${uploadKey}`);
      input = UPLOAD_BASE_URL + url.slice(API_BASE_URL.length);
    }

    // Avoid duplicating body/method quirks when input is Request
    const send = () => {
      const outboundInit: RequestInit = { ...init, headers, credentials: uploadKey ? "omit" : apiCall ? "include" : init?.credentials };
      return input instanceof Request ? nativeFetch(new Request(input, outboundInit)) : nativeFetch(input, outboundInit);
    };
    let response = await send();

    if (apiCall && response.status === 401 && memoryToken && !headers.has("Authorization") && !SIGN_IN_OUT.test(url)) {
      headers.set("Authorization", `Bearer ${memoryToken}`);
      response = await send();
      if (response.status === 401) headers.delete("Authorization");
      else keyNeeded = true;
    }

    if (shouldIgnoreUrlForSessionExpiry(url) || !apiCall) {
      return response;
    }

    // Cookie-only or Bearer sessions: refresh once on 401, then retry.
    if (response.status === 401) {
      const next = await tryRefreshOnce();
      if (next) {
        if (headers.has("Authorization")) headers.set("Authorization", `Bearer ${next}`); // else the renewed cookie does it
        return send();
      }
      // Only force logout when we believed we had a session (Bearer or session flag).
      const hadBearer = !!readBearerFromHeaders(headers) || !!getAuthToken();
      if (hadBearer || sessionStorage.getItem("aslilearn_session") === "1") {
        silentLogoutRedirect();
      }
      return response;
    }

    if (response.status === 400) {
      const text = await response.clone().text().catch(() => "");
      if (invalidTokenMessage(text)) {
        silentLogoutRedirect();
      }
    }

    return response;
  };
}
