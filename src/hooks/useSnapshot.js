import { useEffect, useState } from 'react'
import { onSnapshot } from 'firebase/firestore'

// Generic realtime hook. `factory` returns a Query, a DocumentReference, or null (to skip).
export function useSnapshot(factory, deps) {
  const [state, setState] = useState({ data: null, loading: true, error: null })
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const ref = factory()
    if (!ref) { setState({ data: null, loading: false, error: null }); return undefined }
    setState((s) => ({ ...s, loading: true, error: null }))
    const isDoc = ref.type === 'document'
    return onSnapshot(
      ref,
      (snap) => setState({ data: isDoc ? (snap.exists() ? { id: snap.id, ...snap.data() } : null) : snap.docs.map((d) => ({ id: d.id, ...d.data() })), loading: false, error: null }),
      (error) => setState({ data: null, loading: false, error }),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])
  return { ...state, retry: () => setTick((t) => t + 1) }
}
