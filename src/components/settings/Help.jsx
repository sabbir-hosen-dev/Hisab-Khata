import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Chips, ErrorBox, Field, Segmented } from '../ui/Form'
import { notify } from '../ui/toastApi'
import { api, errMsg } from '../../services/api'

const FAQ = [
  ['আমার ব্যালেন্স কীভাবে হিসাব হয়?', 'সব সক্রিয় অ্যাকাউন্টের প্রারম্ভিক ব্যালেন্স + আয় − ব্যয় ± ট্রান্সফার। ট্রান্সফার আয়/ব্যয় নয়। সঞ্চয় লক্ষ্যের টাকা "ব্যবহারযোগ্য ব্যালেন্স" থেকে আলাদা দেখানো হয়।'],
  ['গ্রুপ ওয়ালেট ও ব্যক্তিগত পকেটের পার্থক্য কী?', 'ওয়ালেট থেকে খরচ হলে ওয়ালেট কমে। কেউ নিজের পকেট থেকে দিলে ওয়ালেট কমে না; বাকি সদস্যদের কাছে তার পাওনা তৈরি হয়। ওয়ালেট ও সদস্যদের পাওনা-দেনা আলাদা হিসাব।'],
  ['গ্রুপের ভুল লেনদেন কীভাবে ঠিক করব?', 'Owner/Admin লেনদেন সম্পাদনা করতে বা বাতিল (void) করতে পারেন। আগের মান ইতিহাসে থাকে এবং সব ব্যালেন্স নতুন করে হিসাব হয়।'],
  ['গ্রুপ মুছলে কি হিসাব হারাবে?', 'না। গ্রুপ কখনো স্থায়ীভাবে মোছা হয় না; আর্কাইভ/মুছলে নতুন লেনদেন বন্ধ হয়, ইতিহাস সংরক্ষিত থাকে। প্রাক্তন সদস্যরাও তাদের সময়ের ইতিহাস দেখতে পারেন।'],
  ['"অন্যান্য" নির্বাচন করলে কী হয়?', 'আপনি নিজের মান লিখে সংরক্ষণ করতে পারেন; সেটি পরে ওই ড্রপডাউনে আপনার জন্য স্থায়ীভাবে থাকে। সেটিংস → আর্থিক পছন্দ থেকে নাম বদলানো বা (অব্যবহৃত হলে) মুছা যায়।'],
  ['অফলাইনে কি লেনদেন যোগ করা যায়?', 'না। ভুল ব্যালেন্স এড়াতে অফলাইনে নতুন লেনদেন সংরক্ষণ করা যায় না; ইন্টারনেট এলে আবার চেষ্টা করুন।'],
  ['ব্যাকআপ রিস্টোর করলে বিদ্যমান ডেটা কি মুছে যাবে?', 'না। রিস্টোর শুধু নতুন রেকর্ড যুক্ত করে; আগে থেকে থাকা কোনো রেকর্ড বদলায় না বা মুছে না।'],
]
const NOTES = ['v2.0 — নতুন সার্ভার (Node.js + MongoDB), হিসাব কিতাব, একাধিক অ্যাকাউন্ট ও ট্রান্সফার, নতুন গ্রুপ ওয়ালেট সিস্টেম, বন্ধু ও দুজনের গ্রুপ, উন্নত ড্যাশবোর্ড ও চার্ট, সেটিংস সেন্টার, ব্যাকআপ/রিস্টোর, অ্যাপ লক।']

export default function Help({ initial = 'faq' }) {
  const [tab, setTab] = useState(initial)
  const [open, setOpen] = useState(-1)
  const [f, setF] = useState({ type: 'feedback', message: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const send = async (e) => {
    e.preventDefault()
    if (f.message.trim().length < 5) return setError('কমপক্ষে ৫ অক্ষর লিখুন।')
    setBusy(true); setError('')
    try { await api.post('/me/feedback', { type: f.type, message: f.message.trim(), page: window.location.pathname }); notify.success('ধন্যবাদ! আপনার বার্তা পাঠানো হয়েছে।'); setF({ ...f, message: '' }) } catch (err) { setError(errMsg(err)) } finally { setBusy(false) }
  }
  return (
    <div className="space-y-3">
      <Chips options={[['faq', 'সাধারণ প্রশ্ন'], ['feedback', 'মতামত / সমস্যা'], ['notes', 'নতুন কী'], ['legal', 'গোপনীয়তা ও শর্ত']]} value={tab} onChange={setTab} />
      {tab === 'faq' && <div className="card divide-y divide-gray-100 dark:divide-gray-800">{FAQ.map(([q, a], i) => (
        <div key={q}><button type="button" onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center justify-between gap-2 px-4 py-3 text-start text-sm font-medium" aria-expanded={open === i}>{q}<ChevronDown className={`h-4 w-4 shrink-0 transition ${open === i ? 'rotate-180' : ''}`} /></button>{open === i && <p className="px-4 pb-3 text-xs leading-relaxed text-gray-600 dark:text-gray-400">{a}</p>}</div>))}</div>}
      {tab === 'feedback' && (
        <form onSubmit={send} className="card p-4" noValidate><ErrorBox>{error}</ErrorBox>
          <Segmented className="mb-3" value={f.type} onChange={(v) => setF({ ...f, type: v })} options={[['feedback', 'মতামত'], ['problem', 'সমস্যা জানান', 'danger']]} />
          <Field label="আপনার বার্তা"><textarea className="input min-h-[120px]" maxLength={2000} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></Field>
          <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'পাঠানো হচ্ছে…' : 'পাঠান'}</button>
          <p className="mt-2 text-[11px] text-gray-500">বার্তা অ্যাপের সার্ভারে সংরক্ষিত হয়; কোনো ইমেইল বা ফোন সাপোর্ট লাইন কনফিগার করা নেই।</p></form>
      )}
      {tab === 'notes' && <div className="card space-y-2 p-4 text-xs">{NOTES.map((n) => <p key={n}>{n}</p>)}</div>}
      {tab === 'legal' && (
        <div className="card space-y-2 p-4 text-xs leading-relaxed text-gray-600 dark:text-gray-400">
          <p className="text-sm font-bold text-gray-900 dark:text-gray-100">গোপনীয়তা নীতি (সংক্ষেপে)</p>
          <p>আপনার ব্যক্তিগত আর্থিক ডেটা সার্ভারের ডাটাবেসে শুধু আপনার অ্যাকাউন্টের সাথে যুক্ত থাকে এবং অন্য কেউ দেখতে পারে না। গ্রুপের লেনদেন কেবল ওই গ্রুপের সদস্যরা দেখেন। আমরা আপনার ডেটা বিক্রি বা বিজ্ঞাপনে ব্যবহার করি না।</p>
          <p>ছবি ImgBB সার্ভারে আপলোড হয়; সংবেদনশীল নথি আপলোড করবেন না। লগইন Firebase Authentication দ্বারা পরিচালিত।</p>
          <p className="pt-1 text-sm font-bold text-gray-900 dark:text-gray-100">ব্যবহারের শর্ত (সংক্ষেপে)</p>
          <p>অ্যাপটি হিসাব রাখার সহায়ক টুল; এটি আর্থিক বা আইনি পরামর্শ নয়। প্রবেশ করানো তথ্যের সঠিকতার দায়িত্ব ব্যবহারকারীর।</p>
          <p className="text-[11px] text-gray-400">এটি সংক্ষিপ্ত সাধারণ বিবরণ; প্রকাশ করার আগে আপনার নিজস্ব আইনি পরামর্শ অনুযায়ী চূড়ান্ত পাঠ্য বসান।</p>
        </div>
      )}
    </div>
  )
}

export function About() {
  return (
    <div className="card space-y-2 p-5 text-center text-sm">
      <h3 className="text-xl font-bold text-brand-600">হিসাব খাতা</h3>
      <p className="text-xs text-gray-500">তোমার হিসাব, তোমার নিয়ন্ত্রণে</p>
      <p>সংস্করণ <b>2.0.0</b></p>
      <p className="text-[11px] text-gray-500">React • Express • MongoDB • Firebase Authentication</p>
    </div>
  )
}
