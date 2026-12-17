import { useEffect, useRef, useState } from 'react'
import { Row, RowGroup, Toggle } from '../ui/Form'
import CustomSelect from '../ui/CustomSelect'
import { PERIODS } from '../../utils/dates'
import { useDebounce } from '../../hooks/useDebounce'
import { ResetButton, Select, useSection } from './common'

export function GroupPrefs() {
  const [g, set] = useSection('groupPrefs')
  return (
    <div className="space-y-3">
      <RowGroup>
        <Row title="গ্রুপ খুললে প্রথম ট্যাব"><Select><CustomSelect value={g.defaultTab === 'balances' || g.defaultTab === 'overview' ? 'overview' : g.defaultTab} title="প্রথম ট্যাব" onChange={(v) => set('defaultTab', v)} options={[{ value: 'overview', label: 'সারসংক্ষেপ' }, { value: 'transactions', label: 'লেনদেন' }, { value: 'members', label: 'সদস্য' }, { value: 'reports', label: 'রিপোর্ট' }]} /></Select></Row>
        <Row title="সদস্যদের ব্যালেন্স দেখান" desc="সারসংক্ষেপে সদস্যভিত্তিক হিসাব"><Toggle checked={g.showMemberBalances} onChange={(v) => set('showMemberBalances', v)} label="সদস্যদের ব্যালেন্স" /></Row>
        <Row title="Settlement রিমাইন্ডার নোটিফিকেশন"><Toggle checked={g.settlementReminder} onChange={(v) => set('settlementReminder', v)} label="Settlement রিমাইন্ডার" /></Row>
      </RowGroup>
      <ResetButton section="groupPrefs" />
    </div>
  )
}
export function KitabPrefs() {
  const [k, set] = useSection('kitab')
  const [note, setNote] = useState(k.defaultNote || '')
  const debouncedNote = useDebounce(note, 600)
  const lastSaved = useRef(k.defaultNote || '')
  useEffect(() => {
    setNote(k.defaultNote || '')
    lastSaved.current = k.defaultNote || ''
  }, [k.defaultNote])
  useEffect(() => {
    if (debouncedNote !== lastSaved.current) {
      lastSaved.current = debouncedNote
      set('defaultNote', debouncedNote)
    }
  }, [debouncedNote]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="space-y-3">
      <RowGroup>
        <Row title="ডিফল্ট সাজানো"><Select><CustomSelect value={k.sort} onChange={(v) => set('sort', v)} title="সাজানো" options={[{ value: 'newest', label: 'সাম্প্রতিক আগে' }, { value: 'oldest', label: 'পুরোনো আগে' }, { value: 'highest', label: 'বেশি টাকার লেনদেন' }]} /></Select></Row>
        <Row title="লেনদেনের ডিফল্ট রেঞ্জ"><Select><CustomSelect value={k.range} onChange={(v) => set('range', v)} title="রেঞ্জ" options={PERIODS.filter(([x]) => x !== 'custom').map(([v, l]) => ({ value: v, label: l }))} /></Select></Row>
        <Row title="ক্যাটাগরি অনুযায়ী গ্রুপ করে দেখান"><Toggle checked={k.groupByCategory} onChange={(v) => set('groupByCategory', v)} label="ক্যাটাগরি গ্রুপ" /></Row>
        <Row title="ডিফল্ট নোট" desc="নতুন এন্ট্রিতে আগে থেকে বসবে"><input className="input !w-44" maxLength={100} value={note} onChange={(e) => setNote(e.target.value)} /></Row>
        <Row title="এন্ট্রি রিমাইন্ডার" desc="নোটিফিকেশন → রিমাইন্ডার থেকে সময় ঠিক করুন"><Toggle checked={k.entryReminder} onChange={(v) => set('entryReminder', v)} label="এন্ট্রি রিমাইন্ডার" /></Row>
        <Row title="এক্সপোর্টের ডিফল্ট ফরম্যাট"><Select><CustomSelect value={k.exportFormat} onChange={(v) => set('exportFormat', v)} title="ফরম্যাট" options={[{ value: 'csv', label: 'CSV' }, { value: 'json', label: 'JSON' }]} /></Select></Row>
      </RowGroup>
      <ResetButton section="kitab" />
    </div>
  )
}
