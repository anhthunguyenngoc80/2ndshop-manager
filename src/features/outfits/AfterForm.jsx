import { useEffect, useMemo, useState } from 'react'
import { Images } from 'lucide-react'
import { Field } from '../../components/ui'
/** Ảnh + mô tả "sau biến đổi" của một sản phẩm trong set. */
export default function AfterForm({ item, submitting, onSubmit, onClear }) {
  const [file, setFile] = useState(null), [note, setNote] = useState(item.after_note || '')
  const url = useMemo(() => (file ? URL.createObjectURL(file) : item.after_url), [file, item.after_url])
  useEffect(() => () => { if (file) URL.revokeObjectURL(url) }, [file, url])
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); onSubmit({ file, note }) }}>
      <div className="aspect-square max-h-64 w-full overflow-hidden rounded-xl bg-slate-100">{url ? <img src={url} className="h-full w-full object-contain" /> : <div className="flex h-full items-center justify-center text-sm text-slate-400">Chưa có ảnh sau biến đổi</div>}</div>
      <label className="btn-outline w-full cursor-pointer"><Images size={16} />{url ? 'Đổi ảnh' : 'Chọn ảnh'}<input hidden type="file" accept="image/*" onChange={(e) => { setFile(e.target.files[0] || null); e.target.value = '' }} /></label>
      <Field label="Biến đổi gì? (vd: cắt ngắn, thêm đai, nhuộm…)"><input className="input" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} /></Field>
      <div className="flex gap-2"><button className="btn-primary flex-1" disabled={submitting}>{submitting ? 'Đang lưu…' : 'Lưu'}</button>{(item.after_url || item.after_note) && <button type="button" className="btn-danger" onClick={onClear}>Xóa biến đổi</button>}</div>
    </form>
  )
}
