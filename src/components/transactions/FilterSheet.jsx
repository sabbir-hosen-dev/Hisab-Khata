import { useState } from 'react'
import Modal from '../ui/Modal'
import { Field } from '../ui/Form'
import CustomSelect from '../ui/CustomSelect'
import { useAccountOptions, categoryOptions } from '../../hooks/useData'
import { useCustomValues } from '../ui/SelectWithOther'
import { PAYMENT_METHODS } from '../../constants/categories'
import { PERIODS, periodRange } from '../../utils/dates'
import { parseAmount } from '../../utils/validators'

export const EMPTY_FILTERS = { period: 'month', from: '', to: '', type: '', accountId: '', category: '', paymentMethod: '', min: '', max: '' }
export const countActive = (f, def = EMPTY_FILTERS) => ['type', 'accountId', 'category', 'paymentMethod', 'min', 'max'].filter((k) => f[k] !== '' && f[k] !== undefined).length + (f.period !== def.period ? 1 : 0)
// Translates UI filters into API query parameters.
export function filtersToQuery(f) {
  const r = periodRange(f.period, { from: f.from, to: f.to })
  const pMin = f.min !== '' ? parseAmount(f.min, { allowZero: true }) : null
  const pMax = f.max !== '' ? parseAmount(f.max, { allowZero: true }) : null
  return { from: r.from || undefined, to: r.to || undefined, type: f.type || undefined, accountId: f.accountId || undefined, category: f.category || undefined, paymentMethod: f.paymentMethod || undefined, min: pMin?.ok ? pMin.value : undefined, max: pMax?.ok ? pMax.value : undefined }
}
// Unified filter sheet: fields = which controls to show. `extra(f, set)` renders additional (dashboard-only) controls.
export default function FilterSheet({ initial, defaults = EMPTY_FILTERS, fields = ['period', 'type', 'account', 'category', 'payment', 'amount'], extra, onApply, onClose }) {
  const [f, setF] = useState(initial)
  const acc = useAccountOptions(true)
  const cv = useCustomValues('personal')
  const set = (patch) => setF((p) => ({ ...p, ...patch }))
  const names = [...categoryOptions('expense'), ...categoryOptions('income')].map((o) => o.label)
  const catOpts = [...names, ...(cv.data?.items || []).map((c) => c.name)].filter((n, i, a) => a.indexOf(n) === i).map((n) => ({ value: n, label: n }))
  const show = (x) => fields.includes(x)
  const invalidRange = f.period === 'custom' && f.from && f.to && f.from > f.to
  const pMin = f.min !== '' ? parseAmount(f.min, { allowZero: true }) : null
  const pMax = f.max !== '' ? parseAmount(f.max, { allowZero: true }) : null
  const invalidAmount = (pMin && !pMin.ok) || (pMax && !pMax.ok) || (pMin?.ok && pMax?.ok && pMin.value > pMax.value)
  return (
    <Modal title="ফিল্টার" onClose={onClose} footer={<div className="grid grid-cols-2 gap-2"><button type="button" className="btn btn-ghost" onClick={() => setF({ ...defaults })}>রিসেট</button><button type="button" className="btn btn-primary" disabled={invalidRange || invalidAmount} onClick={() => { onApply(f); onClose() }}>প্রয়োগ করুন</button></div>}>
      {show('period') && (
        <>
          <Field label="তারিখ রেঞ্জ"><CustomSelect value={f.period} options={PERIODS.map(([v, l]) => ({ value: v, label: l }))} onChange={(v) => set({ period: v })} title="তারিখ রেঞ্জ" /></Field>
          {f.period === 'custom' && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="শুরু"><input type="date" className="input" value={f.from} max={f.to || undefined} onChange={(e) => set({ from: e.target.value })} /></Field>
              <Field label="শেষ"><input type="date" className="input" value={f.to} min={f.from || undefined} onChange={(e) => set({ to: e.target.value })} /></Field>
            </div>
          )}
          {invalidRange && <p className="-mt-2 mb-3 text-xs text-rose-500">শুরুর তারিখ শেষ তারিখের পরে হতে পারে না।</p>}
        </>
      )}
      {show('type') && <Field label="ধরন"><CustomSelect value={f.type} clearable allLabel="সব ধরন" placeholder="সব ধরন" options={[{ value: 'income', label: 'আয়' }, { value: 'expense', label: 'ব্যয়' }]} onChange={(v) => set({ type: v })} /></Field>}
      {show('account') && <Field label="অ্যাকাউন্ট"><CustomSelect value={f.accountId} clearable allLabel="সব অ্যাকাউন্ট" placeholder="সব অ্যাকাউন্ট" options={acc.options} onChange={(v) => set({ accountId: v })} /></Field>}
      {show('category') && <Field label="ক্যাটাগরি"><CustomSelect value={f.category} clearable allLabel="সব ক্যাটাগরি" placeholder="সব ক্যাটাগরি" options={catOpts} onChange={(v) => set({ category: v })} /></Field>}
      {show('payment') && <Field label="পেমেন্ট মাধ্যম"><CustomSelect value={f.paymentMethod} clearable allLabel="সব মাধ্যম" placeholder="সব মাধ্যম" options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))} onChange={(v) => set({ paymentMethod: v })} /></Field>}
      {show('amount') && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="সর্বনিম্ন টাকা"><input className="input" inputMode="decimal" value={f.min} onChange={(e) => set({ min: e.target.value.replace(/[^0-9.]/g, '') })} /></Field>
          <Field label="সর্বোচ্চ টাকা"><input className="input" inputMode="decimal" value={f.max} onChange={(e) => set({ max: e.target.value.replace(/[^0-9.]/g, '') })} /></Field>
        </div>
      )}
      {invalidAmount && <p className="-mt-2 mb-3 text-xs text-rose-500">সঠিক সর্বনিম্ন ও সর্বোচ্চ পরিমাণ দিন (সর্বনিম্ন ≤ সর্বোচ্চ)।</p>}
      {extra?.(f, set)}
    </Modal>
  )
}
