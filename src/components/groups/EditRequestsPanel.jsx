import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { Badge, Empty } from '../ui/Feedback'
import { useToast } from '../ui/Toast'
import { useMoney } from '../../hooks/useMoney'
import { errMsg } from '../../services/firebase/guard'
import { reviewEditRequest } from '../../services/groups/groupService'
import { fmtDateTime, tsMs } from '../../utils/dates'

const TONE = { pending: ['amber', 'অপেক্ষমাণ'], approved: ['green', 'অনুমোদিত'], rejected: ['red', 'প্রত্যাখ্যাত'] }
export default function EditRequestsPanel({ requests, ctx, ledger, isAdmin, archived }) {
  const money = useMoney()
  const toast = useToast()
  const [busy, setBusy] = useState('')
  const list = [...requests].sort((a, b) => (a.status === 'pending' ? 0 : 1) - (b.status === 'pending' ? 0 : 1) || tsMs(b.createdAt) - tsMs(a.createdAt))
  const run = async (r, approve) => {
    setBusy(r.id)
    try {
      const eff = ledger.effective[r.transactionId] ? { ...ledger.effective[r.transactionId], id: r.transactionId } : null
      await reviewEditRequest(ctx, r, eff, approve)
      toast.success(approve ? 'অনুমোদিত হয়েছে' : 'প্রত্যাখ্যাত হয়েছে')
    } catch (e) { toast.error(errMsg(e)) } finally { setBusy('') }
  }
  if (!list.length) return <Empty text="কোনো এডিট অনুরোধ নেই।" />
  return (
    <div className="space-y-2.5">
      {list.map((r) => (
        <div key={r.id} className="card space-y-2 p-3.5 text-xs">
          <div className="flex items-center justify-between"><b className="text-sm">{money(r.oldData.amount)} → {money(r.proposedData.amount)}</b><Badge tone={TONE[r.status][0]}>{TONE[r.status][1]}</Badge></div>
          <p>{r.oldData.description} → {r.proposedData.description}</p>
          <p className="text-gray-500">কারণ: {r.reason} • অনুরোধকারী: {r.requestedByName} • {fmtDateTime(r.createdAt)}</p>
          {r.status === 'pending' && isAdmin && !archived && (
            <div className="grid grid-cols-2 gap-2">
              <button type="button" disabled={busy === r.id} className="btn btn-primary !py-2" onClick={() => run(r, true)}><Check className="h-4 w-4" />অনুমোদন</button>
              <button type="button" disabled={busy === r.id} className="btn btn-ghost !py-2" onClick={() => run(r, false)}><X className="h-4 w-4" />প্রত্যাখ্যান</button>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
