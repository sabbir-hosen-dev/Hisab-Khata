import { useCallback, useEffect, useRef, useState } from 'react'
import { RotateCw } from 'lucide-react'
import Modal from './Modal'

const VIEW = 280
// Canvas cropper: drag to reposition, slider to zoom, button to rotate. Output is a 512x512 JPEG file.
export default function ImageCropper({ file, round = true, onCancel, onDone }) {
  const canvas = useRef(null)
  const drag = useRef(null)
  const [img, setImg] = useState(null)
  const [zoom, setZoom] = useState(1)
  const [rot, setRot] = useState(0)
  const [off, setOff] = useState({ x: 0, y: 0 })
  const [err, setErr] = useState('')
  useEffect(() => {
    const url = URL.createObjectURL(file)
    const im = new Image()
    im.onload = () => setImg(im)
    im.onerror = () => setErr('ছবি লোড করা যায়নি।')
    im.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])
  const draw = useCallback((ctx, size) => {
    if (!img) return
    const k = size / VIEW
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, size, size)
    ctx.save()
    ctx.translate(size / 2 + off.x * k, size / 2 + off.y * k)
    ctx.rotate((rot * Math.PI) / 180)
    const s = (size / Math.min(img.width, img.height)) * zoom
    ctx.drawImage(img, (-img.width * s) / 2, (-img.height * s) / 2, img.width * s, img.height * s)
    ctx.restore()
  }, [img, zoom, rot, off])
  useEffect(() => { const c = canvas.current; if (c) draw(c.getContext('2d'), VIEW) }, [draw])
  const down = (e) => { drag.current = { x: e.clientX, y: e.clientY, ox: off.x, oy: off.y }; e.currentTarget.setPointerCapture?.(e.pointerId) }
  const move = (e) => { if (drag.current) setOff({ x: drag.current.ox + e.clientX - drag.current.x, y: drag.current.oy + e.clientY - drag.current.y }) }
  const up = () => { drag.current = null }
  const done = () => {
    const out = document.createElement('canvas')
    out.width = 512; out.height = 512
    draw(out.getContext('2d'), 512)
    out.toBlob((b) => (b ? onDone(new File([b], 'photo.jpg', { type: 'image/jpeg' })) : setErr('ছবি প্রস্তুত করা যায়নি।')), 'image/jpeg', 0.9)
  }
  return (
    <Modal title="ছবি ক্রপ করুন" onClose={onCancel} footer={<div className="grid grid-cols-2 gap-2"><button type="button" className="btn btn-ghost" onClick={onCancel}>বাতিল</button><button type="button" className="btn btn-primary" disabled={!img} onClick={done}>ব্যবহার করুন</button></div>}>
      {err && <p className="mb-2 text-xs text-rose-500">{err}</p>}
      <div className="mx-auto mb-4 overflow-hidden bg-gray-100 dark:bg-gray-800" style={{ width: VIEW, height: VIEW, borderRadius: round ? '9999px' : '16px', touchAction: 'none' }}>
        <canvas ref={canvas} width={VIEW} height={VIEW} className="cursor-grab active:cursor-grabbing" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs text-gray-500">জুম</span>
        <input type="range" min="1" max="4" step="0.02" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="flex-1 accent-emerald-600" aria-label="জুম" />
        <button type="button" className="btn btn-ghost !p-2" onClick={() => setRot((r) => (r + 90) % 360)} aria-label="ঘোরান"><RotateCw className="h-4 w-4" /></button>
      </div>
      <p className="mt-2 text-center text-[11px] text-gray-400">ছবি টেনে সঠিক অবস্থানে আনুন</p>
    </Modal>
  )
}
