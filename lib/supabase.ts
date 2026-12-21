import { createClient } from "@supabase/supabase-js";

// Only the PUBLIC anon key belongs here. Data is protected by Row Level
// Security in supabase/schema.sql. NEVER put the service_role key in this app:
// it is shipped to every browser.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(url && anonKey);

// ---------- "Remember me" ----------
// Remember on  -> session kept in localStorage (stays signed in after closing the browser)
// Remember off -> session kept in sessionStorage (signed out when the browser/tab closes)
const REMEMBER_KEY = "mypay.remember";
const LAST_LOGIN_KEY = "mypay.lastLogin";
const isBrowser = typeof window !== "undefined";

export function getRemember(): boolean {
  return !isBrowser || localStorage.getItem(REMEMBER_KEY) !== "0";
}

export function setRemember(on: boolean, loginId?: string) {
  if (!isBrowser) return;
  localStorage.setItem(REMEMBER_KEY, on ? "1" : "0");
  // Only the login name is remembered, never the password
  if (on && loginId) localStorage.setItem(LAST_LOGIN_KEY, loginId.trim().slice(0, 64));
  else localStorage.removeItem(LAST_LOGIN_KEY);
}

export function getLastLogin(): string {
  return isBrowser ? (localStorage.getItem(LAST_LOGIN_KEY) ?? "") : "";
}

const authStorage = {
  getItem: (k: string) => (isBrowser ? (localStorage.getItem(k) ?? sessionStorage.getItem(k)) : null),
  setItem: (k: string, v: string) => {
    if (!isBrowser) return;
    const keep = getRemember() ? localStorage : sessionStorage;
    const drop = keep === localStorage ? sessionStorage : localStorage;
    keep.setItem(k, v);
    drop.removeItem(k);
  },
  removeItem: (k: string) => {
    if (!isBrowser) return;
    localStorage.removeItem(k);
    sessionStorage.removeItem(k);
  },
};

export const supabase = createClient(
  url || "http://localhost:54321",
  anonKey || "missing-anon-key",
  { auth: { persistSession: true, autoRefreshToken: true, storage: authStorage } },
);

/** Login names are mapped to an e-mail, because Supabase needs an e-mail (phone login needs an SMS provider). */
export const LOGIN_EMAIL_DOMAIN =
  process.env.NEXT_PUBLIC_LOGIN_EMAIL_DOMAIN || "mypay.local";

/** Allowed username: English letters, digits, dot, dash, underscore (e-mail safe). */
export const USERNAME_RE = /^[a-z0-9._-]{2,40}$/;

/**
 * Login name -> Supabase e-mail.
 *  "namsom"            -> namsom@mypay.local
 *  "020 1234 5678"     -> 02012345678@mypay.local   (old phone-number accounts still work)
 *  "someone@mail.com"  -> used as is
 * Returns null when the name has characters that cannot be part of an e-mail.
 */
export function loginIdToEmail(input: string): string | null {
  const v = input.trim().toLowerCase();
  if (v.includes("@")) return v;
  if (/^[\d\s+-]+$/.test(v)) return `${v.replace(/\D/g, "")}@${LOGIN_EMAIL_DOMAIN}`;
  return USERNAME_RE.test(v) ? `${v}@${LOGIN_EMAIL_DOMAIN}` : null;
}

/** Short error code for the UI, e.g. "(42501)". Details go to the console only. */
export function errCode(e: unknown): string {
  const code = (e as { code?: string; statusCode?: string } | null)?.code ??
    (e as { statusCode?: string } | null)?.statusCode;
  return code ? `(${String(code).slice(0, 12)})` : "";
}
