import { useState } from 'react'
import { Check, Copy, Link2, LogOut, MoreVertical, Send, X } from 'lucide-react'
import Avatar from '../ui/Avatar'
import Modal, { ConfirmModal } from '../ui/Modal'
import { ErrorBox, Field } from '../ui/Form'
import { Badge, Section } from '../ui/Feedback'
import { useToast } from '../ui/Toast'
import { useMoney } from '../../hooks/useMoney'
import { errMsg } from '../../services/firebase/guard'
import { findUserByEmail, inviteUser, leaveGroup, removeMember, reviewJoinRequest, setMemberRole } from '../../services/groups/groupService'

const ROLE = { owner: ['green', 'Owner'], admin: ['blue', 'Admin'], member: ['gray', 'Member'] }

export default function MembersPanel({ group, members, ledger, me, profile, isAdmin, isOwner, joins, archived }) {
  const money = useMoney()
  const toast = useToast()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [menu, setMenu] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const active = members.filter((m) => m.status === 'active')
  const past = members.filter((m) => m.status !== 'active')
  const pending = joins.filter((j) => j.status === 'pending')
  const link = `${window.location.origin}/join/${group.inviteCode}`
  const copy = async (text) => { try { await navigator.clipboard.writeText(text); toast.success('কপি হয়েছে') } catch { toast.error('কপি করা যায়নি') } }
  const share = async () => { if (navigator.share) { try { await navigator.share({ title: group.name, text: `"${group.name}" গ্রুপে যুক্ত হতে লিংকে ক্লিক করুন`, url: link }) } catch { /* cancelled */ } } else copy(link) }
  const act = async (fn, ok) => { setBusy(true); try { await fn(); toast.success(ok); setConfirm(null); setMenu(null) } catch (e) { toast.error(errMsg(e)) } finally { setBusy(false) } }
  const invite = async (e) => {
    e.preventDefault(); setError(''); setBusy(true)
    try { const u = await findUserByEmail(email); await inviteUser(profile, group, u); setEmail(''); toast.success('আমন্ত্রণ পাঠানো হয়েছে') } catch (err) { setError(errMsg(err)) } finally { setBusy(false) }
  }
  const netOf = (u) => ledger.members[u]?.net || 0
  return (
    <div className="space-y-4">
      {isAdmin && pending.length > 0 && (
        <Section title={`Join Requests (${pending.length})`}>
          <div className="card divide-y divide-gray-100 dark:divide-gray-800">{pending.map((j) => (
            <div key={j.id} className="flex items-center gap-3 p-3"><Avatar src={j.photoURL} name={j.name} size="sm" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{j.name}</p><p className="truncate text-[11px] text-gray-500">{j.email}</p></div>
              <button type="button" disabled={busy} aria-label="গ্রহণ" className="btn btn-primary !p-2" onClick={() => act(() => reviewJoinRequest(profile, j, true, active.map((m) => m.userId)), 'সদস্য যুক্ত হয়েছে')}><Check className="h-4 w-4" /></button>
              <button type="button" disabled={busy} aria-label="প্রত্যাখ্যান" className="btn btn-ghost !p-2" onClick={() => act(() => reviewJoinRequest(profile, j, false), 'প্রত্যাখ্যাত')}><X className="h-4 w-4" /></button></div>))}</div>
        </Section>
      )}
      <Section title={`সদস্য (${active.length})`}>
        <div className="card divide-y divide-gray-100 dark:divide-gray-800">
          {active.map((m) => (
            <div key={m.userId} className="flex items-center gap-3 p-3">
              <Avatar src={m.photoURL} name={m.name} size="md" />
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{m.name} {m.userId === me?.userId && <span className="text-[10px] text-gray-400">(আপনি)</span>}</p><p className="truncate text-[11px] text-gray-500">{m.email}</p></div>
              <div className="text-right"><Badge tone={ROLE[m.role][0]}>{ROLE[m.role][1]}</Badge><p className={`text-[11px] font-semibold ${netOf(m.userId) > 0 ? 'text-brand-600' : netOf(m.userId) < 0 ? 'text-rose-600' : 'text-gray-400'}`}>{money(netOf(m.userId))}</p></div>
              {isAdmin && m.role !== 'owner' && m.userId !== me?.userId && (isOwner || m.role === 'member') && !archived && <button type="button" aria-label="ম্যানেজ" className="p-1 text-gray-500" onClick={() => setMenu(m)}><MoreVertical className="h-4 w-4" /></button>}
            </div>
          ))}
        </div>
      </Section>
      {isAdmin && !archived && (
        <Section title="সদস্য আমন্ত্রণ">
          <div className="card space-y-3 p-4">
            <form onSubmit={invite} className="flex gap-2" noValidate>
              <input type="email" className="input" placeholder="ইমেইল দিয়ে আমন্ত্রণ" value={email} onChange={(e) => setEmail(e.target.value)} />
              <button type="submit" disabled={busy || !email.trim()} className="btn btn-primary"><Send className="h-4 w-4" /></button>
            </form>
            <ErrorBox>{error}</ErrorBox>
            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3 text-xs dark:bg-gray-800/60"><span>Invite Code: <b className="font-mono text-sm tracking-widest">{group.inviteCode}</b></span><button type="button" onClick={() => copy(group.inviteCode)} aria-label="কোড কপি"><Copy className="h-4 w-4" /></button></div>
            <button type="button" className="btn btn-ghost w-full" onClick={share}><Link2 className="h-4 w-4" />Invite Link শেয়ার করুন</button>
            <p className="text-[11px] text-gray-500">লিংক/কোড দিয়ে যুক্ত হতে চাইলে Join Request আসবে; Owner/Admin গ্রহণ করলে সদস্য হবেন।</p>
          </div>
        </Section>
      )}
      {past.length > 0 && (
        <Section title="প্রাক্তন সদস্য (ইতিহাস সংরক্ষিত)">
          <div className="card divide-y divide-gray-100 dark:divide-gray-800">{past.map((m) => <div key={m.userId} className="flex items-center justify-between p-3 text-xs"><span className="flex items-center gap-2"><Avatar src={m.photoURL} name={m.name} size="xs" />{m.name}</span><Badge>{m.status === 'left' ? 'ছেড়ে গেছেন' : 'অপসারিত'}</Badge></div>)}</div>
        </Section>
      )}
      {me && me.role !== 'owner' && <button type="button" className="btn btn-ghost w-full text-rose-600" onClick={() => setConfirm({ kind: 'leave' })}><LogOut className="h-4 w-4" />গ্রুপ ছেড়ে যান</button>}
      {menu && !confirm && (
        <Modal title={menu.name} onClose={() => setMenu(null)}>
          <div className="space-y-2">
            {isOwner && menu.role === 'member' && <button type="button" className="btn btn-ghost w-full" disabled={busy} onClick={() => act(() => setMemberRole(menu, 'admin'), 'Admin করা হয়েছে')}>Admin বানান</button>}
            {isOwner && menu.role === 'admin' && <button type="button" className="btn btn-ghost w-full" disabled={busy} onClick={() => act(() => setMemberRole(menu, 'member'), 'Member করা হয়েছে')}>Member বানান</button>}
            <button type="button" className="btn btn-danger w-full" onClick={() => setConfirm({ kind: 'remove', m: menu })}>গ্রুপ থেকে সরান</button>
          </div>
        </Modal>
      )}
      {confirm?.kind === 'remove' && <ConfirmModal title={`${confirm.m.name}-কে সরাবেন?`} message={`তার সব লেনদেনের ইতিহাস থাকবে।${netOf(confirm.m.userId) ? ` বর্তমান অবস্থান ${money(netOf(confirm.m.userId))} — আগে মিটিয়ে নেওয়া ভালো।` : ''}`} danger confirmText="সরান" busy={busy} onClose={() => setConfirm(null)} onConfirm={() => act(() => removeMember(profile, confirm.m), 'সদস্য সরানো হয়েছে')} />}
      {confirm?.kind === 'leave' && <ConfirmModal title="গ্রুপ ছেড়ে যাবেন?" message={`আপনার লেনদেনের ইতিহাস গ্রুপে থেকে যাবে।${netOf(me.userId) ? ` বর্তমান অবস্থান ${money(netOf(me.userId))} — আগে মিটিয়ে নিন।` : ''}`} danger confirmText="ছেড়ে যান" busy={busy} onClose={() => setConfirm(null)} onConfirm={() => act(() => leaveGroup(profile, group.id), 'আপনি গ্রুপ ছেড়েছেন')} />}
    </div>
  )
}
