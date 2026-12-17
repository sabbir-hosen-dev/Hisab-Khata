import { useState } from 'react'
import { Check, Copy, LogOut, MoreVertical, Share2, X } from 'lucide-react'
import Avatar from '../ui/Avatar'
import Modal, { ConfirmModal } from '../ui/Modal'
import { Badge, Section } from '../ui/Feedback'
import { notify } from '../ui/toastApi'
import { api, errMsg } from '../../services/api'
import { invalidate, useQuery } from '../../lib/query'
import { useMoney } from '../../hooks/useMoney'
import { fmtDate } from '../../utils/dates'

const ROLE = { owner: ['green', 'Owner'], admin: ['blue', 'Admin'], member: ['gray', 'Member'] }
export default function MembersPanel({ group, members, summary, me, isAdmin, isOwner, canWrite, onLeft }) {
  const money = useMoney()
  const [menu, setMenu] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [busy, setBusy] = useState(false)
  const reqs = useQuery(['group', 'requests', group._id], () => api.get(`/groups/${group._id}/requests`), { enabled: isAdmin && canWrite })
  const active = members.filter((m) => m.status === 'active')
  const past = members.filter((m) => m.status !== 'active')
  const link = `${window.location.origin}/join/${group.inviteCode}`
  const net = (u) => summary?.members[u]?.net || 0
  const act = async (fn, ok) => { setBusy(true); try { await fn(); invalidate('group', 'dash'); notify.success(ok); setConfirm(null); setMenu(null) } catch (e) { notify.error(errMsg(e)) } finally { setBusy(false) } }
  const copy = async (t) => { try { await navigator.clipboard.writeText(t); notify.success('কপি হয়েছে') } catch { notify.error('কপি করা যায়নি') } }
  const share = async () => { if (navigator.share) { try { await navigator.share({ title: group.name, text: `"${group.name}" গ্রুপে যুক্ত হতে লিংকে ক্লিক করুন`, url: link }) } catch { /* cancelled */ } } else copy(link) }
  const pending = reqs.data?.items || []
  return (
    <div className="space-y-4">
      {isAdmin && canWrite && pending.length > 0 && (
        <Section title={`Join Requests (${pending.length})`}>
          <div className="card divide-y divide-gray-100 dark:divide-gray-800">{pending.map((j) => (
            <div key={j._id} className="flex items-center gap-3 p-3"><Avatar src={j.photoURL} name={j.name} size="sm" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{j.name}</p><p className="text-[11px] text-gray-500">{fmtDate(String(j.createdAt).slice(0, 10))}</p></div>
              <button type="button" disabled={busy} aria-label="গ্রহণ" className="btn btn-primary !p-2" onClick={() => act(() => api.post(`/groups/${group._id}/requests/${j._id}/approve`).then(() => invalidate('group')), 'সদস্য যুক্ত হয়েছে')}><Check className="h-4 w-4" /></button>
              <button type="button" disabled={busy} aria-label="প্রত্যাখ্যান" className="btn btn-ghost !p-2" onClick={() => act(() => api.post(`/groups/${group._id}/requests/${j._id}/reject`), 'প্রত্যাখ্যাত')}><X className="h-4 w-4" /></button></div>))}</div>
        </Section>
      )}
      <Section title={`সদস্য (${active.length}${group.maxMembers ? `/${group.maxMembers}` : ''})`}>
        <div className="card divide-y divide-gray-100 dark:divide-gray-800">
          {active.map((m) => (
            <div key={m.userId} className="flex items-center gap-3 p-3">
              <Avatar src={m.photoURL} name={m.name} size="md" />
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{m.name} {m.userId === me.userId && <span className="text-[10px] text-gray-400">(আপনি)</span>}</p><p className="text-[11px] text-gray-500">যুক্ত: {fmtDate(String(m.joinedAt).slice(0, 10))}</p></div>
              <div className="text-end"><Badge tone={(ROLE[m.role] || ['gray'])[0]}>{(ROLE[m.role] || ['gray', m.role || 'Member'])[1]}</Badge><p className={`text-[11px] font-semibold ${net(m.userId) > 0 ? 'text-brand-600' : net(m.userId) < 0 ? 'text-rose-600' : 'text-gray-400'}`}>{money(net(m.userId))}</p></div>
              {canWrite && isAdmin && m.role !== 'owner' && m.userId !== me.userId && (isOwner || m.role === 'member') && <button type="button" aria-label="ম্যানেজ" className="p-1 text-gray-500" onClick={() => setMenu(m)}><MoreVertical className="h-4 w-4" /></button>}
            </div>
          ))}
        </div>
      </Section>
      {isAdmin && canWrite && group.inviteEnabled !== false && group.type !== 'pair' && (
        <Section title="সদস্য আমন্ত্রণ">
          <div className="card space-y-3 p-4">
            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3 text-xs dark:bg-gray-800/60"><span>Invite Code: <b className="font-mono text-sm tracking-widest">{group.inviteCode}</b></span><button type="button" onClick={() => copy(group.inviteCode)} aria-label="কোড কপি"><Copy className="h-4 w-4" /></button></div>
            <button type="button" className="btn btn-ghost w-full" onClick={share}><Share2 className="h-4 w-4" />Invite Link শেয়ার করুন</button>
            <p className="text-[11px] text-gray-500">{group.joinMode === 'direct' ? 'কোড দিয়ে যে কেউ সরাসরি যুক্ত হতে পারবেন।' : 'কোড/লিংক দিয়ে অনুরোধ আসবে; Owner/Admin গ্রহণ করলে সদস্য হবেন।'}</p>
          </div>
        </Section>
      )}
      {past.length > 0 && (
        <Section title="প্রাক্তন সদস্য (ইতিহাস সংরক্ষিত)">
          <div className="card divide-y divide-gray-100 dark:divide-gray-800">{past.map((m) => <div key={m.userId} className="flex items-center justify-between p-3 text-xs"><span className="flex items-center gap-2"><Avatar src={m.photoURL} name={m.name} size="xs" />{m.name}</span><Badge>{m.status === 'left' ? 'ছেড়ে গেছেন' : 'অপসারিত'}</Badge></div>)}</div>
        </Section>
      )}
      {canWrite && !isOwner && <button type="button" className="btn btn-ghost w-full text-rose-600" onClick={() => setConfirm({ kind: 'leave' })}><LogOut className="h-4 w-4" />গ্রুপ ছেড়ে যান</button>}
      {menu && !confirm && (
        <Modal title={menu.name} onClose={busy ? undefined : () => setMenu(null)}>
          <div className="space-y-2">
            {isOwner && menu.role === 'member' && <button type="button" className="btn btn-ghost w-full" disabled={busy} onClick={() => act(() => api.patch(`/groups/${group._id}/members/${menu.userId}`, { role: 'admin' }), 'Admin করা হয়েছে')}>Admin বানান</button>}
            {isOwner && menu.role === 'admin' && <button type="button" className="btn btn-ghost w-full" disabled={busy} onClick={() => act(() => api.patch(`/groups/${group._id}/members/${menu.userId}`, { role: 'member' }), 'Member করা হয়েছে')}>Member বানান</button>}
            {isOwner && <button type="button" className="btn btn-ghost w-full" onClick={() => setConfirm({ kind: 'transfer', m: menu })}>মালিকানা হস্তান্তর করুন</button>}
            <button type="button" className="btn btn-danger w-full" onClick={() => setConfirm({ kind: 'remove', m: menu })}>গ্রুপ থেকে সরান</button>
          </div>
        </Modal>
      )}
      {confirm?.kind === 'remove' && <ConfirmModal title={`${confirm.m.name}-কে সরাবেন?`} message={`তার সব লেনদেনের ইতিহাস থাকবে এবং সে ইতিহাস দেখতে পারবে।${net(confirm.m.userId) ? ` বর্তমান অবস্থান ${money(net(confirm.m.userId))} — আগে মিটিয়ে নেওয়া ভালো।` : ''}`} danger confirmText="সরান" busy={busy} onClose={() => setConfirm(null)} onConfirm={() => act(() => api.del(`/groups/${group._id}/members/${confirm.m.userId}`), 'সদস্য সরানো হয়েছে')} />}
      {confirm?.kind === 'transfer' && <ConfirmModal title="মালিকানা হস্তান্তর?" message={`${confirm.m.name} নতুন Owner হবেন এবং আপনি Admin হয়ে যাবেন।`} confirmText="হস্তান্তর করুন" busy={busy} onClose={() => setConfirm(null)} onConfirm={() => act(() => api.post(`/groups/${group._id}/transfer-owner`, { userId: confirm.m.userId }), 'মালিকানা হস্তান্তর হয়েছে')} />}
      {confirm?.kind === 'leave' && <ConfirmModal title="গ্রুপ ছেড়ে যাবেন?" message={`আপনার লেনদেনের ইতিহাস গ্রুপে থেকে যাবে এবং আপনি ছেড়ে যাওয়া পর্যন্ত ইতিহাস দেখতে পারবেন।${net(me.userId) ? ` বর্তমান অবস্থান ${money(net(me.userId))} — আগে মিটিয়ে নিন।` : ''}`} danger confirmText="ছেড়ে যান" busy={busy} onClose={() => setConfirm(null)} onConfirm={() => act(() => api.post(`/groups/${group._id}/leave`).then(() => onLeft?.()), 'আপনি গ্রুপ ছেড়েছেন')} />}
    </div>
  )
}
