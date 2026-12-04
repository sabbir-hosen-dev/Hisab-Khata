import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  EmailAuthProvider, GoogleAuthProvider, createUserWithEmailAndPassword, onAuthStateChanged, reauthenticateWithCredential,
  sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signInWithRedirect, signOut, updatePassword, updateProfile,
} from 'firebase/auth'
import { doc, getDoc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { auth, db, googleProvider } from '../config/firebase'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

const AUTH_ERRORS = {
  'auth/invalid-credential': 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।', 'auth/wrong-password': 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।', 'auth/user-not-found': 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।',
  'auth/email-already-in-use': 'এই ইমেইল ইতিমধ্যে ব্যবহৃত হয়েছে।', 'auth/weak-password': 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।', 'auth/invalid-email': 'সঠিক ইমেইল দিন।',
  'auth/network-request-failed': 'Network Error: ইন্টারনেট সংযোগ পরীক্ষা করুন।', 'auth/too-many-requests': 'অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।',
  'auth/popup-closed-by-user': 'সাইন ইন বাতিল করা হয়েছে।', 'auth/cancelled-popup-request': 'সাইন ইন বাতিল করা হয়েছে।', 'auth/requires-recent-login': 'নিরাপত্তার জন্য আবার লগইন করে চেষ্টা করুন।',
  'auth/unauthorized-domain': 'এই ডোমেইন Firebase Authorized Domains-এ যোগ করা নেই।',
}
export const authMessage = (e) => AUTH_ERRORS[e?.code] || e?.message || 'কিছু একটা ভুল হয়েছে।'

async function ensureProfile(u, fullNameOverride) {
  const ref = doc(db, 'users', u.uid)
  const snap = await getDoc(ref)
  if (!snap.exists()) {
    await setDoc(ref, {
      userId: u.uid, fullName: fullNameOverride || u.displayName || 'ব্যবহারকারী', email: (u.email || '').toLowerCase(), photoURL: u.photoURL || '',
      preferredTheme: 'light', preferredCurrency: 'BDT', notificationPrefs: { budget: true, savings: true, group: true },
      createdAt: serverTimestamp(), lastLogin: serverTimestamp(),
    })
  } else {
    await updateDoc(ref, { lastLogin: serverTimestamp() })
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => onAuthStateChanged(auth, async (u) => {
    if (u) { try { await ensureProfile(u) } catch { /* profile listener below reports problems */ } }
    setUser(u)
    if (!u) { setProfile(null); setLoading(false) }
  }), [])

  useEffect(() => {
    if (!user) return undefined
    return onSnapshot(doc(db, 'users', user.uid), (s) => { setProfile(s.exists() ? { id: s.id, ...s.data() } : null); setLoading(false) },
      () => { setProfile({ id: user.uid, fullName: user.displayName || 'ব্যবহারকারী', email: user.email || '', photoURL: user.photoURL || '' }); setLoading(false) })
  }, [user])

  const loginGoogle = useCallback(async () => {
    try { await signInWithPopup(auth, googleProvider) } catch (e) {
      if (e.code === 'auth/popup-blocked') { await signInWithRedirect(auth, googleProvider); return }
      throw e
    }
  }, [])
  const loginEmail = useCallback((email, pw) => signInWithEmailAndPassword(auth, email.trim(), pw), [])
  const register = useCallback(async (fullName, email, pw) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), pw)
    await updateProfile(cred.user, { displayName: fullName.trim() })
    await ensureProfile(cred.user, fullName.trim())
  }, [])
  const resetPassword = useCallback((email) => sendPasswordResetEmail(auth, email.trim()), [])
  const logout = useCallback(() => signOut(auth), [])
  const updateMyProfile = useCallback(async ({ fullName, photoURL }) => {
    const u = auth.currentUser
    await updateProfile(u, { displayName: fullName, photoURL: photoURL || null })
    await updateDoc(doc(db, 'users', u.uid), { fullName, photoURL: photoURL || '' })
  }, [])
  const updatePrefs = useCallback((patch) => updateDoc(doc(db, 'users', auth.currentUser.uid), patch), [])
  const changePassword = useCallback(async (oldPw, newPw) => {
    const u = auth.currentUser
    await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, oldPw))
    await updatePassword(u, newPw)
  }, [])
  const hasPassword = !!user?.providerData?.some((p) => p.providerId === 'password')
  const isGoogle = !!user?.providerData?.some((p) => p.providerId === GoogleAuthProvider.PROVIDER_ID)

  const value = useMemo(() => ({
    user, profile: profile ? { ...profile, userId: user?.uid } : null, loading, hasPassword, isGoogle,
    loginGoogle, loginEmail, register, resetPassword, logout, updateMyProfile, updatePrefs, changePassword,
  }), [user, profile, loading, hasPassword, isGoogle, loginGoogle, loginEmail, register, resetPassword, logout, updateMyProfile, updatePrefs, changePassword])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
