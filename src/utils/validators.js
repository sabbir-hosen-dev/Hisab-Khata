import { z } from 'zod'
export const amountSchema = z.coerce.number({ invalid_type_error: 'সঠিক টাকার পরিমাণ দিন' }).positive('টাকার পরিমাণ ০-এর বেশি হতে হবে').max(1e10, 'পরিমাণ অনেক বেশি')
export const personalTxSchema = z.object({
  amount: amountSchema,
  category: z.string().min(1, 'ক্যাটাগরি নির্বাচন করুন'),
  date: z.string().min(1, 'তারিখ দিন'),
  description: z.string().max(200).optional(),
})
export const debtSchema = z.object({
  personName: z.string().trim().min(1, 'ব্যক্তির নাম দিন').max(80),
  totalAmount: amountSchema,
  issueDate: z.string().min(1, 'তারিখ দিন'),
})
export const groupSchema = z.object({ name: z.string().trim().min(2, 'গ্রুপের নাম কমপক্ষে ২ অক্ষর').max(60), description: z.string().max(200).optional() })
export const loginSchema = z.object({ email: z.string().trim().email('সঠিক ইমেইল দিন'), password: z.string().min(6, 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষর') })
export const registerSchema = loginSchema.extend({ fullName: z.string().trim().min(2, 'পূর্ণ নাম দিন').max(80) })
// Returns { ok, data, error } with the first readable error message.
export function check(schema, value) {
  const r = schema.safeParse(value)
  return r.success ? { ok: true, data: r.data, error: '' } : { ok: false, data: null, error: r.error.issues[0]?.message || 'তথ্য সঠিক নয়' }
}
