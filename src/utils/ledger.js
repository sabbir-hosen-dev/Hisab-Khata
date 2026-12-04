import { round2, toNum } from './format'

// ---------------------------------------------------------------------------
// Group ledger engine (append-only).
//
// Nothing is ever stored as a balance. Every number is derived by replaying
// the immutable ledger in a deterministic order, so concurrent writers can
// never corrupt a balance.
//   deposit    : money added to the shared pool by `paidBy`
//   expense    : shared expense, paid first from the pool (if useGroupPool),
//                the rest from `paidBy`'s own pocket; `shares` = who owes what
//   settlement : `paidBy` pays `toUid` directly
//   revision   : approved edit; replaces the effective data of `revisionOf`
//   reversal   : cancels `reversalOf`; the original record stays untouched
// Net position = deposits + pocket payments + settlements paid
//                - assigned expense share - settlements received
// ---------------------------------------------------------------------------
const emptyStat = () => ({ deposited: 0, paidPocket: 0, share: 0, settlePaid: 0, settleReceived: 0 })
export const netOf = (s) => round2(s.deposited + s.paidPocket + s.settlePaid - s.share - s.settleReceived)

export function sortEntries(entries) {
  return [...entries].sort((a, b) => (a.createdMs || 0) - (b.createdMs || 0) || String(a.id).localeCompare(String(b.id)))
}

export function replayLedger(entries = []) {
  const list = sortEntries(entries)
  const stats = {}
  const st = (u) => (stats[u] ||= emptyStat())
  const applied = {} // id -> { data, poolDelta, fx:[[uid,key,amount]] }
  const reversed = new Set()
  const effective = {}
  const timeline = {} // id -> { before, after } pool balance
  const revisionCount = {}
  let pool = 0

  const compute = (d) => {
    const amt = round2(toNum(d.amount))
    if (d.type === 'deposit') return { poolDelta: amt, fx: [[d.paidBy, 'deposited', amt]], poolUsed: 0 }
    if (d.type === 'settlement') return { poolDelta: 0, fx: [[d.paidBy, 'settlePaid', amt], [d.toUid, 'settleReceived', amt]], poolUsed: 0 }
    if (d.type === 'expense') {
      const used = d.useGroupPool === false ? 0 : round2(Math.min(Math.max(pool, 0), amt))
      const fx = [[d.paidBy, 'paidPocket', round2(amt - used)]]
      Object.entries(d.shares || {}).forEach(([u, v]) => fx.push([u, 'share', round2(toNum(v))]))
      return { poolDelta: -used, fx, poolUsed: used }
    }
    return null
  }
  const apply = (id, d) => {
    const c = compute(d)
    if (!c) return
    pool = round2(pool + c.poolDelta)
    c.fx.forEach(([u, k, v]) => { if (u) st(u)[k] = round2(st(u)[k] + v) })
    applied[id] = { data: d, ...c }
    effective[id] = { ...d, poolUsed: c.poolUsed }
  }
  const unapply = (id) => {
    const a = applied[id]
    if (!a) return
    pool = round2(pool - a.poolDelta)
    a.fx.forEach(([u, k, v]) => { if (u) st(u)[k] = round2(st(u)[k] - v) })
    delete applied[id]
  }

  list.forEach((e) => {
    const before = pool
    if (['deposit', 'expense', 'settlement'].includes(e.type)) apply(e.id, e)
    else if (e.type === 'revision') {
      const a = applied[e.revisionOf]
      if (a) {
        const base = a.data
        unapply(e.revisionOf)
        apply(e.revisionOf, { ...base, ...e.newData })
        revisionCount[e.revisionOf] = (revisionCount[e.revisionOf] || 0) + 1
      }
    } else if (e.type === 'reversal') {
      if (applied[e.reversalOf]) { unapply(e.reversalOf); reversed.add(e.reversalOf) }
    }
    timeline[e.id] = { before, after: pool }
  })

  const members = {}
  Object.entries(stats).forEach(([u, s]) => { members[u] = { ...s, net: netOf(s), paid: round2(s.deposited + s.paidPocket + s.settlePaid), due: Math.max(0, -netOf(s)), receivable: Math.max(0, netOf(s)) } })
  const active = Object.values(applied).map((a) => a.data)
  const totals = {
    deposits: round2(active.filter((d) => d.type === 'deposit').reduce((a, d) => a + toNum(d.amount), 0)),
    expenses: round2(active.filter((d) => d.type === 'expense').reduce((a, d) => a + toNum(d.amount), 0)),
    settlements: round2(active.filter((d) => d.type === 'settlement').reduce((a, d) => a + toNum(d.amount), 0)),
  }
  const nets = {}
  Object.entries(members).forEach(([u, m]) => { nets[u] = m.net })
  return { pool: round2(pool), members, totals, reversed, effective, timeline, revisionCount, suggestions: whoOwesWhom(nets), activeEntries: Object.entries(applied).map(([id, a]) => ({ ...a.data, id, poolUsed: a.poolUsed })) }
}

// Minimal "who pays whom" list from member net positions.
export function whoOwesWhom(nets) {
  const debtors = []
  const creditors = []
  Object.entries(nets).forEach(([u, v]) => { if (v < -0.009) debtors.push([u, -v]); else if (v > 0.009) creditors.push([u, v]) })
  debtors.sort((a, b) => b[1] - a[1]); creditors.sort((a, b) => b[1] - a[1])
  const out = []
  let i = 0, j = 0
  while (i < debtors.length && j < creditors.length) {
    const m = round2(Math.min(debtors[i][1], creditors[j][1]))
    if (m > 0) out.push({ from: debtors[i][0], to: creditors[j][0], amount: m })
    debtors[i][1] = round2(debtors[i][1] - m); creditors[j][1] = round2(creditors[j][1] - m)
    if (debtors[i][1] < 0.01) i++
    if (creditors[j][1] < 0.01) j++
  }
  return out
}

// Split an amount. mode: equal | selected (equal among chosen) | custom (amounts) | percent.
export function splitShares(amount, uids, mode, values = {}) {
  const total = round2(amount)
  const shares = {}
  if (!uids.length) throw new Error('কমপক্ষে একজন সদস্য নির্বাচন করুন।')
  if (mode === 'equal' || mode === 'selected') {
    const each = Math.floor((total / uids.length) * 100) / 100
    uids.forEach((u) => { shares[u] = each })
    shares[uids[0]] = round2(shares[uids[0]] + total - each * uids.length)
  } else if (mode === 'percent') {
    const pct = uids.reduce((a, u) => a + toNum(values[u]), 0)
    if (Math.abs(pct - 100) > 0.01) throw new Error(`শতকরা হারের যোগফল ১০০% হতে হবে (এখন ${round2(pct)}%)।`)
    uids.forEach((u) => { shares[u] = round2((total * toNum(values[u])) / 100) })
    fixRemainder(shares, total)
  } else {
    uids.forEach((u) => { shares[u] = round2(toNum(values[u])) })
    const s = round2(Object.values(shares).reduce((a, b) => a + b, 0))
    if (Math.abs(s - total) > 0.01) throw new Error(`সদস্যদের অংশের যোগফল (${s}) মোট খরচের (${total}) সমান হতে হবে।`)
  }
  Object.keys(shares).forEach((u) => { if (shares[u] <= 0) delete shares[u] })
  return shares
}
function fixRemainder(shares, total) {
  const keys = Object.keys(shares)
  if (!keys.length) return
  const diff = round2(total - Object.values(shares).reduce((a, b) => a + b, 0))
  const top = keys.reduce((a, b) => (shares[a] >= shares[b] ? a : b))
  shares[top] = round2(shares[top] + diff)
}
export function scaleShares(shares = {}, newAmount) {
  const old = Object.values(shares).reduce((a, b) => a + toNum(b), 0)
  if (!old) return shares
  const out = {}
  Object.entries(shares).forEach(([u, v]) => { out[u] = round2((toNum(v) / old) * newAmount) })
  fixRemainder(out, round2(newAmount))
  return out
}
