import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Plus, Copy, Check, RotateCcw, Edit3, CheckCircle, XCircle, LogOut, ExternalLink, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import Avatar from '../../components/ui/Avatar';
import Modal from '../../components/ui/Modal';
import GroupTransactionModal from '../../components/groups/GroupTransactionModal';
import {
  fetchGroupDetailsData, recordGroupSettlement, submitGroupEditRequest, approveGroupEditRequest,
  rejectGroupEditRequest, reverseGroupTransaction, setMemberRole, removeGroupMember, leaveGroup,
} from '../../services/groups/groupService';
import { calculateGroupLedger } from '../../utils/groupSettlement';
import { formatCurrency, formatDateBn, formatDateTimeBn } from '../../utils/formatters';

const ROLE_BN = { owner: 'ওনার', admin: 'এডমিন', member: 'সদস্য' };
const ACTION_BN = {
  NEW_DEPOSIT: 'ফান্ড জমা', NEW_EXPENSE: 'নতুন খরচ', SETTLEMENT: 'সেটেলমেন্ট',
  EDIT_APPROVED: 'এডিট অনুমোদিত', TRANSACTION_REVERSED: 'রিভার্স',
};

export default function GroupDetailsPage() {
  const { groupId } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [tab, setTab] = useState('ledger'); // ledger | members | logs
  const [copied, setCopied] = useState(false);
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [selectedTx, setSelectedTx] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({ amount: '', description: '', reason: '' });
  const [busy, setBusy] = useState(false);

  const loadWorkspace = useCallback(async () => {
    if (!user) return;
    setLoadError('');
    try {
      setData(await fetchGroupDetailsData(groupId, user.uid));
    } catch (e) {
      console.error(e);
      setLoadError('গ্রুপের তথ্য লোড করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, [groupId, user]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const ledger = useMemo(
    () => (data?.group ? calculateGroupLedger(data.members, data.transactions, data.settlements) : null),
    [data]
  );

  const nameOf = useCallback(
    (uid) => data?.members?.find((m) => m.userId === uid)?.name || 'অজানা সদস্য',
    [data]
  );

  if (loading) return <div className="p-8 text-center text-xs text-gray-500">গ্রুপের তথ্য লোড হচ্ছে...</div>;
  if (loadError) return <div className="p-8 text-center text-xs text-red-500">{loadError}</div>;
  if (data?.notMember || !data?.group) {
    return (
      <div className="card p-8 text-center space-y-3">
        <p className="text-sm font-semibold">আপনি এই গ্রুপের সদস্য নন।</p>
        <Link to="/groups" className="btn-primary inline-flex">গ্রুপ তালিকায় ফিরুন</Link>
      </div>
    );
  }

  const activeMembers = data.members.filter((m) => m.status === 'active');
  const activeIds = activeMembers.map((m) => m.userId);
  const me = activeMembers.find((m) => m.userId === user.uid);
  const isOwner = me?.role === 'owner';
  const isAdminOrOwner = ['owner', 'admin'].includes(me?.role);
  const adminIds = activeMembers.filter((m) => ['owner', 'admin'].includes(m.role)).map((m) => m.userId);

  const run = async (fn) => {
    setActionError('');
    setBusy(true);
    try {
      await fn();
      await loadWorkspace();
    } catch (e) {
      setActionError(e.message || 'কাজটি সম্পন্ন হয়নি।');
    } finally {
      setBusy(false);
    }
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(data.group.inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  };

  const handleSettle = (s) => {
    if (!window.confirm(`${s.fromName} → ${s.toName}: ${formatCurrency(s.amount)} পরিশোধ নিশ্চিত করবেন?`)) return;
    run(() => recordGroupSettlement(groupId, user.uid, { paidBy: s.fromUserId, receivedBy: s.toUserId, amount: s.amount }));
  };

  const handleReverse = (tx) => {
    const reason = window.prompt('লেনদেনটি রিভার্স (বাতিল) করার কারণ লিখুন:');
    if (!reason) return;
    run(async () => {
      await reverseGroupTransaction(groupId, tx.transactionId, user.uid, reason);
      setSelectedTx(null);
    });
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    run(async () => {
      await submitGroupEditRequest(groupId, user.uid, selectedTx, editForm, editForm.reason, adminIds);
      setEditMode(false);
      setSelectedTx(null);
    });
  };

  const handleLeave = () => {
    if (!window.confirm('আপনি কি নিশ্চিতভাবে এই গ্রুপ ছেড়ে যেতে চান? পুরনো লেনদেন সংরক্ষিত থাকবে।')) return;
    run(async () => {
      await leaveGroup(groupId, user.uid);
    });
  };

  const openTx = (tx) => {
    setSelectedTx(tx);
    setEditMode(false);
    setActionError('');
    setEditForm({ amount: tx.amount, description: tx.description, reason: '' });
  };

  const tabs = [
    { id: 'ledger', label: 'খাতা' },
    { id: 'members', label: `সদস্য (${activeMembers.length})` },
    { id: 'logs', label: 'অ্যাক্টিভিটি' },
  ];

  return (
    <div className="space-y-5">
      <Link to="/groups" className="text-xs text-gray-500 flex items-center gap-1 hover:text-brand-600">
        <ArrowLeft className="w-3.5 h-3.5" /> সব গ্রুপ
      </Link>

      {/* হেডার */}
      <div className="card p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar src={data.group.photoURL} name={data.group.name} size="lg" />
          <div className="min-w-0">
            <h2 className="text-base font-bold truncate">{data.group.name}</h2>
            <button onClick={copyCode} className="text-xs text-brand-600 flex items-center gap-1 mt-0.5 font-mono">
              <span>কোড: {data.group.inviteCode}</span>
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
        <button onClick={() => setTxModalOpen(true)} className="btn-primary shrink-0">
          <Plus className="w-4 h-4" />
          <span>এন্ট্রি</span>
        </button>
      </div>

      {actionError && <p className="text-xs text-red-500 bg-red-50 dark:bg-red-900/20 p-2.5 rounded-xl">{actionError}</p>}

      {/* আর্থিক সারসংক্ষেপ */}
      <div className="grid grid-cols-3 gap-2.5 text-center">
        <div className="card p-3">
          <p className="text-[11px] text-gray-500">ফান্ড ব্যালেন্স</p>
          <p className="text-sm font-bold text-brand-600 mt-0.5">{formatCurrency(ledger.sharedGroupBalance)}</p>
        </div>
        <div className="card p-3">
          <p className="text-[11px] text-gray-500">মোট জমা</p>
          <p className="text-sm font-bold mt-0.5">{formatCurrency(ledger.totalDeposits)}</p>
        </div>
        <div className="card p-3">
          <p className="text-[11px] text-gray-500">মোট খরচ</p>
          <p className="text-sm font-bold text-rose-600 mt-0.5">{formatCurrency(ledger.totalExpenses)}</p>
        </div>
      </div>

      {/* অপেক্ষমাণ এডিট অনুরোধ */}
      {isAdminOrOwner && data.pendingEdits.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-2xl p-4 space-y-2.5">
          <h3 className="text-xs font-bold text-amber-800 dark:text-amber-300">অপেক্ষমাণ এডিট অনুরোধ ({data.pendingEdits.length})</h3>
          {data.pendingEdits.map((req) => (
            <div key={req.requestId} className="flex items-center justify-between gap-2 text-xs bg-white dark:bg-gray-900 p-2.5 rounded-xl">
              <div className="min-w-0">
                <p className="font-semibold">
                  {formatCurrency(req.oldData.amount)} → {formatCurrency(req.proposedData.amount)} ({req.proposedData.description})
                </p>
                <p className="text-gray-500">অনুরোধকারী: {nameOf(req.requestedBy)} • কারণ: {req.reason}</p>
              </div>
              <div className="flex gap-1.5 shrink-0">
                <button disabled={busy} onClick={() => run(() => approveGroupEditRequest(req.requestId, user.uid))} className="px-2.5 py-1 bg-brand-600 text-white rounded-lg flex items-center gap-1 disabled:opacity-60">
                  <CheckCircle className="w-3.5 h-3.5" /> অনুমোদন
                </button>
                <button disabled={busy} onClick={() => run(() => rejectGroupEditRequest(req.requestId, user.uid))} className="px-2.5 py-1 bg-gray-200 dark:bg-gray-700 rounded-lg flex items-center gap-1 disabled:opacity-60">
                  <XCircle className="w-3.5 h-3.5" /> বাতিল
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* স্বয়ংক্রিয় পাওনা-দেনা */}
      {ledger.suggestedSettlements.length > 0 && (
        <div className="card p-4 space-y-2.5">
          <h3 className="text-xs font-bold text-gray-500">স্বয়ংক্রিয় পাওনা-দেনা নিষ্পত্তি</h3>
          {ledger.suggestedSettlements.map((s, idx) => (
            <div key={idx} className="flex items-center justify-between gap-2 text-xs p-2.5 bg-gray-50 dark:bg-gray-800/60 rounded-xl">
              <p>
                <span className="font-bold text-rose-600">{s.fromName}</span> দেবেন{' '}
                <span className="font-bold text-brand-600">{s.toName}</span>-কে:{' '}
                <span className="font-bold">{formatCurrency(s.amount)}</span>
              </p>
              <button disabled={busy} onClick={() => handleSettle(s)} className="px-2.5 py-1 bg-brand-600 text-white rounded-lg font-medium shrink-0 disabled:opacity-60">
                পরিশোধ
              </button>
            </div>
          ))}
        </div>
      )}

      {/* সদস্যভিত্তিক Net Position */}
      <div className="card p-4 space-y-2">
        <h3 className="text-xs font-bold text-gray-500">সদস্যদের ব্যক্তিগত অবস্থান (Net Position)</h3>
        {ledger.memberStats
          .filter((m) => m.status === 'active' || Math.abs(m.netPosition) > 0.01)
          .map((m) => (
            <div key={m.userId} className="flex items-center justify-between text-xs py-1.5">
              <div className="flex items-center gap-2 min-w-0">
                <Avatar src={m.photoURL} name={m.name} size="sm" />
                <div className="min-w-0">
                  <p className="font-semibold truncate">{m.name}{m.status !== 'active' && ' (প্রাক্তন)'}</p>
                  <p className="text-[10px] text-gray-400">
                    জমা/খরচ: {formatCurrency(m.totalDeposited + m.outOfPocketPaid)} • ভাগ: {formatCurrency(m.assignedExpenseShare)}
                  </p>
                </div>
              </div>
              <span className={`font-bold shrink-0 ${m.netPosition > 0 ? 'text-brand-600' : m.netPosition < 0 ? 'text-rose-600' : 'text-gray-400'}`}>
                {m.netPosition > 0
                  ? `পাবেন ${formatCurrency(m.netPosition)}`
                  : m.netPosition < 0
                  ? `দেবেন ${formatCurrency(Math.abs(m.netPosition))}`
                  : 'সমান (০৳)'}
              </span>
            </div>
          ))}
      </div>

      {/* ট্যাব */}
      <div className="grid grid-cols-3 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`py-2 text-xs font-semibold rounded-lg transition ${
              tab === t.id ? 'bg-white dark:bg-gray-900 text-brand-700 dark:text-brand-400 shadow-sm' : 'text-gray-600 dark:text-gray-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'ledger' && (
        <div className="space-y-4">
          <div className="card p-4 space-y-2">
            <h3 className="text-xs font-bold text-gray-500">স্থায়ী লেনদেন ইতিহাস (Append-Only Ledger)</h3>
            {data.transactions.length === 0 && <p className="text-xs text-gray-400 py-4 text-center">এখনো কোনো লেনদেন নেই।</p>}
            {data.transactions.map((tx) => {
              const isReversed = tx.status === 'reversed';
              return (
                <div
                  key={tx.transactionId}
                  onClick={() => openTx(tx)}
                  className={`p-3 rounded-xl border border-gray-100 dark:border-gray-800 flex items-center justify-between gap-2 cursor-pointer ${
                    isReversed ? 'opacity-50 bg-gray-50 dark:bg-gray-800/30' : 'hover:bg-gray-50 dark:hover:bg-gray-800/40'
                  }`}
                >
                  <div className="min-w-0">
                    <p className={`text-sm font-semibold truncate ${isReversed ? 'line-through' : ''}`}>{tx.description}</p>
                    <p className="text-[11px] text-gray-500">
                      {tx.type === 'deposit' ? 'ফান্ড জমা' : 'গ্রুপ খরচ'} • {nameOf(tx.paidBy)} • {formatDateBn(tx.date)}
                      {isReversed && ' • [রিভার্সড]'}
                      {tx.editHistory?.length > 0 && ' • সম্পাদিত'}
                    </p>
                  </div>
                  <span className={`text-sm font-bold shrink-0 ${isReversed ? 'line-through' : ''} ${tx.type === 'deposit' ? 'text-brand-600' : 'text-rose-600'}`}>
                    {formatCurrency(tx.amount)}
                  </span>
                </div>
              );
            })}
          </div>

          {data.settlements.length > 0 && (
            <div className="card p-4 space-y-2">
              <h3 className="text-xs font-bold text-gray-500">সেটেলমেন্ট ইতিহাস</h3>
              {data.settlements.map((st) => (
                <div key={st.settlementId} className="flex justify-between text-xs p-2.5 bg-gray-50 dark:bg-gray-800/60 rounded-lg">
                  <span>{nameOf(st.paidBy)} → {nameOf(st.receivedBy)} • {formatDateBn(st.date)}</span>
                  <span className="font-bold">{formatCurrency(st.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'members' && (
        <div className="card p-4 space-y-3">
          {activeMembers.map((m) => (
            <div key={m.userId} className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <Avatar src={m.photoURL} name={m.name} size="sm" />
                <div className="min-w-0">
                  <p className="font-semibold truncate">{m.name}{m.userId === user.uid && ' (আপনি)'}</p>
                  <p className="text-[10px] text-gray-400">{ROLE_BN[m.role]}</p>
                </div>
              </div>
              <div className="flex gap-1.5 shrink-0">
                {isOwner && m.role !== 'owner' && (
                  <button
                    disabled={busy}
                    onClick={() => run(() => setMemberRole(groupId, m.userId, m.role === 'admin' ? 'member' : 'admin'))}
                    className="btn-outline !py-1 !px-2"
                  >
                    {m.role === 'admin' ? 'সদস্য করুন' : 'এডমিন করুন'}
                  </button>
                )}
                {isAdminOrOwner && m.role === 'member' && m.userId !== user.uid && (
                  <button
                    disabled={busy}
                    onClick={() => window.confirm(`${m.name}-কে গ্রুপ থেকে সরাতে চান?`) && run(() => removeGroupMember(groupId, m.userId))}
                    className="btn-outline !py-1 !px-2 text-rose-600"
                  >
                    সরান
                  </button>
                )}
              </div>
            </div>
          ))}
          {!isOwner && (
            <button disabled={busy} onClick={handleLeave} className="btn-outline w-full text-rose-600 mt-2">
              <LogOut className="w-4 h-4" /> গ্রুপ ছেড়ে যান
            </button>
          )}
          {isOwner && <p className="text-[11px] text-gray-400">ওনার গ্রুপ ছেড়ে যেতে পারবেন না।</p>}
        </div>
      )}

      {tab === 'logs' && (
        <div className="card p-4 space-y-2">
          <h3 className="text-xs font-bold text-gray-500">অডিট লগ (অপরিবর্তনীয়)</h3>
          {data.logs.length === 0 && <p className="text-xs text-gray-400 py-4 text-center">কোনো অ্যাক্টিভিটি নেই।</p>}
          {data.logs.map((l, i) => (
            <div key={i} className="text-xs p-2.5 bg-gray-50 dark:bg-gray-800/60 rounded-lg">
              <div className="flex justify-between">
                <span className="font-semibold">{ACTION_BN[l.action] || l.action}</span>
                <span className="text-gray-400 text-[10px]">{formatDateTimeBn(l.createdAt)}</span>
              </div>
              <p className="text-gray-500 mt-0.5">{nameOf(l.performedBy)} • {l.details}</p>
            </div>
          ))}
        </div>
      )}

      <GroupTransactionModal
        isOpen={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        groupId={groupId}
        members={data.members}
        onSuccess={loadWorkspace}
      />

      {/* লেনদেনের বিস্তারিত, অডিট ও রিভার্স */}
      <Modal isOpen={!!selectedTx} onClose={() => setSelectedTx(null)} title="গ্রুপ লেনদেন ও অডিট ইতিহাস">
        {selectedTx && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-xl space-y-1">
              <p className="font-mono text-[11px] text-gray-500">ID: {selectedTx.transactionId}</p>
              <p className="text-base font-bold">{selectedTx.description}</p>
              <p className="text-lg font-bold text-brand-600">{formatCurrency(selectedTx.amount)}</p>
              <p className="text-gray-500">
                {selectedTx.type === 'deposit' ? 'জমা দিয়েছেন' : selectedTx.paymentSource === 'shared_pool' ? 'গ্রুপ ফান্ড থেকে' : 'পরিশোধ করেছেন'}:{' '}
                {nameOf(selectedTx.paidBy)} • {formatDateBn(selectedTx.date)} {selectedTx.time}
              </p>
            </div>

            {selectedTx.type === 'expense' && selectedTx.shares && Object.keys(selectedTx.shares).length > 0 && (
              <div className="space-y-1">
                <p className="font-bold text-gray-500">খরচের ভাগ:</p>
                {Object.entries(selectedTx.shares).map(([uid, amt]) => (
                  <div key={uid} className="flex justify-between px-2 py-1 bg-gray-50 dark:bg-gray-800/60 rounded-lg">
                    <span>{nameOf(uid)}</span>
                    <span className="font-semibold">{formatCurrency(amt)}</span>
                  </div>
                ))}
              </div>
            )}

            {selectedTx.receiptUrl && (
              <a href={selectedTx.receiptUrl} target="_blank" rel="noreferrer" className="text-brand-600 flex items-center gap-1 hover:underline">
                রিসিট দেখুন <ExternalLink className="w-3 h-3" />
              </a>
            )}

            {selectedTx.status === 'reversed' && (
              <p className="p-2.5 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 rounded-xl">
                এই লেনদেন রিভার্স করা হয়েছে। কারণ: {selectedTx.reversalReason}
              </p>
            )}

            {selectedTx.editHistory?.length > 0 && (
              <div className="space-y-1.5">
                <p className="font-bold text-gray-500">সম্পাদনার ইতিহাস (Audit Trail):</p>
                {selectedTx.editHistory.map((h, i) => (
                  <div key={i} className="p-2 bg-amber-50 dark:bg-amber-950/30 rounded-lg text-[11px]">
                    পূর্বের: {h.previousAmount}৳ ({h.previousDescription}) → নতুন: {h.newAmount}৳ ({h.newDescription})
                    <br />কারণ: {h.reason} • অনুমোদন: {nameOf(h.approvedBy)}
                  </div>
                ))}
              </div>
            )}

            {selectedTx.status !== 'reversed' && !editMode && (
              <div className={`grid gap-2 pt-2 ${isAdminOrOwner ? 'grid-cols-2' : 'grid-cols-1'}`}>
                <button onClick={() => setEditMode(true)} className="btn-outline py-2.5">
                  <Edit3 className="w-3.5 h-3.5" /> এডিট অনুরোধ
                </button>
                {isAdminOrOwner && (
                  <button onClick={() => handleReverse(selectedTx)} disabled={busy} className="btn-danger py-2.5">
                    <RotateCcw className="w-3.5 h-3.5" /> রিভার্স (বাতিল)
                  </button>
                )}
              </div>
            )}

            {editMode && (
              <form onSubmit={handleEditSubmit} className="space-y-2.5 border-t border-gray-100 dark:border-gray-800 pt-3">
                {actionError && <p className="text-red-500">{actionError}</p>}
                <input type="number" required min="1" step="any" value={editForm.amount} onChange={(e) => setEditForm({ ...editForm, amount: e.target.value })} className="input" placeholder="সংশোধিত টাকার পরিমাণ" />
                <input type="text" required value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} className="input" placeholder="সংশোধিত বিবরণ" />
                <input type="text" required value={editForm.reason} onChange={(e) => setEditForm({ ...editForm, reason: e.target.value })} className="input" placeholder="সংশোধনের কারণ লিখুন *" />
                <button type="submit" disabled={busy} className="btn-primary w-full py-2.5">এডিট অনুরোধ পাঠান</button>
              </form>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
