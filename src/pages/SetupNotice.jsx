export default function SetupNotice({ missing }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <div className="card max-w-md space-y-3 p-6 text-sm">
        <h1 className="text-xl font-bold text-brand-600">হিসাব খাতা - সেটআপ প্রয়োজন</h1>
        <p>Firebase কনফিগারেশন পাওয়া যায়নি। <code>.env</code> ফাইলে (বা Netlify Environment Variables-এ) নিচের মানগুলো দিন:</p>
        <ul className="list-disc pl-5 text-xs text-gray-600">{missing.map((k) => <li key={k}><code>VITE_FIREBASE_{k.replace(/([A-Z])/g, '_$1').toUpperCase()}</code></li>)}</ul>
        <p className="text-xs text-gray-500">তারপর <code>npm run dev</code> আবার চালু করুন।</p>
      </div>
    </div>
  )
}
