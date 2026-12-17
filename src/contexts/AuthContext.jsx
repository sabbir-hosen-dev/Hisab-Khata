import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  EmailAuthProvider, GoogleAuthProvider, createUserWithEmailAndPassword, onAuthStateChanged, reauthenticateWithCredential, reauthenticateWithPopup,
  sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signInWithRedirect, signOut, updatePassword, updateProfile, verifyBeforeUpdateEmail,
} from 'firebase/auth'
import { auth, googleProvider } from '../config/firebase'
import { api, ApiError } from '../services/api'
import { clearQueryCache } from '../lib/query'
import { setLockUid } from '../lib/appLock'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

const AUTH_ERRORS = {
  'auth/invalid-credential': 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।', 'auth/wrong-password': 'পাসওয়ার্ড সঠিক নয়।', 'auth/user-not-found': 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।',
  'auth/email-already-in-use': 'এই ইমেইল ইতিমধ্যে ব্যবহৃত হয়েছে।', 'auth/weak-password': 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।', 'auth/invalid-email': 'সঠিক ইমেইল দিন।',
  'auth/network-request-failed': 'ইন্টারনেট সংযোগ পরীক্ষা করুন।', 'auth/too-many-requests': 'অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।',
  'auth/popup-closed-by-user': 'সাইন ইন বাতিল করা হয়েছে।', 'auth/cancelled-popup-request': 'সাইন ইন বাতিল করা হয়েছে।', 'auth/requires-recent-login': 'নিরাপত্তার জন্য আবার পাসওয়ার্ড দিয়ে নিশ্চিত করুন।',
  'auth/unauthorized-domain': 'এই ডোমেইন Firebase Authorized Domains-এ যোগ করা নেই।', 'auth/operation-not-allowed': 'এই সাইন ইন পদ্ধতি চালু নেই।', 'auth/user-disabled': 'এই অ্যাকাউন্ট নিষ্ক্রিয় করা হয়েছে।',
}
export const authMessage = (e) => AUTH_ERRORS[e?.code] || e?.message || 'কিছু একটা ভুল হয়েছে।'

function clearUserLocalCache() {
  try {
    localStorage.removeItem('hk_ui')
    localStorage.removeItem('hk_dash_collapsed')
  } catch { /* ignore */ }
}

// Auth state model: initializing -> unauthenticated | synchronizing -> authenticated | error
// A Firebase user is NOT treated as signed in to the app until the MongoDB profile sync has succeeded.
export function AuthProvider({ children }) {
  const [fbUser, setFbUser] = useState(null)
  const [status, setStatus] = useState('initializing')
  const [syncError, setSyncError] = useState(null)
  const [tick, setTick] = useState(0)
  const registeringRef = useRef(false)
  const lastUidRef = useRef(null)
  const syncRef = useRef({ uid: null, promise: null }) // one in-flight/finished sync per uid (no duplicate requests)
  const pendingNameRef = useRef(null) // signup name, kept so a retry after a failed first sync still stores it

  const ensureSynced = useCallback((u, fullName) => {
    if (syncRef.current.uid === u.uid && syncRef.current.promise) return syncRef.current.promise
    setStatus('synchronizing'); setSyncError(null)
    const promise = api.sync(fullName ? { fullName } : {}).then(() => {
      if (auth.currentUser?.uid !== u.uid) return // signed out / switched account while waiting
      pendingNameRef.current = null
      setFbUser(auth.currentUser); setStatus('authenticated')
    }).catch((e) => {
      if (syncRef.current.promise === promise) syncRef.current = { uid: null, promise: null } // allow retry
      if (auth.currentUser?.uid === u.uid) { setSyncError(e); setStatus('error') }
      throw e
    })
    syncRef.current = { uid: u.uid, promise }
    return promise
  }, [])

  useEffect(() => onAuthStateChanged(auth, (u) => {
    if (registeringRef.current && u) return // register() runs its own sync (it carries the full name)
    const nextUid = u?.uid || null
    if (lastUidRef.current && lastUidRef.current !== nextUid) {
      clearQueryCache()
      clearUserLocalCache()
    }
    lastUidRef.current = nextUid
    setLockUid(nextUid)
    if (!u) {
      syncRef.current = { uid: null, promise: null }; pendingNameRef.current = null
      setFbUser(null); setSyncError(null); setStatus('unauthenticated')
      return
    }
    ensureSynced(u).catch(() => {}) // failure is surfaced through status/syncError (retry screen)
  }), [ensureSynced])

  const logout = useCallback(async () => {
    clearQueryCache()
    clearUserLocalCache()
    setLockUid(null)
    await signOut(auth)
  }, [])
  useEffect(() => { // API reported an unrecoverable 401 (revoked / deleted account)
    const h = () => { logout().catch(() => {}) }
    window.addEventListener('hk:auth-expired', h)
    return () => window.removeEventListener('hk:auth-expired', h)
  }, [logout])

  const retrySync = useCallback(async () => {
    const u = auth.currentUser
    if (!u) return
    syncRef.current = { uid: null, promise: null }
    try { await ensureSynced(u, pendingNameRef.current || undefined) } catch { /* shown via status */ }
  }, [ensureSynced])

  const loginGoogle = useCallback(async () => {
    try {
      const cred = await signInWithPopup(auth, googleProvider)
      await ensureSynced(cred.user)
    } catch (e) {
      if (e.code === 'auth/popup-blocked') { await signInWithRedirect(auth, googleProvider); return }
      throw e
    }
  }, [ensureSynced])
  const loginEmail = useCallback(async (email, pw) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), pw)
    await ensureSynced(cred.user) // resolves only once the MongoDB profile exists (shares the listener's request)
  }, [ensureSynced])
  const register = useCallback(async (fullName, email, pw) => {
    const name = fullName.trim()
    registeringRef.current = true
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), pw) // throws -> nothing was created
      lastUidRef.current = cred.user.uid
      setLockUid(cred.user.uid)
      pendingNameRef.current = name
      try { await updateProfile(cred.user, { displayName: name }); await cred.user.getIdToken(true) } catch { /* the backend sync below stores the name too */ }
      try { await ensureSynced(cred.user, name) } catch (e) {
        // Firebase account exists but the profile is not ready: recoverable (retry screen), never reported as success.
        throw new ApiError(e?.status ?? 0, e?.code || 'SYNC_FAILED', `অ্যাকাউন্ট তৈরি হয়েছে, কিন্তু প্রোফাইল প্রস্তুত করা যায়নি। ${e?.message || ''} আবার চেষ্টা করুন।`.trim())
      }
    } finally {
      registeringRef.current = false
    }
  }, [ensureSynced])
  const resetPassword = useCallback((email) => sendPasswordResetEmail(auth, email.trim()), [])
  const reauthPassword = useCallback(async (pw) => { const u = auth.currentUser; await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, pw)); await u.getIdToken(true) }, [])
  const reauthGoogle = useCallback(async () => { await reauthenticateWithPopup(auth.currentUser, googleProvider); await auth.currentUser.getIdToken(true) }, [])
  const changePassword = useCallback(async (oldPw, newPw) => { await reauthPassword(oldPw); await updatePassword(auth.currentUser, newPw) }, [reauthPassword])
  const changeEmail = useCallback(async (pw, newEmail) => { await reauthPassword(pw); await verifyBeforeUpdateEmail(auth.currentUser, newEmail.trim()) }, [reauthPassword])
  const sendVerification = useCallback(() => sendEmailVerification(auth.currentUser), [])
  const reloadUser = useCallback(async () => { await auth.currentUser?.reload(); setTick((t) => t + 1) }, [])
  const user = status === 'authenticated' ? fbUser : null
  const loading = status === 'initializing'
  const providers = (user?.providerData || []).map((p) => p.providerId)
  const hasPassword = providers.includes('password')
  const isGoogle = providers.includes(GoogleAuthProvider.PROVIDER_ID)

  const value = useMemo(() => ({
    user, loading, status, syncError, retrySync, hasPassword, isGoogle, providers, tick,
    emailVerified: !!user?.emailVerified, createdAt: user?.metadata?.creationTime, lastSignIn: user?.metadata?.lastSignInTime,
    loginGoogle, loginEmail, register, resetPassword, logout, reauthPassword, reauthGoogle, changePassword, changeEmail, sendVerification, reloadUser,
  }), [user, loading, status, syncError, retrySync, hasPassword, isGoogle, providers, tick, loginGoogle, loginEmail, register, resetPassword, logout, reauthPassword, reauthGoogle, changePassword, changeEmail, sendVerification, reloadUser])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
