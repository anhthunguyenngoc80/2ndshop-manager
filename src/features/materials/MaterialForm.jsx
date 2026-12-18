import { useEffect, useMemo, useState } from 'react'
import { Images, X } from 'lucide-react'
import { Field } from '../../components/ui'
import { materialTotal } from '../../utils/materials'
import { toISODate } from '../../utils/dates'
import { money } from '../../utils/format'

/** onSubmit({ ...fields, files, remove_paths }) */
export default function MaterialForm({ initial, submitting, onSubmit }) {
  const [f, setF] = useState({ name: '', quantity: 1, unit: 'm', unit_price: '', dim_length: '', dim_width: '', purchased_on: toISODate(new Date()), note: '', ...initial })
  const [files, setFiles] = useState([]), [removed, setRemoved] = useState([])
  const previews = useMemo(() => files.map((x) => ({ x, url: URL.createObjectURL(x) })), [files])
  useEffect(() => () => previews.forEach((p) => URL.revokeObjectURL(p.url)), [previews])
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))
  const old = (initial?.images || []).filter((i) => !removed.includes(i.path))
  const unit = f.unit || 'm'
  const thumb = (key, url, onRemove) => (
    <div key={key} className="relative h-20 w-20 overflow-hidden rounded-lg bg-slate-100"><img src={url} className="h-full w-full object-cover" />
      <button type="button" aria-label="Bỏ ảnh" onClick={onRemove} className="absolute right-0.5 top-0.5 rounded-full bg-black/60 p-0.5 text-white"><X size={12} /></button></div>
  )
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const { images, ...fields } = f; onSubmit({ ...fields, files, remove_paths: removed }) }}>
      <Field label="Tên vật liệu"><input required className="input" value={f.name} onChange={set('name')} placeholder="vd: Vải lụa, cúc áo, ren…" /></Field>
      <div className="space-y-2">
        <div className="text-xs font-medium text-slate-500">Hình ảnh vật liệu</div>
        <div className="flex flex-wrap gap-2">
          {old.map((i) => thumb(i.path, i.url, () => setRemoved((s) => [...s, i.path])))}
          {previews.map((p) => thumb(p.url, p.url, () => setFiles((s) => s.filter((x) => x !== p.x))))}
          <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed text-xs text-slate-400"><Images size={18} />Thêm ảnh<input hidden type="file" accept="image/*" multiple onChange={(e) => { setFiles((s) => [...s, ...e.target.files]); e.target.value = '' }} /></label>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Field label="Số lượng"><input required type="number" min="0.01" step="any" className="input" value={f.quantity} onChange={set('quantity')} /></Field>
        <Field label="Đơn vị"><input className="input" value={f.unit || ''} onChange={set('unit')} placeholder="m" /></Field>
        <Field label={`Giá nhập / ${unit} (₫)`}><input required type="number" min="0" className="input" value={f.unit_price} onChange={set('unit_price')} /></Field>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Field label={`Dài (${unit})`}><input type="number" min="0" step="any" className="input" value={f.dim_length ?? ''} onChange={set('dim_length')} placeholder="vd: 3" /></Field>
        <Field label={`Rộng (${unit})`}><input type="number" min="0" step="any" className="input" value={f.dim_width ?? ''} onChange={set('dim_width')} placeholder="vd: 1.5" /></Field>
      </div>
      <Field label="Ngày nhập"><input required type="date" className="input" value={f.purchased_on} onChange={set('purchased_on')} /></Field>
      <Field label="Ghi chú (không bắt buộc)"><input className="input" value={f.note || ''} onChange={set('note')} /></Field>
      <div className="flex justify-between rounded-lg bg-slate-50 p-3 text-sm"><span>Thành tiền (tính vào chi phí vốn)</span><b>{money(materialTotal(f))}</b></div>
      <button className="btn-primary w-full" disabled={submitting}>{submitting ? 'Đang lưu…' : 'Lưu'}</button>
    </form>
  )
}