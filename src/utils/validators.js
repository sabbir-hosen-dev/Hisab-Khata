import { z } from 'zod'
export const loginSchema = z.object({ email: z.string().trim().email('সঠিক ইমেইল দিন'), password: z.string().min(6, 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষর') })
export const registerSchema = loginSchema.extend({ fullName: z.string().trim().min(2, 'পূর্ণ নাম দিন').max(80) })
export const groupSchema = z.object({ name: z.string().trim().min(2, 'গ্রুপের নাম কমপক্ষে ২ অক্ষর').max(60), description: z.string().max(200).optional() })
// Returns { ok, data, error } with the first readable error message.
export function check(schema, value) {
  const r = schema.safeParse(value)
  return r.success ? { ok: true, data: r.data, error: '' } : { ok: false, data: null, error: r.error.issues[0]?.message || 'তথ্য সঠিক নয়' }
}

export function parseAmount(raw, { min = 0.01, max = 1e12, allowZero = false } = {}) {
  const s = String(raw ?? '').trim()
  if (!s || !/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s)) return { ok: false, value: NaN }
  const n = Number(s)
  if (!Number.isFinite(n)) return { ok: false, value: NaN }
  if (allowZero ? n < 0 : n < min) return { ok: false, value: n }
  if (n > max) return { ok: false, value: n }
  return { ok: true, value: Math.round((n + Number.EPSILON) * 100) / 100 }
}
