import { useState } from 'react'
import { Edit3, Trash2 } from 'lucide-react'
import { Row, RowGroup, Toggle, ErrorBox } from '../ui/Form'
import CustomSelect from '../ui/CustomSelect'
import Modal, { ConfirmModal } from '../ui/Modal'
import { Empty, ErrorState, Section } from '../ui/Feedback'
import { notify } from '../ui/toastApi'
import { api, errMsg } from '../../services/api'
import { invalidate, useQuery } from '../../lib/query'
import { useAccountOptions, categoryOptions } from '../../hooks/useData'
import { PAYMENT_METHODS } from '../../constants/categories'
import { PERIODS } from '../../utils/dates'
import { ResetButton, Select, useSection } from './common'

const SECTION_LABEL = { personal: 'ব্যক্তিগত', kitab: 'হিসাব কিতাব', group: 'গ্রুপ', account: 'অ্যাকাউন্ট', payment: 'পেমেন্ট', general: 'সাধারণ' }
function CustomValues() {
  const q = useQuery(['cv', 'all'], () => api.get('/categories'))
  const [edit, setEdit] = useState(null)
  const [name, setName] = useState('')
  const [del, setDel] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const items = q.data?.items || []
  const save = async () => { setBusy(true); setError(''); try { await api.patch(`/categories/${edit._id}`, { name }); invalidate('cv'); notify.success('নাম পরিবর্তন হয়েছে (আগের লেনদেনের নাম অপরিবর্তিত)'); setEdit(null) } catch (e) { setError(errMsg(e)) } finally { setBusy(false) } }
  const remove = async () => { setBusy(true); try { await api.del(`/categories/${del._id}`); invalidate('cv'); notify.success('মুছে ফেলা হয়েছে'); setDel(null) } catch (e) { notify.error(errMsg(e)); setDel(null) } finally { setBusy(false) } }
  return (
    <Section title="আমার যোগ করা মান (অন্যান্য থেকে)">
      {q.error && !q.data ? <ErrorState error={q.error} onRetry={q.refetch} /> : items.length === 0 ? <Empty text="এখনো কোনো কাস্টম মান যোগ করা হয়নি। যেকোনো ড্রপডাউনে 'অন্যান্য' বেছে নতুন মান যোগ করতে পারবেন।" /> : (
        <RowGroup>{items.map((c) => <Row key={c._id} title={c.name} desc={`${SECTION_LABEL[c.section] || c.section} • ${c.fieldKey}`}><span className="flex gap-3"><button type="button" aria-label="নাম পরিবর্তন" onClick={() => { setEdit(c); setName(c.name); setError('') }}><Edit3 className="h-4 w-4" /></button><button type="button" aria-label="মুছুন" className="text-gray-400 hover:text-rose-600" onClick={() => setDel(c)}><Trash2 className="h-4 w-4" /></button></span></Row>)}</RowGroup>
      )}
      {edit && <Modal title="নাম পরিবর্তন" onClose={busy ? undefined : () => setEdit(null)}><ErrorBox>{error}</ErrorBox><input className="input mb-3" maxLength={50} value={name} onChange={(e) => setName(e.target.value)} /><button type="button" className="btn btn-primary w-full" disabled={busy || !name.trim()} onClick={save}>সংরক্ষণ করুন</button></Modal>}
      {del && <ConfirmModal title="মান মুছবেন?" message={`"${del.name}" মুছে ফেলা হবে। এটি কোনো রেকর্ডে ব্যবহৃত হলে মুছা যাবে না।`} danger confirmText="মুছুন" busy={busy} onClose={() => setDel(null)} onConfirm={remove} />}
    </Section>
  )
}

export default function Financial() {
  const [f, set] = useSection('financial')
  const acc = useAccountOptions()
  return (
    <div className="space-y-3">
      <RowGroup>
        <Row title="ডিফল্ট অ্যাকাউন্ট"><Select><CustomSelect value={f.defaultAccountId} clearable allLabel="স্বয়ংক্রিয়" placeholder="স্বয়ংক্রিয়" options={acc.options} onChange={(v) => set('defaultAccountId', v)} title="ডিফল্ট অ্যাকাউন্ট" /></Select></Row>
        <Row title="ডিফল্ট খরচের ক্যাটাগরি"><Select><CustomSelect value={f.defaultCategoryExpense} clearable allLabel="কোনোটি নয়" placeholder="কোনোটি নয়" options={categoryOptions('expense')} onChange={(v) => set('defaultCategoryExpense', v)} title="খরচের ক্যাটাগরি" /></Select></Row>
        <Row title="ডিফল্ট আয়ের ক্যাটাগরি"><Select><CustomSelect value={f.defaultCategoryIncome} clearable allLabel="কোনোটি নয়" placeholder="কোনোটি নয়" options={categoryOptions('income')} onChange={(v) => set('defaultCategoryIncome', v)} title="আয়ের ক্যাটাগরি" /></Select></Row>
        <Row title="ডিফল্ট পেমেন্ট মাধ্যম"><Select><CustomSelect value={f.defaultPaymentMethod} options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))} onChange={(v) => set('defaultPaymentMethod', v)} title="পেমেন্ট মাধ্যম" /></Select></Row>
        <Row title="লেনদেন তালিকার ডিফল্ট রেঞ্জ"><Select><CustomSelect value={f.defaultRange} options={PERIODS.filter(([k]) => k !== 'custom').map(([v, l]) => ({ value: v, label: l }))} onChange={(v) => set('defaultRange', v)} title="ডিফল্ট রেঞ্জ" /></Select></Row>
        <Row title="খরচ সংরক্ষণের আগে নিশ্চিতকরণ"><Toggle checked={f.confirmExpense} onChange={(v) => set('confirmExpense', v)} label="খরচ নিশ্চিতকরণ" /></Row>
        <Row title="ফর্মে নোট ফিল্ড দেখান"><Toggle checked={f.showNote} onChange={(v) => set('showNote', v)} label="নোট" /></Row>
        <Row title="ফর্মে রসিদ আপলোড দেখান"><Toggle checked={f.showReceipt} onChange={(v) => set('showReceipt', v)} label="রসিদ" /></Row>
        <Row title="দশমিক সংখ্যা"><Select><CustomSelect value={String(f.decimals)} options={['0', '1', '2', '3'].map((v) => ({ value: v, label: v }))} onChange={(v) => set('decimals', Number(v))} title="দশমিক" /></Select></Row>
        <Row title="ব্যালেন্স লুকিয়ে রাখুন" desc="হোমের ব্যালেন্স ••••"><Toggle checked={f.hideBalance} onChange={(v) => set('hideBalance', v)} label="ব্যালেন্স লুকান" /></Row>
      </RowGroup>
      <ResetButton section="financial" />
      <CustomValues />
    </div>
  )
}
