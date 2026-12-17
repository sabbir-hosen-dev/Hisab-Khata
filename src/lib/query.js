import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'

// Tiny stale-while-revalidate query cache. Keys are arrays; key[0] is the "domain" used for invalidation.
const store = new Map()
const bus = new EventTarget()
let sync = { lastSyncAt: null, lastError: null, inflight: 0 }
const syncSubs = new Set()
const emitSync = (patch) => { sync = { ...sync, ...patch }; syncSubs.forEach((f) => f()) }
export const useSyncStatus = () => useSyncExternalStore((cb) => { syncSubs.add(cb); return () => syncSubs.delete(cb) }, () => sync)

export function invalidate(...domains) { domains.forEach((d) => bus.dispatchEvent(new CustomEvent('inv', { detail: d }))) }
export const invalidateAll = () => bus.dispatchEvent(new CustomEvent('inv', { detail: '*' }))
export const clearQueryCache = () => { store.clear(); emitSync({ lastSyncAt: null, lastError: null, inflight: 0 }) }

export function useQuery(key, fetcher, { enabled = true, interval = 0 } = {}) {
  const k = JSON.stringify(key)
  const domain = key[0]
  const [state, setState] = useState(() => { const c = store.get(k); return { data: c ?? null, error: null, loading: enabled && !c, fetching: enabled } })
  const fetchRef = useRef(fetcher)
  fetchRef.current = fetcher
  const alive = useRef(true)
  const seq = useRef(0)
  const prevKey = useRef(k)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])

  useEffect(() => {
    if (prevKey.current !== k) {
      prevKey.current = k
      seq.current += 1
      const c = store.get(k)
      setState({ data: c ?? null, error: null, loading: enabled && !c, fetching: enabled })
    }
  }, [k, enabled])

  const run = useCallback(async () => {
    const my = ++seq.current
    setState((s) => ({ ...s, fetching: true, error: null }))
    emitSync({ inflight: sync.inflight + 1 })
    try {
      const data = await fetchRef.current()
      if (my === seq.current) {
        store.set(k, data)
        if (alive.current) setState({ data, error: null, loading: false, fetching: false })
      }
      emitSync({ lastSyncAt: new Date(), lastError: null, inflight: Math.max(0, sync.inflight - 1) })
    } catch (e) {
      if (alive.current && my === seq.current) setState((s) => ({ ...s, error: e, loading: false, fetching: false }))
      emitSync({ lastError: e?.message || 'Error', inflight: Math.max(0, sync.inflight - 1) })
    }
  }, [k])

  useEffect(() => { if (enabled) run() }, [enabled, run])
  useEffect(() => {
    const h = (e) => { if (enabled && (e.detail === '*' || e.detail === domain)) run() }
    bus.addEventListener('inv', h)
    return () => bus.removeEventListener('inv', h)
  }, [enabled, domain, run])
  useEffect(() => {
    const sec = Number(interval)
    if (!enabled || !Number.isFinite(sec) || sec <= 0) return undefined
    const ms = Math.max(5, sec) * 1000
    const t = setInterval(() => { if (document.visibilityState === 'visible' && navigator.onLine) run() }, ms)
    return () => clearInterval(t)
  }, [enabled, interval, run])
  return { ...state, refetch: run }
}
