import { useEffect, useMemo, useState } from 'react'
import { Images, X } from 'lucide-react'
import { Field } from '../../components/ui'
import { sortedItemImages } from '../../services/outfitService'

/** Ghi chú + nhiều ảnh "sau biến đổi" của một sản phẩm trong set. */
export default function AfterForm({ item, submitting, onSubmit, onClear }) {
  const [files, setFiles] = useState([]), [removed, setRemoved] = useState([]), [note, setNote] = useState(item.after_note || '')
  const previews = useMemo(() => files.map((x) => ({ x, url: URL.createObjectURL(x) })), [files])
  useEffect(() => () => previews.forEach((p) => URL.revokeObjectURL(p.url)), [previews])
  const old = sortedItemImages(item).filter((m) => !removed.includes(m.id))
  const hasAny = !!(item.after_note || item.outfit_item_images?.length)
  const thumb = (key, url, onRemove) => (
    <div key={key} className="relative h-20 w-20 overflow-hidden rounded-lg bg-slate-100"><img src={url} className="h-full w-full object-cover" />
      <button type="button" aria-label="Bỏ ảnh" onClick={onRemove} className="absolute right-0.5 top-0.5 rounded-full bg-black/60 p-0.5 text-white"><X size={12} /></button></div>
  )
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); onSubmit({ files, remove_ids: removed, note }) }}>
      <Field label="Ghi chú biến đổi (vd: cắt ngắn, thêm đai, nhuộm…)"><textarea className="input" rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      <div className="space-y-2">
        <div className="text-xs font-medium text-slate-500">Ảnh sau biến đổi (thêm được nhiều ảnh)</div>
        <div className="flex flex-wrap gap-2">
          {old.map((m) => thumb(m.id, m.url, () => setRemoved((s) => [...s, m.id])))}
          {previews.map((p) => thumb(p.url, p.url, () => setFiles((s) => s.filter((x) => x !== p.x))))}
          <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed text-xs text-slate-400"><Images size={18} />Thêm ảnh<input hidden type="file" accept="image/*" multiple onChange={(e) => { setFiles((s) => [...s, ...e.target.files]); e.target.value = '' }} /></label>
        </div>
      </div>
      <div className="flex gap-2"><button className="btn-primary flex-1" disabled={submitting}>{submitting ? 'Đang lưu…' : 'Lưu'}</button>{hasAny && <button type="button" className="btn-danger" onClick={onClear}>Xóa biến đổi</button>}</div>
    </form>
  )
}