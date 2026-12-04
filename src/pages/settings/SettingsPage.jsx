import { useState } from 'react'
import { LogOut, Moon, Sun } from 'lucide-react'
import { authMessage, useAuth } from '../../contexts/AuthContext'
import { useTheme } from '../../contexts/ThemeContext'
import Avatar from '../../components/ui/Avatar'
import ImagePicker from '../../components/ui/ImagePicker'
import { ConfirmModal } from '../../components/ui/Modal'
import { ErrorBox, Field } from '../../components/ui/Form'
import { Section } from '../../components/ui/Feedback'
import { useToast } from '../../components/ui/Toast'
import { CURRENCIES } from '../../constants/categories'

const Toggle = ({ label, checked, onChange }) => (
  <label className="flex cursor-pointer items-center justify-between py-2.5 text-sm"><span>{label}</span><input type="checkbox" className="h-5 w-5 accent-emerald-600" checked={checked} onChange={(e) => onChange(e.target.checked)} /></label>
)
export default function SettingsPage() {
  const { profile, user, logout, updateMyProfile, updatePrefs, changePassword, hasPassword } = useAuth()
  const { theme, toggleTheme, hideBalance, toggleHideBalance } = useTheme()
  const toast = useToast()
  const [name, setName] = useState(profile.fullName || '')
  const [photo, setPhoto] = useState(profile.photoURL || '')
  const [busy, setBusy] = useState(false)
  const [pw, setPw] = useState({ old: '', next: '' })
  const [pwError, setPwError] = useState('')
  const [confirm, setConfirm] = useState(false)
  const prefs = { budget: true, savings: true, group: true, ...(profile.notificationPrefs || {}) }
  const saveProfile = async (e) => {
    e.preventDefault()
    if (name.trim().length < 2) return toast.error('নাম কমপক্ষে ২ অক্ষর হতে হবে।')
    setBusy(true)
    try { await updateMyProfile({ fullName: name.trim(), photoURL: photo }); toast.success('প্রোফাইল আপডেট হয়েছে') } catch (err) { toast.error(authMessage(err)) } finally { setBusy(false) }
  }
  const savePref = async (patch, msg = 'সংরক্ষিত হয়েছে') => { try { await updatePrefs(patch); toast.success(msg) } catch (err) { toast.error(authMessage(err)) } }
  const savePw = async (e) => {
    e.preventDefault(); setPwError('')
    if (pw.next.length < 6) return setPwError('নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষর হতে হবে।')
    setBusy(true)
    try { await changePassword(pw.old, pw.next); setPw({ old: '', next: '' }); toast.success('পাসওয়ার্ড পরিবর্তন হয়েছে') } catch (err) { setPwError(authMessage(err)) } finally { setBusy(false) }
  }
  return (
    <div className="mx-auto max-w-xl space-y-2">
      <h2 className="mb-2 text-lg font-bold">সেটিংস ও প্রোফাইল</h2>
      <Section title="প্রোফাইল">
        <form onSubmit={saveProfile} className="card p-4" noValidate>
          <div className="mb-3 flex items-center gap-3"><Avatar src={photo} name={name} size="lg" /><div className="min-w-0"><p className="truncate text-sm font-bold">{profile.fullName}</p><p className="truncate text-xs text-gray-500">{profile.email}</p></div></div>
          <Field label="পূর্ণ নাম"><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <ImagePicker round value={photo} onChange={setPhoto} label="প্রোফাইল ছবি" />
          <button type="submit" disabled={busy} className="btn btn-primary w-full">প্রোফাইল সংরক্ষণ করুন</button>
        </form>
      </Section>
      <Section title="পছন্দ">
        <div className="card divide-y divide-gray-100 px-4 dark:divide-gray-800">
          <button type="button" onClick={() => { toggleTheme(); updatePrefs({ preferredTheme: theme === 'dark' ? 'light' : 'dark' }).catch(() => {}) }} className="flex w-full items-center justify-between py-2.5 text-sm"><span>থিম ({theme === 'dark' ? 'ডার্ক' : 'লাইট'})</span>{theme === 'dark' ? <Sun className="h-5 w-5 text-amber-400" /> : <Moon className="h-5 w-5 text-gray-500" />}</button>
          <Toggle label="ব্যালেন্স লুকিয়ে রাখুন" checked={hideBalance} onChange={toggleHideBalance} />
          <div className="flex items-center justify-between py-2.5 text-sm"><span>মুদ্রা</span>
            <select className="input !w-32 !py-1.5" value={profile.preferredCurrency || 'BDT'} onChange={(e) => savePref({ preferredCurrency: e.target.value }, 'মুদ্রা পরিবর্তন হয়েছে')}>{Object.keys(CURRENCIES).map((c) => <option key={c} value={c}>{c} {CURRENCIES[c]}</option>)}</select></div>
        </div>
      </Section>
      <Section title="নোটিফিকেশন পছন্দ">
        <div className="card divide-y divide-gray-100 px-4 dark:divide-gray-800">
          <Toggle label="বাজেট সতর্কতা" checked={prefs.budget} onChange={(v) => savePref({ notificationPrefs: { ...prefs, budget: v } })} />
          <Toggle label="সঞ্চয় লক্ষ্য" checked={prefs.savings} onChange={(v) => savePref({ notificationPrefs: { ...prefs, savings: v } })} />
          <Toggle label="গ্রুপ নোটিফিকেশন" checked={prefs.group} onChange={(v) => savePref({ notificationPrefs: { ...prefs, group: v } })} />
        </div>
      </Section>
      <Section title="নিরাপত্তা">
        {hasPassword ? (
          <form onSubmit={savePw} className="card p-4" noValidate><ErrorBox>{pwError}</ErrorBox>
            <Field label="বর্তমান পাসওয়ার্ড"><input type="password" autoComplete="current-password" className="input" value={pw.old} onChange={(e) => setPw({ ...pw, old: e.target.value })} /></Field>
            <Field label="নতুন পাসওয়ার্ড"><input type="password" autoComplete="new-password" className="input" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
            <button type="submit" disabled={busy || !pw.old} className="btn btn-ghost w-full">পাসওয়ার্ড পরিবর্তন</button></form>
        ) : <p className="card p-4 text-xs text-gray-500">আপনি Google অ্যাকাউন্ট দিয়ে সাইন ইন করেছেন; পাসওয়ার্ড Google থেকে পরিচালিত হয়।</p>}
      </Section>
      <Section title="গোপনীয়তা ও তথ্য">
        <div className="card space-y-1.5 p-4 text-xs text-gray-600 dark:text-gray-400">
          <p>• ব্যক্তিগত হিসাব শুধু আপনিই দেখতে পারেন।</p>
          <p>• গ্রুপের লেনদেন স্থায়ী; ভুল হলে Reversal/Edit Request ব্যবহার হয়।</p>
          <p>• রসিদের ছবি ImgBB-তে আপলোড হয়। পাসওয়ার্ড, ব্যাংক কার্ড বা NID-এর মতো সংবেদনশীল ছবি আপলোড করবেন না।</p>
          <p className="pt-1 text-gray-400">হিসাব খাতা v1.0 • {user.email}</p>
        </div>
      </Section>
      <button type="button" className="btn btn-danger w-full" onClick={() => setConfirm(true)}><LogOut className="h-4 w-4" />লগআউট</button>
      {confirm && <ConfirmModal title="লগআউট করবেন?" message="আবার প্রবেশ করতে লগইন করতে হবে।" confirmText="লগআউট" danger onClose={() => setConfirm(false)} onConfirm={logout} />}
    </div>
  )
}
