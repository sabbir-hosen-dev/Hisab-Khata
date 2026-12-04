import { useRef, useState } from 'react'
import { Camera, Loader2, X } from 'lucide-react'
import { uploadImage } from '../../services/imgbb/uploadImage'

// Upload to ImgBB with compression, progress, preview and remove. A failed upload never blocks saving.
export default function ImagePicker({ value, onChange, label = 'ছবি যোগ করুন (ঐচ্ছিক)', round = false }) {
  const [progress, setProgress] = useState(null)
  const [error, setError] = useState('')
  const input = useRef(null)
  const pick = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setError(''); setProgress(0)
    try { onChange(await uploadImage(file, setProgress)) } catch (err) { setError(err.message) } finally { setProgress(null); if (input.current) input.current.value = '' }
  }
  const uploading = progress !== null
  return (
    <div className="mb-3">
      <span className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">{label}</span>
      {value ? (
        <div className="relative inline-block">
          <img src={value} alt="প্রিভিউ" className={`h-24 w-24 border border-gray-200 object-cover dark:border-gray-700 ${round ? 'rounded-full' : 'rounded-xl'}`} />
          <button type="button" onClick={() => onChange('')} className="absolute -right-2 -top-2 rounded-full bg-rose-600 p-1 text-white shadow" aria-label="ছবি সরান"><X className="h-3.5 w-3.5" /></button>
        </div>
      ) : (
        <button type="button" disabled={uploading} onClick={() => input.current?.click()} className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-300 px-4 py-3 text-sm text-gray-500 dark:border-gray-700">
          {uploading ? <><Loader2 className="h-4 w-4 animate-spin text-brand-600" />আপলোড হচ্ছে… {progress}%</> : <><Camera className="h-4 w-4 text-brand-600" />ছবি নির্বাচন করুন (JPG, PNG, WebP)</>}
        </button>
      )}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pick} />
      {error && <p className="mt-1 text-xs text-rose-500">{error} ছবি ছাড়াই সংরক্ষণ করা যাবে।</p>}
    </div>
  )
}
