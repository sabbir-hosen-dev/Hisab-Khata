// Optional device-local app lock (PIN and/or device biometrics via WebAuthn). It protects the UI on THIS device only;
// it is not account security and nothing here is sent to the server. The PIN is stored only as a salted PBKDF2 hash.
let currentUid = 'anon'
export const setLockUid = (uid) => { currentUid = uid || 'anon' }
const keyFor = (name) => `hk_lock_${currentUid}_${name}`
const get = (name) => { try { return localStorage.getItem(keyFor(name)) } catch { return null } }
const set = (name, v) => { try { localStorage.setItem(keyFor(name), v) } catch { /* storage unavailable */ } }
const del = (name) => { try { localStorage.removeItem(keyFor(name)) } catch { /* storage unavailable */ } }
const NAMES = ['hash', 'salt', 'on', 'mins', 'cred', 'fails', 'until']

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)))
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
async function derive(pin, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, key, 256))
}
export const lockEnabled = () => get('on') === '1' && !!get('hash')
export async function setPin(pin) {
  if (!/^\d{4,8}$/.test(pin)) throw new Error('PIN ৪ থেকে ৮ সংখ্যার হতে হবে।')
  const salt = crypto.getRandomValues(new Uint8Array(16))
  set('salt', b64(salt)); set('hash', await derive(pin, salt)); set('on', '1')
}
export async function verifyPin(pin) {
  const salt = get('salt'); const hash = get('hash')
  if (!salt || !hash) return false
  return (await derive(pin, unb64(salt))) === hash
}
export function disableLock() { NAMES.forEach(del) }
export const getLockMinutes = () => Number(get('mins') ?? 1)
export const setLockMinutes = (m) => set('mins', String(m))
export const getLockState = () => ({ fails: Number(get('fails') || 0), until: Number(get('until') || 0) })
export const setLockState = (fails, until) => { set('fails', String(fails)); set('until', String(until)) }
export const biometricRegistered = () => !!get('cred')
export async function biometricAvailable() {
  try { return !!(window.PublicKeyCredential && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())) } catch { return false }
}
export async function registerBiometric(label) {
  const cred = await navigator.credentials.create({ publicKey: {
    challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: 'হিসাব খাতা' },
    user: { id: crypto.getRandomValues(new Uint8Array(16)), name: label || 'user', displayName: label || 'user' },
    pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
    authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' }, timeout: 60000,
  } })
  if (!cred) throw new Error('বায়োমেট্রিক চালু করা যায়নি।')
  set('cred', b64(cred.rawId))
}
export async function unlockBiometric() {
  const id = get('cred')
  if (!id) return false
  const r = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: 'public-key', id: unb64(id) }], userVerification: 'required', timeout: 60000 } })
  return !!r
}
export const removeBiometric = () => del('cred')
