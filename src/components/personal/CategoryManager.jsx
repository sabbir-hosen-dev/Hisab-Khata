import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import CategoryIcon from '../ui/CategoryIcon'
import { ConfirmModal } from '../ui/Modal'
import { ErrorBox, Segmented } from '../ui/Form'
import { Section } from '../ui/Feedback'
import { useToast } from '../ui/Toast'
import { addCategory, removeCategory } from '../../services/planning/planningService'
import { errMsg } from '../../services/firebase/guard'
import { CUSTOM_ICON_NAMES } from '../../constants/categories'

export default function CategoryManager({ uid, cats }) {
  const toast = useToast()
  const [f, setF] = useState({ type: 'expense', name: '', icon: 'Tag' })
  const [error, setError] = useState('')
  const [del, setDel] = useState(null)
  const submit = async (e) => {
    e.preventDefault(); setError('')
    try { await addCategory(uid, f); setF({ ...f, name: '' }); toast.success('ক্যাটাগরি যুক্ত হয়েছে') } catch (err) { setError(errMsg(err)) }
  }
  return (
    <Section title="নিজের ক্যাটাগরি">
      <div className="card space-y-3 p-4">
        <form onSubmit={submit} className="space-y-2" noValidate>
          <Segmented value={f.type} onChange={(t) => setF({ ...f, type: t })} options={[['expense', 'ব্যয়', 'danger'], ['income', 'আয়']]} />
          <input className="input" placeholder="ক্যাটাগরির নাম" maxLength={30} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <div className="flex flex-wrap gap-2">{CUSTOM_ICON_NAMES.map((n) => <button key={n} type="button" onClick={() => setF({ ...f, icon: n })} aria-label={n} className={`rounded-xl border p-2 ${f.icon === n ? 'border-brand-600 bg-brand-50 text-brand-700 dark:bg-brand-900/30' : 'border-gray-200 dark:border-gray-700'}`}><CategoryIcon name={n} /></button>)}</div>
          <ErrorBox>{error}</ErrorBox>
          <button type="submit" className="btn btn-primary w-full">ক্যাটাগরি যোগ করুন</button>
        </form>
        {cats.custom.map((c) => (
          <div key={c.id} className="flex items-center justify-between rounded-xl bg-gray-50 p-2.5 text-sm dark:bg-gray-800/60">
            <span className="flex items-center gap-2"><CategoryIcon name={c.icon} />{c.name}<span className="text-[10px] text-gray-400">{c.type === 'income' ? 'আয়' : 'ব্যয়'}</span></span>
            <button type="button" onClick={() => setDel(c)} className="text-gray-400 hover:text-rose-600" aria-label="মুছুন"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
      {del && <ConfirmModal title="ক্যাটাগরি মুছবেন?" message="পুরোনো লেনদেনে ক্যাটাগরির নাম অক্ষুণ্ণ থাকবে।" danger confirmText="মুছুন" onClose={() => setDel(null)} onConfirm={async () => { try { await removeCategory(del.id); setDel(null) } catch (e) { toast.error(errMsg(e)) } }} />}
    </Section>
  )
}
