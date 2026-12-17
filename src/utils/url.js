export function safeExternalUrl(raw) {
  if (!raw || typeof raw !== 'string') return ''
  try {
    const u = new URL(raw.trim())
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : ''
  } catch {
    return ''
  }
}

export function safeInternalPath(raw, fallback = '/') {
  if (!raw || typeof raw !== 'string') return fallback
  const s = raw.trim()
  if (!s.startsWith('/') || s.startsWith('//') || s.includes('\\')) return fallback
  return s
}
