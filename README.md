# হিসাব খাতা (Hisab Khata)

React + Vite + Tailwind + Firebase (Spark/Free) + ImgBB দিয়ে তৈরি মোবাইল-ফার্স্ট PWA। ব্যক্তিগত হিসাব, ধার-দেনা, বাজেট/সঞ্চয়/নিয়মিত লেনদেন, রিপোর্ট, নোটিফিকেশন এবং যৌথ গ্রুপ হিসাব (Append-only ledger, Reversal, Settlement)।

## চালু করার ধাপ
1. `npm install`
2. `cp .env.example .env` — Firebase ও ImgBB কী বসান
3. Firebase Console: Authentication-এ Email/Password ও Google চালু করুন; Firestore Database তৈরি করুন; `firestore.rules` পেস্ট করে Publish করুন (অথবা `firebase deploy --only firestore`)
4. Authentication → Settings → Authorized domains-এ আপনার Netlify ডোমেইন যোগ করুন
5. `npm run dev` / `npm run build`
6. Netlify: Build `npm run build`, Publish `dist`; Environment Variables-এ `.env`-এর ৭টি VITE_ ভেরিয়েবল দিন

কোনো Composite Index লাগে না (সব সর্টিং ক্লায়েন্ট-সাইডে)।

## নকশা ও সীমাবদ্ধতা (Spark plan, Cloud Functions নেই)
- ব্যালেন্স ইউজার ডকুমেন্টে সংরক্ষিত এবং `runTransaction`-এ লেনদেনের সাথে একসাথে আপডেট হয়। Rules ক্লায়েন্টের পাঠানো সংখ্যা সার্ভারে যাচাই করতে পারে না।
- ব্যক্তিগত ডিলিট = Soft delete (ট্র্যাশ) + Restore।
- গ্রুপ লেনদেন Append-only: হার্ড ডিলিট নিষিদ্ধ; সংশোধন = এডিট অনুরোধ (এডমিন অনুমোদন) বা Reversal।
- গ্রুপে যোগ দিতে `groupInvites` ডকুমেন্টের কোড লাগে; গ্রুপ ডকুমেন্ট শুধু সদস্যরা পড়তে পারে।
- সঞ্চয়ে জমা দিলে ব্যালেন্স কমে `totalSavings` বাড়ে (আয়/ব্যয়ে ধরা হয় না)।
- `VITE_` কী (ImgBB সহ) ব্রাউজারে প্রকাশ্য — সংবেদনশীল ডকুমেন্ট আপলোড করবেন না।
- ধার-দেনার পরিশোধ ব্যক্তিগত ব্যালেন্সে স্বয়ংক্রিয়ভাবে যুক্ত হয় না।
# Hisab-Khata
# Hisab-Khata
