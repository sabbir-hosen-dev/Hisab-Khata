// NOTE: VITE_ variables are public in the browser. Never upload passwords, bank
// credentials or other sensitive documents to ImgBB.
const ALLOWED = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
const MAX_MB = 8

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => { URL.revokeObjectURL(url); resolve(img) }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('ছবি লোড করা যায়নি।')) }
    img.src = url
  })
}
export async function compressImage(file, maxSide = 1280, quality = 0.8) {
  if (!ALLOWED.includes(file.type)) throw new Error('শুধু JPG, PNG অথবা WebP ছবি দিন।')
  if (file.size > MAX_MB * 1024 * 1024) throw new Error(`ছবির সাইজ ${MAX_MB}MB-এর বেশি হতে পারবে না।`)
  const img = await loadImage(file)
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', quality))
  if (!blob) throw new Error('ছবি কম্প্রেস করা যায়নি।')
  return blob
}
export async function uploadImage(file, onProgress) {
  const key = import.meta.env.VITE_IMGBB_API_KEY || import.meta.env.VITE_IMGBB_KEY
  if (!key) throw new Error('ImgBB API Key কনফিগার করা নেই (VITE_IMGBB_API_KEY বা VITE_IMGBB_KEY)।')
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new Error('Network Error: ইন্টারনেট নেই।')
  const blob = await compressImage(file)
  return new Promise((resolve, reject) => {
    const fd = new FormData()
    fd.append('image', blob, `hisab_khata_${Date.now()}.jpg`)
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `https://api.imgbb.com/1/upload?key=${encodeURIComponent(key)}`)
    xhr.upload.onprogress = (e) => { if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100)) }
    xhr.onload = () => {
      try {
        const json = JSON.parse(xhr.responseText)
        if (xhr.status >= 200 && xhr.status < 300 && json.success) resolve(json.data.display_url)
        else reject(new Error(json?.error?.message || 'Upload Failed: ছবি আপলোড ব্যর্থ হয়েছে।'))
      } catch { reject(new Error('Upload Failed: ছবি আপলোড ব্যর্থ হয়েছে।')) }
    }
    xhr.onerror = () => reject(new Error('Upload Failed: নেটওয়ার্ক সমস্যা।'))
    xhr.send(fd)
  })
}
