# হিসাব খাতা — Frontend (React + Vite + Tailwind)

*তোমার হিসাব, তোমার নিয়ন্ত্রণে.* Talks only to the Express/MongoDB API in `backend.zip`. Firebase is used **only for login** (Email/Password + Google).

## Run
```bash
npm install
cp .env.example .env     # VITE_API_URL + Firebase web config + (optional) ImgBB key
npm run dev              # http://localhost:5173
npm run build && npm run preview
```
Firebase Console → Authentication → enable **Email/Password** and **Google**; add your Vercel/Netlify domain to *Authorized domains*.
Without `.env` the app shows a setup screen instead of crashing.

## Deploy
* **Vercel:** import the repo, framework *Vite*, add the env variables (`vercel.json` handles SPA routing).
* **Netlify:** build `npm run build`, publish `dist` (`netlify.toml` included).
Set `VITE_API_URL` to your Render API URL and add the site URL to the backend `CORS_ORIGINS`.

## Structure
```
src/config       firebase (auth only)
src/services     api client (token, retry, timeouts), imgbb upload
src/lib          query cache (stale-while-revalidate), app lock
src/contexts     Auth, App (settings/profile), Lock
src/components   ui (CustomSelect, SelectWithOther, Modal, Form…), layout, charts, dashboard, transactions, personal, groups, settings
src/pages        auth, dashboard, personal, kitab, groups, reports, notifications, settings
```

## Features
Dashboard (balance, trend with previous-period line, donut with drill-down, cash-flow, budget rings, savings, debts, heat-map, month comparison, groups, কিতাব, quick actions, filters, customizable sections) •
Personal: income/expense (separate forms), accounts + transfers, search/filter/sort/pagination, trash/restore, duplicate, receipts, debts with partial payments, budgets (month/week/custom), savings goals, recurring (incl. custom interval) •
হিসাব কিতাব: independent ledgers, given/received, reports + export •
Groups: wallet/pocket accounting, deposits, withdrawals, expenses (equal/custom/percent), refunds, settlements, adjustments, edit/void with audit trail, members & roles, join by code/link with approval, friends & two-member groups, reports/export •
Global "অন্যান্য → custom value" modal, themed CustomSelect, Sonner toasts •
Settings center (profile/account, appearance, language/region, dashboard, financial, notifications + reminders, group & কিতাব prefs, security: app-lock PIN/biometric + sessions, backup/restore/export/sync/storage/activity, help, about) • PWA + offline page.

## Limitations
* Translations (বাংলা/English/العربية) cover navigation, titles, common buttons and settings; the rest of the UI is Bangla.
* Offline: new transactions cannot be saved (by design, to keep balances correct).
* App lock protects the UI on this device only; it is not account security.
* No QR invite (code and link only).
