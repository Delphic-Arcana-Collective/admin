const STORAGE_KEY = "delphic_token";
/** Delphic gateway on server.delphic.studio (frp → public IP). Domains are not used for browser access. */
export const DELPHIC_GATEWAY_ORIGIN = "http://8.138.89.161:24080";
const DEFAULT_AUTH_ORIGIN = `${DELPHIC_GATEWAY_ORIGIN}/auth`;

function isLocalHost(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1";
}

/** Login UI origin (no trailing slash). */
export function authOrigin(): string {
  const fromEnv = process.env.NEXT_PUBLIC_AUTH_ORIGIN?.replace(/\/$/, "");
  if (fromEnv) return fromEnv;
  return DEFAULT_AUTH_ORIGIN;
}

export function storeFragmentToken(): void {
  const raw = window.location.hash.startsWith("#")
    ? window.location.hash.slice(1)
    : window.location.hash;
  if (!raw) return;
  const token = new URLSearchParams(raw).get("token");
  if (!token) return;
  localStorage.setItem(STORAGE_KEY, token);
  sessionStorage.removeItem(STORAGE_KEY);
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
}

function readCookie(): string | null {
  const prefix = `${STORAGE_KEY}=`;
  for (const part of document.cookie.split(";")) {
    const item = part.trim();
    if (item.startsWith(prefix)) return item.slice(prefix.length);
  }
  return null;
}

export function readToken(): string | null {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) return stored;
  const legacy = sessionStorage.getItem(STORAGE_KEY);
  if (legacy) {
    localStorage.setItem(STORAGE_KEY, legacy);
    sessionStorage.removeItem(STORAGE_KEY);
    return legacy;
  }
  const cookie = readCookie();
  if (!cookie) return null;
  localStorage.setItem(STORAGE_KEY, cookie);
  return cookie;
}

function decodeBase64Url(value: string): string {
  const pad = "=".repeat((4 - (value.length % 4)) % 4);
  const b64 = (value + pad).replace(/-/g, "+").replace(/_/g, "/");
  return atob(b64);
}

export function tokenExpired(token: string): boolean {
  const parts = token.split(".");
  if (parts.length !== 3) return true;
  try {
    const payload = JSON.parse(decodeBase64Url(parts[1])) as { exp?: unknown };
    return typeof payload.exp !== "number" || payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

export function clearSession(): void {
  localStorage.removeItem(STORAGE_KEY);
  sessionStorage.removeItem(STORAGE_KEY);
  const base = `${STORAGE_KEY}=; Path=/; Max-Age=0; SameSite=Lax`;
  document.cookie = base;
  if (typeof window !== "undefined" && !isLocalHost(window.location.hostname)) {
    document.cookie = `${base}; Domain=.delphic.studio; Secure`;
  }
}

export function redirectToAuth(): void {
  const page = window.location.origin + window.location.pathname + window.location.search;
  window.location.replace(`${authOrigin()}/?redirect=${encodeURIComponent(page)}`);
}

export function hasValidToken(): boolean {
  storeFragmentToken();
  const token = readToken();
  if (!token || tokenExpired(token)) {
    clearSession();
    return false;
  }
  return true;
}
