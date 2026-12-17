import { useMemo, useState } from 'react'
import { Check, ChevronDown, Search } from 'lucide-react'
import Modal from './Modal'

// Themed, searchable select (bottom sheet on mobile, dialog on desktop). Replaces every native <select>.
// options: [{ value, label, group?, hint? }]. Single: value string, onChange(value, label). Multiple: value array, onChange(array).
export default function CustomSelect({ value, onChange, options, placeholder = 'নির্বাচন করুন', title, searchable, multiple = false, disabled = false, clearable = false, className = '', allLabel }) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const canSearch = searchable ?? options.length > 7
  const sel = multiple ? (Array.isArray(value) ? value : []) : value
  const shown = useMemo(() => { const s = q.trim().toLowerCase(); return s ? options.filter((o) => String(o.label).toLowerCase().includes(s)) : options }, [options, q])
  const groups = useMemo(() => { const g = []; shown.forEach((o) => { const name = o.group || ''; let x = g.find((y) => y.name === name); if (!x) { x = { name, items: [] }; g.push(x) } x.items.push(o) }); return g }, [shown])
  const label = multiple ? (sel.length ? (sel.length === 1 ? options.find((o) => o.value === sel[0])?.label : `${sel.length}টি নির্বাচিত`) : '') : options.find((o) => o.value === value)?.label
  const close = () => { setOpen(false); setQ('') }
  const pick = (o) => {
    if (multiple) onChange(sel.includes(o.value) ? sel.filter((v) => v !== o.value) : [...sel, o.value])
    else { onChange(o.value, o.label); close() }
  }
  return (
    <>
      <button type="button" disabled={disabled} onClick={() => setOpen(true)} aria-haspopup="listbox" className={`input flex items-center justify-between gap-2 text-start ${className}`}>
        <span className={`truncate ${label ? '' : 'text-gray-400'}`}>{label || placeholder}</span>
        <ChevronDown className="h-4 w-4 shrink-0 text-gray-400" />
      </button>
      {open && (
        <Modal title={title || placeholder} onClose={close}
          footer={multiple ? <div className="grid grid-cols-2 gap-2"><button type="button" className="btn btn-ghost" onClick={() => onChange([])}>পরিষ্কার</button><button type="button" className="btn btn-primary" onClick={close}>প্রয়োগ করুন</button></div> : undefined}>
          {canSearch && <div className="relative mb-3"><Search className="absolute start-3.5 top-3 h-4 w-4 text-gray-400" /><input autoFocus className="input ps-10" placeholder="খুঁজুন…" value={q} onChange={(e) => setQ(e.target.value)} /></div>}
          {clearable && !multiple && value && <button type="button" className="mb-2 w-full rounded-xl px-3 py-2.5 text-start text-sm text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800" onClick={() => { onChange('', ''); close() }}>{allLabel || 'নির্বাচন মুছুন'}</button>}
          {shown.length === 0 && <p className="py-6 text-center text-sm text-gray-500">কিছু পাওয়া যায়নি।</p>}
          <div role="listbox" className="space-y-0.5">
            {groups.map((g) => (
              <div key={g.name}>
                {g.name && <p className="px-3 pb-1 pt-3 text-[11px] font-bold uppercase text-gray-400">{g.name}</p>}
                {g.items.map((o) => {
                  const on = multiple ? sel.includes(o.value) : o.value === value
                  return (
                    <button key={o.value} type="button" role="option" aria-selected={on} onClick={() => pick(o)} className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-3 text-start text-sm transition ${on ? 'bg-brand-50 font-semibold text-brand-700 dark:bg-brand-900/30 dark:text-brand-100' : 'hover:bg-gray-50 dark:hover:bg-gray-800'}`}>
                      <span className="min-w-0"><span className="block truncate">{o.label}</span>{o.hint && <span className="block truncate text-[11px] font-normal text-gray-500">{o.hint}</span>}</span>
                      <span className={`flex h-5 w-5 shrink-0 items-center justify-center ${multiple ? 'rounded-md' : 'rounded-full'} border ${on ? 'border-brand-600 bg-brand-600 text-white' : 'border-gray-300 dark:border-gray-600'}`}>{on && <Check className="h-3.5 w-3.5" />}</span>
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        </Modal>
      )}
    </>
  )
}
