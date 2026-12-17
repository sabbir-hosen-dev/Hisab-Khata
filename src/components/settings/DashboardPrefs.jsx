import { ArrowDown, ArrowUp } from 'lucide-react'
import { Row, RowGroup, Toggle } from '../ui/Form'
import CustomSelect from '../ui/CustomSelect'
import { useApp } from '../../contexts/AppContext'
import { DASH_LABELS } from '../../constants/defaultSettings'
import { PERIODS } from '../../utils/dates'
import { ResetButton, Select } from './common'

export default function DashboardPrefs() {
  const { settings, update } = useApp()
  const d = settings.dashboard
  const sections = d.sections
  const move = (i, dir) => { const j = i + dir; if (j < 0 || j >= sections.length) return; const next = [...sections]; [next[i], next[j]] = [next[j], next[i]]; update({ dashboard: { sections: next } }, { silent: true }) }
  const toggle = (i, v) => update({ dashboard: { sections: sections.map((s, k) => (k === i ? { ...s, visible: v } : s)) } }, { silent: true })
  return (
    <div className="space-y-3">
      <RowGroup><Row title="ডিফল্ট তারিখ রেঞ্জ" desc="হোম খুললে এই সময়ের তথ্য দেখাবে"><Select><CustomSelect value={d.range} onChange={(v) => update({ dashboard: { range: v } })} title="ডিফল্ট রেঞ্জ" options={PERIODS.filter(([k]) => k !== 'custom').map(([v, l]) => ({ value: v, label: l }))} /></Select></Row></RowGroup>
      <p className="px-1 text-xs font-bold text-gray-500">সেকশন দেখানো ও ক্রম</p>
      <RowGroup>
        {sections.map((s, i) => (
          <Row key={s.id} title={DASH_LABELS[s.id] || s.id}>
            <span className="flex items-center gap-3">
              <button type="button" aria-label="উপরে" disabled={i === 0} className="text-gray-500 disabled:opacity-30" onClick={() => move(i, -1)}><ArrowUp className="h-4 w-4" /></button>
              <button type="button" aria-label="নিচে" disabled={i === sections.length - 1} className="text-gray-500 disabled:opacity-30" onClick={() => move(i, 1)}><ArrowDown className="h-4 w-4" /></button>
              <Toggle checked={s.visible} onChange={(v) => toggle(i, v)} label={DASH_LABELS[s.id] || s.id} />
            </span>
          </Row>
        ))}
      </RowGroup>
      <ResetButton section="dashboard" label="ড্যাশবোর্ড ডিফল্টে ফিরিয়ে আনুন" />
    </div>
  )
}
