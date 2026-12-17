import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { useApp } from '../../contexts/AppContext'

// Returns [sectionValues, set(key, value)] and persists through the API (optimistic, reverted on failure).
export function useSection(name) {
  const { settings, update } = useApp()
  return [settings[name], (key, value) => update({ [name]: { [key]: value } })]
}
export function ResetButton({ section, label = 'এই সেকশন ডিফল্টে ফিরিয়ে আনুন' }) {
  const { reset } = useApp()
  const [busy, setBusy] = useState(false)
  const onClick = async () => { setBusy(true); try { await reset(section) } finally { setBusy(false) } }
  return <button type="button" disabled={busy} className="btn btn-ghost mt-3 w-full text-xs" onClick={onClick}><RotateCcw className="h-3.5 w-3.5" />{busy ? 'অপেক্ষা করুন…' : label}</button>
}
export const Select = ({ children }) => <div className="w-44 max-w-[48vw]">{children}</div>
