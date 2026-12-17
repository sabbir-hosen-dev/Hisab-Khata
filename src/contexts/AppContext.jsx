import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from './AuthContext'
import { api, errMsg } from '../services/api'
import { notify } from '../components/ui/toastApi'
import { ACCENTS, DEFAULT_SETTINGS, customPalette, deepMerge } from '../constants/defaultSettings'
import { setDateConfig } from '../utils/dates'
import { setMoneyConfig } from '../utils/format'
import { setLang } from '../i18n'
import { invalidate } from '../lib/query'

const AppContext = createContext(null)
export const useApp = () => useContext(AppContext)
const uiKey = (uid) => (uid ? `hk_ui_${uid}` : 'hk_ui')
const readUi = (uid) => { try { return JSON.parse(localStorage.getItem(uiKey(uid)) || '{}') } catch { return {} } }
const deviceId = () => { try { let d = localStorage.getItem('hk_device'); if (!d) { d = `d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`; localStorage.setItem('hk_device', d) } return d } catch { return `d${Date.now().toString(36)}xxxxxxxx` } }

export function applyAppearance(s) {
  const root = document.documentElement
  const a = s?.appearance || DEFAULT_SETTINGS.appearance
  const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null
  const dark = a.theme === 'dark' || (a.theme === 'system' && !!mq?.matches)
  root.classList.toggle('dark', dark)
  const pal = a.accent === 'custom' ? customPalette(a.customAccent) : ACCENTS[a.accent] || ACCENTS.green
  Object.entries(pal).forEach(([k, v]) => root.style.setProperty(`--brand-${k}`, v))
  root.dataset.font = a.fontSize
  root.dataset.density = a.density
  root.classList.toggle('no-motion', a.reducedMotion || !a.animations)
  const r = s?.region || DEFAULT_SETTINGS.region
  root.lang = r.language
  root.dir = r.language === 'ar' ? 'rtl' : 'ltr'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? `rgb(${ACCENTS.green[900]})` : `rgb(${pal[600]})`)
  setLang(r.language)
  setDateConfig({ dateFormat: r.dateFormat, timeFormat: r.timeFormat, timeZone: r.timeZone, firstDay: r.firstDayOfWeek, numberFormat: r.numberFormat })
  setMoneyConfig({ symbol: r.currencySymbol, currency: r.currency, decimals: s?.financial?.decimals ?? DEFAULT_SETTINGS.financial.decimals, numberFormat: r.numberFormat })
  return dark
}

export function AppProvider({ children }) {
  const { user } = useAuth()
  const [settings, setSettings] = useState(() => { const ui = readUi(null); return deepMerge(DEFAULT_SETTINGS, { appearance: ui.appearance, region: ui.region }) })
  const [profile, setProfile] = useState(null)
  const [recent, setRecent] = useState([])
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(null)
  const [resolvedTheme, setResolved] = useState('light')
  const ref = useRef(settings)
  ref.current = settings
  const updateSeq = useRef(0)

  const boot = useCallback(async () => {
    setError(null)
    try {
      const r = await api.get('/me')
      const merged = deepMerge(DEFAULT_SETTINGS, r.settings)
      applyAppearance(merged)
      setProfile(r.user); setSettings(merged); setRecent(r.recent || [])
      setReady(true)
      api.post('/me/session', { deviceId: deviceId(), label: String(navigator.userAgent || '').slice(0, 190), platform: String(navigator.platform || '').slice(0, 50) }).catch(() => {})
    } catch (e) { setError(e) }
  }, [])
  useEffect(() => {
    if (user) boot()
    else {
      setProfile(null); setRecent([]); setSettings(DEFAULT_SETTINGS); setReady(false); setError(null)
    }
  }, [user, boot])

  useEffect(() => { // apply + cache appearance (device cache only; the database is the source of truth)
    setResolved(applyAppearance(settings) ? 'dark' : 'light')
    if (user?.uid) {
      try { localStorage.setItem(uiKey(user.uid), JSON.stringify({ appearance: settings.appearance, region: settings.region })) } catch { /* storage unavailable */ }
    }
    if ((settings?.appearance?.theme ?? 'light') !== 'system' || !window.matchMedia) return undefined
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const h = () => setResolved(applyAppearance(ref.current) ? 'dark' : 'light')
    mq.addEventListener?.('change', h)
    return () => mq.removeEventListener?.('change', h)
  }, [settings, user?.uid])

  const update = useCallback(async (patch, { silent = false } = {}) => {
    const my = ++updateSeq.current
    const prev = ref.current
    const optimistic = deepMerge(prev, patch)
    applyAppearance(optimistic)
    setSettings(optimistic)
    try {
      const r = await api.put('/me/settings', patch)
      if (my === updateSeq.current) {
        const merged = deepMerge(DEFAULT_SETTINGS, r.settings)
        applyAppearance(merged)
        setSettings(merged); setRecent(r.recent || [])
      }
      if (!silent) notify.success('সেটিংস সংরক্ষিত হয়েছে')
      return true
    } catch (e) {
      if (my === updateSeq.current) {
        applyAppearance(prev)
        setSettings(prev)
      }
      notify.error(errMsg(e)); return false
    }
  }, [])
  const reset = useCallback(async (section) => {
    try {
      const r = await api.del('/me/settings', undefined, { section })
      const merged = deepMerge(DEFAULT_SETTINGS, r.settings)
      applyAppearance(merged)
      setSettings(merged); setRecent(r.recent || []); notify.success('ডিফল্টে ফিরিয়ে আনা হয়েছে'); invalidate('activity'); return true
    } catch (e) { notify.error(errMsg(e)); return false }
  }, [])
  const saveProfile = useCallback(async (patch) => { const r = await api.patch('/me', patch); setProfile(r.user); invalidate('activity'); return r.user }, [])

  const value = useMemo(() => ({ settings, profile, recent, ready, error, boot, update, reset, saveProfile, resolvedTheme }), [settings, profile, recent, ready, error, boot, update, reset, saveProfile, resolvedTheme])
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
