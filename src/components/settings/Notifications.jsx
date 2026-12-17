import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Field, Row, RowGroup, Toggle } from '../ui/Form'
import CustomSelect from '../ui/CustomSelect'
import Modal from '../ui/Modal'
import { Empty, Section } from '../ui/Feedback'
import { notify } from '../ui/toastApi'
import { useApp } from '../../contexts/AppContext'
import { REMINDER_TYPES, reminderLabel } from '../../constants/reminders'
import { digits } from '../../utils/dates'
import { newKey } from '../../utils/format'
import { ResetButton, Select, useSection } from './common'

const FLAGS = [['personal', 'ব্যক্তিগত'], ['budget', 'বাজেট সতর্কতা'], ['savings', 'সঞ্চয় লক্ষ্য'], ['debt', 'ধার-দেনা'], ['group', 'গ্রুপ কার্যকলাপ'], ['groupInvites', 'গ্রুপ/বন্ধুত্ব আমন্ত্রণ'], ['groupSettlement', 'Settlement'], ['kitab', 'হিসাব কিতাব'], ['backup', 'ব্যাকআপ']]
const DAYS = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি']

function ReminderForm({ onSave, onClose }) {
  const [r, setR] = useState({ type: 'dailyExpense', time: '21:00', frequency: 'daily', dayOfWeek: 6, dayOfMonth: 1, label: '' })
  return (
    <Modal title="নতুন রিমাইন্ডার" onClose={onClose}>
      <Field label="ধরন"><CustomSelect value={r.type} onChange={(v) => setR({ ...r, type: v })} title="ধরন" options={REMINDER_TYPES.map(([v, l]) => ({ value: v, label: l }))} /></Field>
      <Field label="সময়"><input type="time" className="input" value={r.time} onChange={(e) => setR({ ...r, time: e.target.value })} /></Field>
      <Field label="কতদিন পরপর"><CustomSelect value={r.frequency} onChange={(v) => setR({ ...r, frequency: v })} title="পুনরাবৃত্তি" options={[{ value: 'daily', label: 'প্রতিদিন' }, { value: 'weekly', label: 'সাপ্তাহিক' }, { value: 'monthly', label: 'মাসিক' }]} /></Field>
      {r.frequency === 'weekly' && <Field label="বার"><CustomSelect value={String(r.dayOfWeek)} onChange={(v) => setR({ ...r, dayOfWeek: Number(v) })} title="বার" options={DAYS.map((d, i) => ({ value: String(i), label: d }))} /></Field>}
      {r.frequency === 'monthly' && <Field label="মাসের তারিখ (১–২৮)"><input className="input" inputMode="numeric" value={r.dayOfMonth} onChange={(e) => setR({ ...r, dayOfMonth: Math.min(28, Math.max(1, Number(e.target.value.replace(/\D/g, '')) || 1)) })} /></Field>}
      <Field label="বার্তা (ঐচ্ছিক)"><input className="input" maxLength={80} value={r.label} onChange={(e) => setR({ ...r, label: e.target.value })} /></Field>
      <button type="button" className="btn btn-primary w-full" onClick={() => { const { dayOfWeek, dayOfMonth, ...rest } = r; onSave({ id: newKey('r'), enabled: true, ...rest, ...(r.frequency === 'weekly' ? { dayOfWeek } : {}), ...(r.frequency === 'monthly' ? { dayOfMonth } : {}) }) }}>যুক্ত করুন</button>
    </Modal>
  )
}

export default function Notifications() {
  const { settings, update } = useApp()
  const [n, set] = useSection('notifications')
  const [add, setAdd] = useState(false)
  const supported = typeof window !== 'undefined' && 'Notification' in window
  const perm = supported ? Notification.permission : 'unsupported'
  const reminders = settings.reminders
  const setBrowser = async (v) => {
    if (!v) return set('browser', false)
    if (!supported) return notify.error('এই ব্রাউজারে সমর্থিত নয়।')
    const p = perm === 'granted' ? 'granted' : await Notification.requestPermission()
    if (p === 'granted') set('browser', true); else notify.error('ব্রাউজারে নোটিফিকেশনের অনুমতি দেওয়া হয়নি।')
  }
  return (
    <div className="space-y-3">
      <RowGroup>
        <Row title="সব নোটিফিকেশন" desc="বন্ধ করলে অ্যাপে কোনো নোটিফিকেশন আসবে না"><Toggle checked={n.enabled} onChange={(v) => set('enabled', v)} label="সব নোটিফিকেশন" /></Row>
        {FLAGS.map(([k, l]) => <Row key={k} title={l}><Toggle checked={n.enabled && n[k]} disabled={!n.enabled} onChange={(v) => set(k, v)} label={l} /></Row>)}
        <Row title="ব্রাউজার নোটিফিকেশন" desc={!supported ? 'এই ডিভাইসে সমর্থিত নয়' : perm === 'denied' ? 'ব্রাউজার সেটিংসে অনুমতি বন্ধ করা আছে' : 'অ্যাপ খোলা থাকাকালীন রিমাইন্ডারে পপআপ'}><Toggle checked={n.browser && perm === 'granted'} disabled={!supported || perm === 'denied'} onChange={setBrowser} label="ব্রাউজার নোটিফিকেশন" /></Row>
      </RowGroup>
      <Section title="রিমাইন্ডার" action={<button type="button" className="btn btn-primary !px-3 !py-1.5 text-xs" onClick={() => setAdd(true)}><Plus className="h-4 w-4" />যুক্ত করুন</button>}>
        <p className="mb-2 text-[11px] text-gray-500">রিমাইন্ডার অ্যাপ খোলা থাকলে নির্ধারিত সময়ে নোটিফিকেশন তৈরি করে (আলাদা পুশ সার্ভার নেই)।</p>
        {reminders.length === 0 ? <Empty text="কোনো রিমাইন্ডার নেই।" /> : (
          <RowGroup>{reminders.map((r) => (
            <Row key={r.id} title={r.label || reminderLabel(r.type)} desc={`${reminderLabel(r.type)} • ${digits(r.time)} • ${r.frequency === 'daily' ? 'প্রতিদিন' : r.frequency === 'weekly' ? `প্রতি ${DAYS[r.dayOfWeek ?? 0]}বার` : `প্রতি মাসের ${digits(r.dayOfMonth ?? 1)} তারিখ`}`}>
              <span className="flex items-center gap-3"><Toggle checked={r.enabled} onChange={(v) => update({ reminders: reminders.map((x) => (x.id === r.id ? { ...x, enabled: v } : x)) }, { silent: true })} label="চালু" /><button type="button" aria-label="মুছুন" className="text-gray-400 hover:text-rose-600" onClick={() => update({ reminders: reminders.filter((x) => x.id !== r.id) }, { silent: true })}><Trash2 className="h-4 w-4" /></button></span>
            </Row>))}</RowGroup>
        )}
      </Section>
      <ResetButton section="notifications" />
      {add && <ReminderForm onClose={() => setAdd(false)} onSave={(r) => { update({ reminders: [...reminders, r] }); setAdd(false) }} />}
    </div>
  )
}
