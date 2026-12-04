# হিসাব খাতা — Frontend

> Backend (Firestore Security Rules, indexes, deploy config) is in the separate `hisab-khata-backend.zip`. Deploy the backend first, then run this frontend.

Mobile-first personal finance + shared group accounting web app.
**React + Vite + Tailwind • Firebase Auth/Firestore (Spark, no Cloud Functions) • ImgBB • Netlify • $0/month**

## 1. Setup
```bash
npm install
cp .env.example .env     # fill the 7 values
npm run dev
```
Without `.env` the app shows a setup screen instead of crashing.

### Firebase Console
1. Authentication → enable **Email/Password** and **Google**. Add your Netlify domain under *Authorized domains*.
2. Firestore Database → create → deploy the rules from `hisab-khata-backend.zip` (see its README).
3. No composite indexes are required (all queries are equality-only; sorting happens in the app).

### ImgBB
Get a key at https://api.imgbb.com and set `VITE_IMGBB_API_KEY`. Keys prefixed `VITE_` are public in the browser — never upload sensitive documents.

### Netlify
Push to GitHub → Import → build `npm run build`, publish `dist` (already in `netlify.toml`) → add the 7 env variables → deploy.

## 2. Features
**Personal:** income/expense (add, edit with history, soft-delete to Trash, restore, archive log), categories (31 defaults + custom), receipt upload, search/filters/sort/pagination, debts (receivable/payable, partial payments, overdue), monthly & category budgets (80%/100% alerts), savings goals (never counted as income), recurring transactions (due reminder + confirm, duplicate-safe), balance hide/show.
**Groups:** create, invite code / invite link / invite by email, join requests, roles (Owner/Admin/Member), deposits, expenses (pool-first then pocket; equal / selected / custom / percent split), settlements with "who pays whom", **append-only ledger** (no edit/delete), Reversal (never delete), Edit Request → approval creates a revision entry (original untouched), full audit/activity log, archive group, leave/remove (history kept).
**Reports:** daily/weekly/monthly/yearly/custom ranges; all/income/expense/category/debt/savings/group-member/group-ledger; export CSV, Excel (.xls), PDF via Print.
**Also:** in-app notifications (+ preferences), dashboard with charts and previous-month comparison, dark mode, currency, profile photo, password change, PWA manifest + offline fallback page.

## 3. Architecture notes (important)
- **No stored balances.** Personal balance and every group balance are derived from transactions (`utils/finance.js`, `utils/ledger.js`). Clients can never corrupt a balance.
- **Group ledger replay** is deterministic: ordered by `createdMs`, then id. Pool usage for an expense is computed during replay, so concurrent writers stay consistent.
- **Net position** = deposits + pocket payments + settlements paid − assigned share − settlements received.
- **Idempotency:** every financial write uses a deterministic/unique document id inside a Firestore transaction → double-taps/retries can never duplicate (`Duplicate Transaction`). Reversal id = `REV_<txId>`, so an entry can only be reversed once.
- **Offline:** financial writes are blocked while offline (no fake "saved"); a basic offline page is cached by `sw.js`.
- **Security rules** enforce personal-data isolation, group membership/roles, append-only ledger (`update/delete: false`) and admin-only reversal/revision.

## 4. Known limits (Spark plan / by design)
- Rules cannot recompute balances; the ledger is the source of truth and balances are always derived.
- Join by code needs Owner/Admin approval (no auto-join). Owner is notified; admins see requests in the Members tab.
- Invitations by email only work for users who already registered.
- Excel export is an HTML-based `.xls`; PDF export uses the browser's Print → Save as PDF (keeps Bengali fonts correct).
- Group reports show names only for current/past members present in the group.
- Language switch (বাংলা/English) is not included; UI is Bangla.
- Account deletion is not included (history must stay intact for group members).
- Not compiled in the build environment (no network) — run `npm install && npm run build` once to confirm.
