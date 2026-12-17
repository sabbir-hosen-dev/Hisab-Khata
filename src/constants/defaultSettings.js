// Mirrors backend/src/lib/settings.js (the server is the source of truth and validates every change).
export const DASH_SECTIONS = ['balance', 'summary', 'trend', 'breakdown', 'cashflow', 'budget', 'savings', 'debts', 'heatmap', 'comparison', 'groups', 'kitab', 'recent']
export const DASH_LABELS = { balance: 'ব্যালেন্স কার্ড', summary: 'সারসংক্ষেপ ও অন্তর্দৃষ্টি', trend: 'আয় বনাম ব্যয় (ট্রেন্ড)', breakdown: 'ক্যাটাগরি বিশ্লেষণ', cashflow: 'ক্যাশ ফ্লো (৬ মাস)', budget: 'বাজেট', savings: 'সঞ্চয় লক্ষ্য', debts: 'ধার-দেনা', heatmap: 'খরচের হিটম্যাপ', comparison: 'মাসের তুলনা', groups: 'গ্রুপ হিসাব', kitab: 'হিসাব কিতাব', recent: 'সাম্প্রতিক লেনদেন' }
export const DEFAULT_SETTINGS = {
  appearance: { theme: 'light', accent: 'green', customAccent: '#059669', fontSize: 'md', density: 'comfortable', reducedMotion: false, animations: true },
  region: { language: 'bn', currency: 'BDT', currencySymbol: '৳', numberFormat: 'bn', dateFormat: 'DD/MM/YYYY', timeFormat: '12h', firstDayOfWeek: 6, timeZone: 'Asia/Dhaka' },
  dashboard: { range: 'month', sections: DASH_SECTIONS.map((id) => ({ id, visible: true })) },
  financial: { defaultAccountId: '', defaultCategoryExpense: '', defaultCategoryIncome: '', defaultPaymentMethod: 'Cash', defaultRange: 'month', confirmExpense: false, showNote: true, showReceipt: true, decimals: 2, hideBalance: false },
  notifications: { enabled: true, personal: true, group: true, groupInvites: true, groupSettlement: true, budget: true, savings: true, debt: true, kitab: true, backup: true, browser: false },
  groupPrefs: { defaultTab: 'overview', showMemberBalances: true, activityVisible: true, settlementReminder: true },
  kitab: { sort: 'newest', range: 'all', groupByCategory: false, defaultNote: '', exportFormat: 'csv', entryReminder: false },
  reminders: [],
  sync: { auto: true, intervalSec: 60 },
  backup: { lastBackupAt: null, lastBackupBytes: 0 },
}
export const ACCENTS = {
  green: { 50: '236 253 245', 100: '209 250 229', 500: '16 185 129', 600: '5 150 105', 700: '4 120 87', 900: '6 78 59' },
  blue: { 50: '239 246 255', 100: '219 234 254', 500: '59 130 246', 600: '37 99 235', 700: '29 78 216', 900: '30 58 138' },
  purple: { 50: '250 245 255', 100: '243 232 255', 500: '168 85 247', 600: '147 51 234', 700: '126 34 206', 900: '88 28 135' },
  orange: { 50: '255 247 237', 100: '255 237 213', 500: '249 115 22', 600: '234 88 12', 700: '194 65 12', 900: '124 45 18' },
  teal: { 50: '240 253 250', 100: '204 251 241', 500: '20 184 166', 600: '13 148 136', 700: '15 118 110', 900: '19 78 74' },
}
const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const mix = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t)).join(' ')
export function customPalette(hex) {
  const base = /^#[0-9a-fA-F]{6}$/.test(hex) ? hexToRgb(hex) : [5, 150, 105]
  return { 50: mix(base, [255, 255, 255], 0.92), 100: mix(base, [255, 255, 255], 0.82), 500: mix(base, [255, 255, 255], 0.15), 600: base.join(' '), 700: mix(base, [0, 0, 0], 0.18), 900: mix(base, [0, 0, 0], 0.55) }
}
export const deepMerge = (base, patch) => {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return patch === undefined ? base : patch
  const out = { ...base }
  for (const [k, v] of Object.entries(patch)) { if (v !== undefined) out[k] = v && typeof v === 'object' && !Array.isArray(v) && base && typeof base[k] === 'object' && base[k] !== null ? deepMerge(base[k], v) : v }
  return out
}
