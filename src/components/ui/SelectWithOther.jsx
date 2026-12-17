import { useMemo, useState } from 'react'
import CustomSelect from './CustomSelect'
import Modal from './Modal'
import { ErrorBox } from './Form'
import { api, errMsg } from '../../services/api'
import { invalidate, useQuery } from '../../lib/query'
import { notify } from './toastApi'

export const OTHER = '__other__'
export const useCustomValues = (section, fieldKey) => useQuery(['cv', section, fieldKey || ''], () => api.get('/categories', { section, fieldKey }))

// Global "Other / অন্যান্য" behaviour: choosing it opens a modal to type a custom value, saved per
// user + section + field in the database, and then it appears in this dropdown forever.
export default function SelectWithOther({ section, fieldKey, value, onChange, options, placeholder, title, otherLabel = 'অন্যান্য (Other)', disabled, hideOther = false, className }) {
  const cv = useCustomValues(section, fieldKey)
  const custom = cv.data?.items || []
  const [added, setAdded] = useState([])
  const [adding, setAdding] = useState(false)
  const all = useMemo(() => {
    const base = options.filter((o) => !/^other$/i.test(String(o.value)))
    const mergedCustom = [...custom]
    for (const a of added) {
      if (!mergedCustom.some((c) => c._id === a._id)) mergedCustom.push(a)
    }
    return [
      ...base,
      ...mergedCustom.map((c) => ({ value: c._id, label: c.name, group: 'আমার যোগ করা' })),
      ...(hideOther ? [] : [{ value: OTHER, label: otherLabel, group: base.some((o) => o.group) || mergedCustom.length ? 'অন্যান্য' : '' }]),
    ]
  }, [options, custom, added, hideOther, otherLabel])

  const resolvedValue = useMemo(() => {
    if (!value) return value
    if (all.some((o) => o.value === value)) return value
    const byLabel = all.find((o) => o.value !== OTHER && String(o.label).trim() === String(value).trim())
    return byLabel ? byLabel.value : value
  }, [all, value])

  return (
    <>
      <CustomSelect className={className} value={resolvedValue} options={all} placeholder={placeholder} title={title || placeholder} disabled={disabled}
        onChange={(v, label) => { if (v === OTHER) setAdding(true); else onChange(v, label) }} />
      {adding && (
        <CustomValueModal
          section={section}
          fieldKey={fieldKey}
          existing={all}
          title={title}
          onCancel={() => setAdding(false)}
          onSaved={(id, name) => {
            setAdded((prev) => (prev.some((x) => x._id === id) ? prev : [...prev, { _id: id, name }]))
            setAdding(false)
            onChange(id, name)
          }}
        />
      )}
    </>
  )
}

export function CustomValueModal({ section, fieldKey, existing = [], title, onCancel, onSaved }) {
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const save = async (e) => {
    e.preventDefault()
    const v = name.replace(/\s+/g, ' ').trim()
    if (!v) return setError('নাম লিখুন।')
    if (v.length > 50) return setError('সর্বোচ্চ ৫০ অক্ষর।')
    const dup = existing.find((o) => o.value !== OTHER && String(o.label).trim().toLowerCase() === v.toLowerCase())
    if (dup) { notify.info('এই নামটি আগে থেকেই আছে, সেটি নির্বাচন করা হয়েছে।'); return onSaved(dup.value, dup.label) }
    setBusy(true); setError('')
    try {
      const r = await api.post('/categories', { section, fieldKey, name: v })
      invalidate('cv')
      notify.success('নতুন মান যোগ হয়েছে')
      onSaved(r.item._id, r.item.name)
    } catch (err) { setError(errMsg(err)); setBusy(false) }
  }
  return (
    <Modal title={title ? `${title}: নতুন মান` : 'নতুন মান যোগ করুন'} onClose={busy ? undefined : onCancel}>
      <form onSubmit={save} noValidate>
        <ErrorBox>{error}</ErrorBox>
        <div className="mb-3">
          <span className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">আপনার নিজের মান লিখুন</span>
          <input className="input" autoFocus maxLength={50} value={name} onChange={(e) => setName(e.target.value)} placeholder="যেমন: মোবাইল ব্যাংকিং" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy}>বাতিল</button>
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'সংরক্ষণ হচ্ছে…' : 'সংরক্ষণ করুন'}</button>
        </div>
      </form>
    </Modal>
  )
}
