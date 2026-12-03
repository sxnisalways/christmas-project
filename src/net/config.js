// Backend configuration for Phase 4 (Supabase Publishable/Anon key ONLY).
// Never place a `service_role` or secret key in client-side code.
// Deployments may also set `window.CW_BACKEND = { url, anonKey }` before main.js.

export const BACKEND_CONFIG = {
  url: 'https://mmwiftggfqrnpehnwdeb.supabase.co',
  anonKey: 'sb_publishable_ZV_iKEuZ2--AUt--mUFmeg_RMTZpeSv',
};

export function resolveBackendConfig(override = null) {
  const fromWindow = typeof window !== 'undefined' && window.CW_BACKEND && typeof window.CW_BACKEND === 'object'
    ? window.CW_BACKEND
    : null;
  const src = override || fromWindow || BACKEND_CONFIG;
  const url = typeof src.url === 'string' ? src.url.trim().replace(/\/+$/, '') : '';
  const anonKey = typeof src.anonKey === 'string' ? src.anonKey.trim() : '';
  return { url, anonKey };
}

export function isBackendConfigured(override = null) {
  const { url, anonKey } = resolveBackendConfig(override);
  return Boolean(url && anonKey && /^https?:\/\//.test(url));
}
