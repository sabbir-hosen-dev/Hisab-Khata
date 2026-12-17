import { auth } from '../config/firebase'

const BASE = String(import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '').replace(/\/api$/i, '')
export class ApiError extends Error {
  constructor(status, code, message, details) { super(message); this.status = status; this.code = code; this.details = details }
}
const qs = (q) => {
  if (!q) return ''
  const p = new URLSearchParams()
  Object.entries(q).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') p.append(k, String(v)) })
  const s = p.toString()
  return s ? `?${s}` : ''
}
async function getToken(force) {
  const u = auth?.currentUser
  if (!u) throw new ApiError(401, 'UNAUTHENTICATED', 'লগইন প্রয়োজন।')
  return u.getIdToken(force)
}
async function request(method, path, { body, query, retry = true, timeout = 25000 } = {}) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new ApiError(0, 'OFFLINE', 'ইন্টারনেট নেই। অনলাইন হয়ে আবার চেষ্টা করুন।')
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeout)
  let res
  try {
    res = await fetch(`${BASE}/api${path}${qs(query)}`, { method, signal: ctrl.signal, headers: { Authorization: `Bearer ${await getToken(false)}`, ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined })
  } catch (e) {
    if (e instanceof ApiError) throw e
    throw new ApiError(0, e.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK', e.name === 'AbortError' ? 'সার্ভার সাড়া দিচ্ছে না। আবার চেষ্টা করুন।' : 'সার্ভারে সংযোগ করা যায়নি।')
  } finally { clearTimeout(timer) }
  if (res.status === 401 && retry) {
    try { await getToken(true) } catch { /* handled below */ }
    return request(method, path, { body, query, retry: false, timeout })
  }
  let json = null
  try { json = await res.json() } catch { /* empty body */ }
  if (!res.ok) {
    const err = new ApiError(res.status, json?.error?.code || 'ERROR', json?.error?.message || 'কিছু একটা ভুল হয়েছে।', json?.error?.details)
    if (res.status === 401 || err.code === 'ACCOUNT_DISABLED') window.dispatchEvent(new CustomEvent('hk:auth-expired')) // 5xx/503 never signs the user out
    throw err
  }
  return json
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const isTransient = (e) => e instanceof ApiError && ((e.status === 0 && e.code !== 'OFFLINE') || [502, 503, 504].includes(e.status))
// Creates/refreshes the MongoDB profile for the signed-in Firebase user. Idempotent, so it is safe to retry
// (free hosts can take ~30-60s to wake up). Resolves only after the profile really exists.
async function syncProfile(body, attempts = 3) {
  let last
  for (let i = 0; i < attempts; i++) {
    try { return await request('POST', '/me/sync', { body: body ?? {}, timeout: 40000 }) } catch (e) {
      last = e
      if (!isTransient(e) || i === attempts - 1) throw e
      await sleep(1500 * (i + 1))
    }
  }
  throw last
}
export const api = {
  sync: syncProfile,
  get: (path, query) => request('GET', path, { query }),
  post: (path, body) => request('POST', path, { body: body ?? {} }),
  put: (path, body) => request('PUT', path, { body: body ?? {} }),
  patch: (path, body) => request('PATCH', path, { body: body ?? {} }),
  del: (path, body, query) => request('DELETE', path, { body, query }),
}
export const errMsg = (e) => (e instanceof ApiError ? e.message : e?.message || 'কিছু একটা ভুল হয়েছে।')
