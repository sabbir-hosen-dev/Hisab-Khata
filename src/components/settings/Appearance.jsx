import { Check } from 'lucide-react'
import { Row, RowGroup, Toggle } from '../ui/Form'
import CustomSelect from '../ui/CustomSelect'
import { useT } from '../../hooks/useT'
import { useMoney } from '../../hooks/useMoney'
import { ACCENTS } from '../../constants/defaultSettings'
import { ResetButton, Select, useSection } from './common'

const SWATCH = { green: '#059669', blue: '#2563eb', purple: '#9333ea', orange: '#ea580c', teal: '#0d9488' }
export default function Appearance() {
  const t = useT()
  const money = useMoney()
  const [a, set] = useSection('appearance')
  return (
    <div className="space-y-3">
      <RowGroup>
        <Row title={t('theme')} desc="লাইট, ডার্ক বা ডিভাইসের সেটিং অনুসরণ"><Select><CustomSelect value={a.theme} onChange={(v) => set('theme', v)} title={t('theme')} options={[{ value: 'light', label: t('light') }, { value: 'dark', label: t('dark') }, { value: 'system', label: t('system') }]} /></Select></Row>
        <div className="px-4 py-3"><p className="mb-2 text-sm font-medium">মূল রঙ (Accent)</p>
          <div className="flex flex-wrap items-center gap-2.5">
            {Object.keys(ACCENTS).map((k) => <button key={k} type="button" aria-label={k} onClick={() => set('accent', k)} className="flex h-9 w-9 items-center justify-center rounded-full border-2" style={{ background: SWATCH[k], borderColor: a.accent === k ? 'currentColor' : 'transparent' }}>{a.accent === k && <Check className="h-4 w-4 text-white" />}</button>)}
            <label className="flex items-center gap-2 rounded-full border border-gray-200 px-3 py-1.5 text-xs dark:border-gray-700"><input type="color" value={a.customAccent} onChange={(e) => set('customAccent', e.target.value)} onBlur={() => a.accent !== 'custom' && set('accent', 'custom')} className="h-6 w-6 cursor-pointer border-0 bg-transparent p-0" aria-label="কাস্টম রঙ" />কাস্টম{a.accent === 'custom' && <Check className="h-3.5 w-3.5 text-brand-600" />}</label>
          </div></div>
        <Row title={t('fontSize')}><Select><CustomSelect value={a.fontSize} onChange={(v) => set('fontSize', v)} title={t('fontSize')} options={[{ value: 'sm', label: 'ছোট' }, { value: 'md', label: 'মাঝারি' }, { value: 'lg', label: 'বড়' }, { value: 'xl', label: 'অনেক বড়' }]} /></Select></Row>
        <Row title="স্পেসিং" desc="Compact মোডে কম জায়গা লাগে"><Select><CustomSelect value={a.density} onChange={(v) => set('density', v)} title="স্পেসিং" options={[{ value: 'comfortable', label: 'আরামদায়ক' }, { value: 'compact', label: 'কমপ্যাক্ট' }]} /></Select></Row>
        <Row title="অ্যানিমেশন"><Toggle checked={a.animations} onChange={(v) => set('animations', v)} label="অ্যানিমেশন" /></Row>
        <Row title="Reduced Motion" desc="সব নড়াচড়া/ট্রানজিশন কমিয়ে দেয়"><Toggle checked={a.reducedMotion} onChange={(v) => set('reducedMotion', v)} label="Reduced motion" /></Row>
      </RowGroup>
      <div className="card p-4"><p className="mb-2 text-xs font-bold text-gray-500">প্রিভিউ</p><div className="rounded-xl bg-brand-600 p-4 text-white"><p className="text-xs opacity-80">বর্তমান ব্যালেন্স</p><p className="text-2xl font-bold">{money(12500.5)}</p></div><div className="mt-2 flex gap-2"><button type="button" className="btn btn-primary text-xs">প্রাইমারি</button><button type="button" className="btn btn-ghost text-xs">সেকেন্ডারি</button></div></div>
      <ResetButton section="appearance" />
    </div>
  )
}
