import { useState } from 'react'
import { Row, RowGroup } from '../ui/Form'
import CustomSelect from '../ui/CustomSelect'
import Modal from '../ui/Modal'
import { ErrorBox, Field } from '../ui/Form'
import { useApp } from '../../contexts/AppContext'
import { useT } from '../../hooks/useT'
import { ResetButton, Select, useSection } from './common'

const CUR = { BDT: '৳', SAR: 'SAR', USD: '$' }
const ZONES = ['Asia/Dhaka', 'Asia/Riyadh', 'Asia/Dubai', 'Asia/Kolkata', 'Asia/Karachi', 'Europe/London', 'America/New_York', 'UTC']
export default function Region() {
  const t = useT()
  const { update } = useApp()
  const [r, set] = useSection('region')
  const [custom, setCustom] = useState(false)
  const [c, setC] = useState({ code: '', symbol: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const known = Object.keys(CUR).includes(r.currency)
  const saveCustom = async (e) => {
    e.preventDefault()
    if (!/^[A-Za-z]{3}$/.test(c.code)) return setError('মুদ্রার কোড ৩টি ইংরেজি অক্ষর হতে হবে (যেমন AED)।')
    if (!c.symbol.trim() || c.symbol.length > 6) return setError('চিহ্ন লিখুন (সর্বোচ্চ ৬ অক্ষর)।')
    setBusy(true)
    try { if (await update({ region: { currency: c.code.toUpperCase(), currencySymbol: c.symbol.trim() } })) setCustom(false) } finally { setBusy(false) }
  }
  return (
    <div className="space-y-3">
      <RowGroup>
        <Row title={t('language')} desc="নেভিগেশন, শিরোনাম ও সেটিংস অনুবাদ হয়; বাকি অংশ বাংলায় থাকে"><Select><CustomSelect value={r.language} onChange={(v) => set('language', v)} title={t('language')} options={[{ value: 'bn', label: 'বাংলা' }, { value: 'en', label: 'English' }, { value: 'ar', label: 'العربية' }]} /></Select></Row>
        <Row title={t('currency')} desc="শুধু দেখানোর জন্য; সংরক্ষিত টাকার পরিমাণ রূপান্তর হয় না"><Select><CustomSelect value={known ? r.currency : '__custom'} title={t('currency')} onChange={(v) => { if (v === '__custom') setCustom(true); else update({ region: { currency: v, currencySymbol: CUR[v] } }) }} options={[{ value: 'BDT', label: 'BDT ৳' }, { value: 'SAR', label: 'SAR (রিয়াল)' }, { value: 'USD', label: 'USD $' }, { value: '__custom', label: known ? 'কাস্টম মুদ্রা…' : `${r.currency} ${r.currencySymbol}` }]} /></Select></Row>
        <Row title="সংখ্যার ধরন"><Select><CustomSelect value={r.numberFormat} onChange={(v) => set('numberFormat', v)} title="সংখ্যার ধরন" options={[{ value: 'bn', label: 'বাংলা (১২৩)' }, { value: 'en', label: 'English (123)' }]} /></Select></Row>
        <Row title="তারিখের ফরম্যাট"><Select><CustomSelect value={r.dateFormat} onChange={(v) => set('dateFormat', v)} title="তারিখের ফরম্যাট" options={['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'].map((v) => ({ value: v, label: v }))} /></Select></Row>
        <Row title="সময়ের ফরম্যাট"><Select><CustomSelect value={r.timeFormat} onChange={(v) => set('timeFormat', v)} title="সময়ের ফরম্যাট" options={[{ value: '12h', label: '১২ ঘণ্টা (AM/PM)' }, { value: '24h', label: '২৪ ঘণ্টা' }]} /></Select></Row>
        <Row title="সপ্তাহ শুরু"><Select><CustomSelect value={String(r.firstDayOfWeek)} onChange={(v) => set('firstDayOfWeek', Number(v))} title="সপ্তাহ শুরু" options={[{ value: '6', label: 'শনিবার' }, { value: '0', label: 'রবিবার' }, { value: '1', label: 'সোমবার' }]} /></Select></Row>
        <Row title="টাইম জোন" desc="শুধু তৈরির সময় দেখাতে ব্যবহৃত হয়"><Select><CustomSelect value={r.timeZone} onChange={(v) => set('timeZone', v)} title="টাইম জোন" options={ZONES.map((z) => ({ value: z, label: z }))} /></Select></Row>
      </RowGroup>
      <ResetButton section="region" />
      {custom && (
        <Modal title="কাস্টম মুদ্রা" onClose={busy ? undefined : () => { setCustom(false); setError('') }}>
          <form onSubmit={saveCustom} noValidate><ErrorBox>{error}</ErrorBox>
            <Field label="কোড (৩ অক্ষর)"><input className="input uppercase" maxLength={3} value={c.code} onChange={(e) => setC({ ...c, code: e.target.value })} placeholder="AED" /></Field>
            <Field label="চিহ্ন"><input className="input" maxLength={6} value={c.symbol} onChange={(e) => setC({ ...c, symbol: e.target.value })} placeholder="د.إ" /></Field>
            <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? "সংরক্ষণ হচ্ছে…" : "সংরক্ষণ করুন"}</button></form>
        </Modal>
      )}
    </div>
  )
}
