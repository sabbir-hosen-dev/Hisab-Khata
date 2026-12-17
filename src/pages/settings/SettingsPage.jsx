import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Bell, ChevronLeft, ChevronRight, Database, Info, LifeBuoy, Palette, Search, ShieldCheck, SlidersHorizontal, User, Users, Wallet, Globe, LayoutDashboard, BookOpen, LogOut } from 'lucide-react'
import { ConfirmModal } from '../../components/ui/Modal'
import CustomSelect from '../../components/ui/CustomSelect'
import { Row, RowGroup, Toggle } from '../../components/ui/Form'
import { Section } from '../../components/ui/Feedback'
import Profile from '../../components/settings/Profile'
import Appearance from '../../components/settings/Appearance'
import Region from '../../components/settings/Region'
import DashboardPrefs from '../../components/settings/DashboardPrefs'
import Financial from '../../components/settings/Financial'
import Notifications from '../../components/settings/Notifications'
import { GroupPrefs, KitabPrefs } from '../../components/settings/GroupKitabPrefs'
import Security from '../../components/settings/Security'
import DataBackup from '../../components/settings/DataBackup'
import Help, { About } from '../../components/settings/Help'
import { useApp } from '../../contexts/AppContext'
import { useAuth } from '../../contexts/AuthContext'
import { useLock } from '../../contexts/LockContext'
import { useT } from '../../hooks/useT'
import { fmtDate } from '../../utils/dates'

const SECTIONS = [
  { id: 'profile', key: 's_profile', icon: User, view: Profile, words: 'নাম ছবি ফোন ইমেইল পাসওয়ার্ড অ্যাকাউন্ট ডিলিট profile password email' },
  { id: 'appearance', key: 's_appearance', icon: Palette, view: Appearance, words: 'থিম ডার্ক লাইট রঙ ফন্ট অ্যানিমেশন spacing dark theme accent' },
  { id: 'region', key: 's_region', icon: Globe, view: Region, words: 'ভাষা মুদ্রা তারিখ সময় সংখ্যা টাইম জোন language currency BDT SAR USD' },
  { id: 'dashboard', key: 's_dashboard', icon: LayoutDashboard, view: DashboardPrefs, words: 'ড্যাশবোর্ড হোম সেকশন সাজানো dashboard' },
  { id: 'financial', key: 's_financial', icon: Wallet, view: Financial, words: 'ডিফল্ট অ্যাকাউন্ট ক্যাটাগরি পেমেন্ট দশমিক কাস্টম অন্যান্য balance hide' },
  { id: 'notifications', key: 's_notifications', icon: Bell, view: Notifications, words: 'নোটিফিকেশন রিমাইন্ডার বাজেট সতর্কতা browser reminder' },
  { id: 'groups', key: 's_groups', icon: Users, view: GroupPrefs, words: 'গ্রুপ সদস্য ব্যালেন্স group' },
  { id: 'kitab', key: 's_kitab', icon: BookOpen, view: KitabPrefs, words: 'হিসাব কিতাব খাতা kitab ledger' },
  { id: 'security', key: 's_security', icon: ShieldCheck, view: Security, words: 'নিরাপত্তা PIN লক বায়োমেট্রিক ডিভাইস সেশন গোপনীয়তা security lock' },
  { id: 'data', key: 's_data', icon: Database, view: DataBackup, words: 'ব্যাকআপ রিস্টোর এক্সপোর্ট সিঙ্ক স্টোরেজ ক্যাশ কার্যকলাপ backup export sync' },
  { id: 'help', key: 's_help', icon: LifeBuoy, view: Help, words: 'সাহায্য প্রশ্ন মতামত সমস্যা গোপনীয়তা নীতি help feedback' },
  { id: 'about', key: 's_about', icon: Info, view: About, words: 'সংস্করণ about version' },
]
const KEY_SECTION = { appearance: 'appearance', region: 'region', dashboard: 'dashboard', financial: 'financial', notifications: 'notifications', reminders: 'notifications', groupPrefs: 'groups', kitab: 'kitab', sync: 'data', backup: 'data' }

export default function SettingsPage() {
  const t = useT()
  const { settings, update, recent } = useApp()
  const { logout, emailVerified } = useAuth()
  const lock = useLock()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const id = params.get('section')
  const cur = SECTIONS.find((s) => s.id === id)

  const results = useMemo(() => { const s = q.trim().toLowerCase(); return s ? SECTIONS.filter((x) => `${t(x.key)} ${x.words}`.toLowerCase().includes(s)) : [] }, [q, t])
  const recentSections = useMemo(() => { const seen = []; [...recent].reverse().forEach((r) => { const sec = KEY_SECTION[String(r.key).split('.')[0]]; if (sec && !seen.some((x) => x.sec === sec)) seen.push({ sec, at: r.at }) }); return seen.slice(0, 3) }, [recent])
  const tips = []
  if (!emailVerified) tips.push(['profile', 'ইমেইল যাচাই করুন'])
  if (!lock.enabled) tips.push(['security', 'অ্যাপ লক (PIN) চালু করুন'])
  if (!settings.backup.lastBackupAt || Date.now() - new Date(settings.backup.lastBackupAt).getTime() > 30 * 86400000) tips.push(['data', 'ডেটার ব্যাকআপ নিন'])
  if (!settings.reminders.length) tips.push(['notifications', 'একটি রিমাইন্ডার সেট করুন'])

  if (cur) {
    const View = cur.view
    return (
      <div className="mx-auto max-w-xl space-y-3">
        <button type="button" onClick={() => setParams({})} className="inline-flex items-center text-xs text-gray-500"><ChevronLeft className="h-4 w-4 rtl:rotate-180" />{t('settings')}</button>
        <h2 className="text-lg font-bold">{t(cur.key)}</h2>
        <View />
      </div>
    )
  }
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h2 className="text-lg font-bold">{t('settingsTitle')}</h2>
      <div className="relative"><Search className="absolute start-3.5 top-3 h-4 w-4 text-gray-400" /><input className="input ps-10" placeholder={t('searchSettings')} value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {q.trim() ? (
        results.length === 0 ? <p className="card p-6 text-center text-sm text-gray-500">কিছু পাওয়া যায়নি।</p> : <RowGroup>{results.map((s) => <Row key={s.id} icon={s.icon} title={t(s.key)} onClick={() => setParams({ section: s.id })}><ChevronRight className="h-4 w-4 text-gray-400 rtl:rotate-180" /></Row>)}</RowGroup>
      ) : (
        <>
          <Section title={t('quickSettings')}>
            <RowGroup>
              <Row title={t('theme')}><div className="w-40"><CustomSelect value={settings.appearance.theme} title={t('theme')} onChange={(v) => update({ appearance: { theme: v } }, { silent: true })} options={[{ value: 'light', label: t('light') }, { value: 'dark', label: t('dark') }, { value: 'system', label: t('system') }]} /></div></Row>
              <Row title={t('language')}><div className="w-40"><CustomSelect value={settings.region.language} title={t('language')} onChange={(v) => update({ region: { language: v } }, { silent: true })} options={[{ value: 'bn', label: 'বাংলা' }, { value: 'en', label: 'English' }, { value: 'ar', label: 'العربية' }]} /></div></Row>
              <Row title={t('hideBalance')}><Toggle checked={settings.financial.hideBalance} onChange={(v) => update({ financial: { hideBalance: v } }, { silent: true })} label={t('hideBalance')} /></Row>
              <Row title="নোটিফিকেশন"><Toggle checked={settings.notifications.enabled} onChange={(v) => update({ notifications: { enabled: v } }, { silent: true })} label="নোটিফিকেশন" /></Row>
            </RowGroup>
          </Section>
          {tips.length > 0 && <Section title={t('recommended')}><RowGroup>{tips.map(([sec, text]) => <Row key={text} icon={SlidersHorizontal} title={text} onClick={() => setParams({ section: sec })}><ChevronRight className="h-4 w-4 text-gray-400 rtl:rotate-180" /></Row>)}</RowGroup></Section>}
          {recentSections.length > 0 && <Section title={t('recentlyChanged')}><RowGroup>{recentSections.map(({ sec, at }) => { const s = SECTIONS.find((x) => x.id === sec); return <Row key={sec} icon={s.icon} title={t(s.key)} desc={fmtDate(String(at).slice(0, 10))} onClick={() => setParams({ section: sec })}><ChevronRight className="h-4 w-4 text-gray-400 rtl:rotate-180" /></Row> })}</RowGroup></Section>}
          <RowGroup>{SECTIONS.map((s) => <Row key={s.id} icon={s.icon} title={t(s.key)} onClick={() => setParams({ section: s.id })}><ChevronRight className="h-4 w-4 text-gray-400 rtl:rotate-180" /></Row>)}</RowGroup>
          <RowGroup><Row icon={LogOut} title={t('logout')} onClick={() => setConfirm(true)} /></RowGroup>
        </>
      )}
      {confirm && <ConfirmModal title={t('logoutQ')} message={t('logoutD')} confirmText={t('logoutConfirm')} danger busy={busy} onClose={() => setConfirm(false)} onConfirm={async () => { setBusy(true); await logout() }} />}
    </div>
  )
}
