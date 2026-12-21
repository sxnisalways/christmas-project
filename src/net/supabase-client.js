// Thin zero-dependency Supabase REST + Anonymous Auth + Storage client.
// Uses native `fetch` with strict timeouts so slow or offline networks never
// stall the village loop.

export const AUTH_KEY = 'cw.v1.auth';
const TIMEOUT_MS = 8000;

function readSession(store) {
  if (!store) return null;
  try {
    const raw = store.getItem(AUTH_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed.accessToken === 'string' && typeof parsed.userId === 'string') {
      return parsed;
    }
  } catch { /* ignore */ }
  return null;
}

function writeSession(store, session) {
  if (!store) return;
  try {
    if (!session) store.removeItem(AUTH_KEY);
    else store.setItem(AUTH_KEY, JSON.stringify(session));
  } catch { /* ignore */ }
}

async function fetchWithTimeout(url, options = {}, timeoutMs = TIMEOUT_MS) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    return await fetch(url, controller ? { ...options, signal: controller.signal } : options);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function createSupabaseClient({ url, anonKey, store = null }) {
  const baseUrl = url.replace(/\/+$/, '');
  let storageBackend = store;
  if (!storageBackend) {
    try {
      storageBackend = window.localStorage;
    } catch {
      storageBackend = null;
    }
  }

  let session = readSession(storageBackend);
  let inflightSession = null;

  function saveAuthResponse(data) {
    if (!data || !data.access_token || !data.user || !data.user.id) {
      throw new Error('Invalid Supabase auth response');
    }
    const expiresIn = Number(data.expires_in) || 3600;
    session = {
      v: 1,
      userId: data.user.id,
      accessToken: data.access_token,
      refreshToken: data.refresh_token || '',
      expiresAt: Math.floor(Date.now() / 1000) + expiresIn,
    };
    writeSession(storageBackend, session);
    return session;
  }

  function clearSession() {
    session = null;
    writeSession(storageBackend, null);
  }

  async function refreshSession(refreshToken = session && session.refreshToken) {
    if (!refreshToken) return null;
    const res = await fetchWithTimeout(`${baseUrl}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: {
        apikey: anonKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    if (!res.ok) return null;
    return saveAuthResponse(await res.json());
  }

  async function recoverSessionOn401(failedToken) {
    if (session && session.accessToken && session.accessToken !== failedToken) return session;
    if (inflightSession) return inflightSession;
    const prevRefresh = session && session.refreshToken ? session.refreshToken : '';
    clearSession();
    inflightSession = (async () => {
      if (prevRefresh) {
        try {
          const refreshed = await refreshSession(prevRefresh);
          if (refreshed) return refreshed;
        } catch { /* fall through to fresh anonymous sign-in */ }
      }
      return signInAnonymously();
    })().finally(() => {
      inflightSession = null;
    });
    return inflightSession;
  }

  async function signInAnonymously() {
    const res = await fetchWithTimeout(`${baseUrl}/auth/v1/signup`, {
      method: 'POST',
      headers: {
        apikey: anonKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });
    if (!res.ok) throw new Error(`Anonymous sign-in failed (${res.status})`);
    return saveAuthResponse(await res.json());
  }

  async function ensureSession() {
    const now = Math.floor(Date.now() / 1000);
    if (session && session.expiresAt - now > 90) return session;
    if (inflightSession) return inflightSession;
    inflightSession = (async () => {
      if (session && session.refreshToken) {
        try {
          const refreshed = await refreshSession();
          if (refreshed) return refreshed;
        } catch { /* fall through to fresh anonymous sign-in */ }
      }
      return signInAnonymously();
    })().finally(() => {
      inflightSession = null;
    });
    return inflightSession;
  }

  async function rest(path, { method = 'GET', body = null, headers = {}, auth = true, keepalive = false, _retried = false } = {}) {
    let token = anonKey;
    if (auth) {
      const s = await ensureSession();
      token = s.accessToken;
    }
    const reqHeaders = {
      apikey: anonKey,
      Authorization: `Bearer ${token}`,
      ...headers,
    };
    if (body !== null && !reqHeaders['Content-Type']) {
      reqHeaders['Content-Type'] = 'application/json';
    }
    const res = await fetchWithTimeout(`${baseUrl}/rest/v1/${path.replace(/^\/+/, '')}`, {
      method,
      headers: reqHeaders,
      body: body !== null && typeof body !== 'string' ? JSON.stringify(body) : body,
      keepalive,
    });
    if (res.status === 401 && auth && !_retried) {
      await recoverSessionOn401(token);
      return rest(path, { method, body, headers, auth, keepalive, _retried: true });
    }
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      const err = new Error(`REST ${method} ${path} failed (${res.status})${detail ? `: ${detail.slice(0, 200)}` : ''}`);
      err.status = res.status;
      err.detail = detail;
      throw err;
    }
    if (res.status === 204) return null;
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }

  function publicStorageUrl(bucket, objectPath) {
    return `${baseUrl}/storage/v1/object/public/${bucket}/${objectPath.replace(/^\/+/, '')}`;
  }

  async function uploadStorage(bucket, objectPath, blob, contentType = 'image/jpeg', _retried = false) {
    const s = await ensureSession();
    const cleanPath = objectPath.replace(/^\/+/, '');
    const res = await fetchWithTimeout(`${baseUrl}/storage/v1/object/${bucket}/${cleanPath}`, {
      method: 'POST',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${s.accessToken}`,
        'Content-Type': contentType,
        'x-upsert': 'true',
        'cache-control': '3600',
      },
      body: blob,
    });
    if (res.status === 401 && !_retried) {
      await recoverSessionOn401(s.accessToken);
      return uploadStorage(bucket, objectPath, blob, contentType, true);
    }
    if (!res.ok) {
      const err = new Error(`Storage upload failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return publicStorageUrl(bucket, cleanPath);
  }

  async function deleteStorage(bucket, objectPath, _retried = false) {
    const s = await ensureSession();
    const cleanPath = objectPath.replace(/^\/+/, '');
    const res = await fetchWithTimeout(`${baseUrl}/storage/v1/object/${bucket}/${cleanPath}`, {
      method: 'DELETE',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${s.accessToken}`,
      },
    });
    if (res.status === 401 && !_retried) {
      await recoverSessionOn401(s.accessToken);
      return deleteStorage(bucket, objectPath, true);
    }
    if (!res.ok && res.status !== 404) {
      const err = new Error(`Storage delete failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
  }

  return {
    get userId() { return session ? session.userId : null; },
    get hasSession() { return Boolean(session); },
    ensureSession,
    rest,
    publicStorageUrl,
    uploadStorage,
    deleteStorage,
  };
}
