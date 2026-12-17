import { useRef, useState } from 'react'
import { Camera, Image as ImageIcon, Loader2, X } from 'lucide-react'
import ImageCropper from './ImageCropper'
import { uploadImage } from '../../services/imgbb/uploadImage'

// Upload to ImgBB with compression, progress, preview, remove and (optionally) crop. A failed upload never blocks saving.
export default function ImagePicker({ value, onChange, label = 'ছবি যোগ করুন (ঐচ্ছিক)', round = false, crop = false }) {
  const [progress, setProgress] = useState(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(null)
  const gallery = useRef(null)
  const camera = useRef(null)
  const send = async (file) => {
    setError(''); setProgress(0)
    try { onChange(await uploadImage(file, setProgress)) } catch (err) { setError(err.message) } finally { setProgress(null) }
  }
  const pick = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (crop) setPending(file); else send(file)
  }
  const uploading = progress !== null
  return (
    <div className="mb-3">
      {label && <span className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">{label}</span>}
      {value ? (
        <div className="relative inline-block">
          <img src={value} alt="প্রিভিউ" className={`h-24 w-24 border border-gray-200 object-cover dark:border-gray-700 ${round ? 'rounded-full' : 'rounded-xl'}`} />
          <button type="button" onClick={() => onChange('')} className="absolute -end-2 -top-2 rounded-full bg-rose-600 p-1 text-white shadow" aria-label="ছবি সরান"><X className="h-3.5 w-3.5" /></button>
        </div>
      ) : uploading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-300 px-4 py-3 text-sm text-gray-500 dark:border-gray-700"><Loader2 className="h-4 w-4 animate-spin text-brand-600" />আপলোড হচ্ছে… {progress}%</div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => gallery.current?.click()} className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-300 px-3 py-3 text-sm text-gray-500 dark:border-gray-700"><ImageIcon className="h-4 w-4 text-brand-600" />গ্যালারি</button>
          <button type="button" onClick={() => camera.current?.click()} className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-300 px-3 py-3 text-sm text-gray-500 dark:border-gray-700"><Camera className="h-4 w-4 text-brand-600" />ক্যামেরা</button>
        </div>
      )}
      <input ref={gallery} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pick} />
      <input ref={camera} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="hidden" onChange={pick} />
      {error && <p className="mt-1 text-xs text-rose-500">{error} ছবি ছাড়াই সংরক্ষণ করা যাবে।</p>}
      {pending && <ImageCropper file={pending} round={round} onCancel={() => setPending(null)} onDone={(f) => { setPending(null); send(f) }} />}
    </div>
  )
}
