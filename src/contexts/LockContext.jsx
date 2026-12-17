import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Delete, Fingerprint, Lock } from 'lucide-react'
import { useAuth } from './AuthContext'
import { biometricRegistered, getLockMinutes, getLockState, lockEnabled, setLockState, setLockUid, unlockBiometric, verifyPin } from '../lib/appLock'

const LockContext = createContext(null)
export const useLock = () => useContext(LockContext)

function LockScreen({ onUnlock, onForgot }) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [fails, setFails] = useState(() => getLockState().fails)
  const [until, setUntil] = useState(() => getLockState().until)
  const [now, setNow] = useState(Date.now())
  const bio = biometricRegistered()
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t) }, [])
  const wait = Math.max(0, Math.ceil((until - now) / 1000))
  const submit = useCallback(async (p) => {
    if (wait > 0) return
    if (await verifyPin(p)) { setFails(0); setUntil(0); setLockState(0, 0); onUnlock(); return }
    const n = fails + 1
    setPin(''); setError('PIN সঠিক নয়।')
    if (n >= 5) {
      const nextUntil = Date.now() + 30000
      setUntil(nextUntil); setFails(0); setLockState(0, nextUntil)
      setError('অনেকবার ভুল। ৩০ সেকেন্ড অপেক্ষা করুন।')
    } else {
      setFails(n); setLockState(n, 0)
    }
  }, [fails, onUnlock, wait])
  const press = (d) => { if (wait > 0) return; setPin((p) => (p + d).slice(0, 8)); setError('') }
  const tryBio = async () => { try { if (await unlockBiometric()) { setFails(0); setUntil(0); setLockState(0, 0); onUnlock() } } catch { setError('বায়োমেট্রিক যাচাই হয়নি।') } }
  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gray-50 p-6 dark:bg-gray-950" role="dialog" aria-label="অ্যাপ লক">
      <Lock className="mb-3 h-8 w-8 text-brand-600" />
      <h1 className="text-lg font-bold">অ্যাপ লক করা আছে</h1>
      <p className="mb-4 text-xs text-gray-500">{wait > 0 ? `${wait} সেকেন্ড অপেক্ষা করুন` : 'আপনার PIN দিন'}</p>
      <div className="mb-3 flex h-4 gap-2">{Array.from({ length: Math.max(4, pin.length) }, (_, i) => <span key={i} className={`h-3 w-3 rounded-full ${i < pin.length ? 'bg-brand-600' : 'bg-gray-300 dark:bg-gray-700'}`} />)}</div>
      <p className="mb-2 h-4 text-xs text-rose-500">{error}</p>
      <div className="grid w-64 grid-cols-3 gap-3">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => <button key={d} type="button" onClick={() => press(d)} className="card h-14 text-xl font-semibold active:scale-95">{d}</button>)}
        {bio ? <button type="button" onClick={tryBio} className="card flex h-14 items-center justify-center active:scale-95" aria-label="বায়োমেট্রিক"><Fingerprint className="h-6 w-6 text-brand-600" /></button> : <span />}
        <button type="button" onClick={() => press('0')} className="card h-14 text-xl font-semibold active:scale-95">0</button>
        <button type="button" onClick={() => setPin((p) => p.slice(0, -1))} className="card flex h-14 items-center justify-center active:scale-95" aria-label="মুছুন"><Delete className="h-5 w-5" /></button>
      </div>
      <button type="button" disabled={pin.length < 4 || wait > 0} onClick={() => submit(pin)} className="btn btn-primary mt-4 w-64">আনলক</button>
      <button type="button" onClick={onForgot} className="mt-4 text-xs text-gray-500 underline">PIN ভুলে গেছেন? লগআউট করুন</button>
    </div>
  )
}

export function LockProvider({ children }) {
  const { user, logout } = useAuth()
  const [locked, setLocked] = useState(false)
  const [enabled, setEnabled] = useState(false)
  const hiddenAt = useRef(0)
  const refresh = useCallback(() => {
    setLockUid(user?.uid || null)
    const on = !!user?.uid && lockEnabled()
    setEnabled(on)
    if (!on) setLocked(false)
  }, [user?.uid])
  useEffect(() => {
    setLockUid(user?.uid || null)
    const on = !!user?.uid && lockEnabled()
    setEnabled(on)
    setLocked(on)
  }, [user?.uid])
  useEffect(() => {
    const h = () => {
      if (!user?.uid || !lockEnabled()) return
      if (document.visibilityState === 'hidden') hiddenAt.current = Date.now()
      else if (hiddenAt.current && Date.now() - hiddenAt.current >= getLockMinutes() * 60000) setLocked(true)
    }
    document.addEventListener('visibilitychange', h)
    return () => document.removeEventListener('visibilitychange', h)
  }, [user?.uid])
  const value = useMemo(() => ({ enabled, locked, refresh, lockNow: () => setLocked(true), unlock: () => setLocked(false) }), [enabled, locked, refresh])
  return (
    <LockContext.Provider value={value}>
      {children}
      {user && enabled && locked && <LockScreen onUnlock={() => setLocked(false)} onForgot={async () => { await logout(); setLocked(false) }} />}
    </LockContext.Provider>
  )
}
