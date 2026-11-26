export const pad = (n) => String(n).padStart(2, '0');

// UTC নয়, ডিভাইসের লোকাল তারিখ/সময় (বাংলাদেশে রাত ১২টা–ভোর ৬টায় তারিখ ভুল হওয়া এড়াতে)
export const localDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const localMonth = (d = new Date()) => localDate(d).slice(0, 7);
export const localTime = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

export const parseLocalDate = (s) => {
  if (!s) return null;
  if (s?.toDate) return s.toDate();
  if (typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const formatCurrency = (amount = 0, currency = 'BDT', hidden = false) => {
  if (hidden) return '৳ ••••••';
  const num = Number(amount) || 0;
  const symbol = currency === 'BDT' ? '৳' : currency;
  const formatted = new Intl.NumberFormat('bn-BD', {
    minimumFractionDigits: Math.abs(num) % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(num));
  return `${num < 0 ? '-' : ''}${symbol}${formatted}`;
};

export const generateTransactionId = (prefix = 'TXN') => {
  const d = new Date();
  const datePart = `${String(d.getFullYear()).slice(2)}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const randomPart = Math.random().toString(36).substring(2, 8).toUpperCase().padEnd(6, '0');
  return `${prefix}-${datePart}-${randomPart}`;
};

export const formatDateBn = (dateInput) => {
  const date = parseLocalDate(dateInput);
  if (!date) return '';
  return new Intl.DateTimeFormat('bn-BD', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
};

export const formatDateTimeBn = (ts) => {
  const date = ts?.toDate ? ts.toDate() : ts ? new Date(ts) : null;
  if (!date || Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('bn-BD', {
    day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
  }).format(date);
};

export const tsMillis = (v) => (v?.toMillis ? v.toMillis() : v ? new Date(v).getTime() || 0 : 0);
export const round2 = (n) => Number((Number(n) || 0).toFixed(2));
