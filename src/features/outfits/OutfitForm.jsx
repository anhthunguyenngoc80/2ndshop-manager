import { useEffect, useMemo, useState } from 'react'
import { Check, Images, X } from 'lucide-react'
import { Field, Select } from '../../components/ui'
import { applyDiscount, sortedImages } from '../../services/outfitService'
import { coverOf, money, sum } from '../../utils/format'

const DISCOUNT = { percent: 'Giảm theo %', amount: 'Giảm số tiền (₫)' }
/** Tạo / sửa set: chọn sản phẩm có sẵn, ảnh mẫu mặc set, giảm giá khi mua theo set. */
export default function OutfitForm({ initial, products, submitting, onSubmit }) {
  const [f, setF] = useState({ name: initial?.name || '', note: initial?.note || '', discount_type: initial?.discount_type || 'percent', discount_value: initial?.discount_value ?? 0 })
  const [ids, setIds] = useState((initial?.outfit_items || []).map((i) => i.product_id))
  const [files, setFiles] = useState([]), [removed, setRemoved] = useState([]), [q, setQ] = useState('')
  const previews = useMemo(() => files.map((x) => ({ x, url: URL.createObjectURL(x) })), [files])
  useEffect(() => () => previews.forEach((p) => URL.revokeObjectURL(p.url)), [previews])
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))
  const byId = Object.fromEntries(products.map((p) => [p.id, p]))
  const shown = products.filter((p) => !q || (p.name || '').toLowerCase().includes(q.toLowerCase()) || (p.code || '').toLowerCase().includes(q.toLowerCase()))
  const { total, discount, final } = applyDiscount(sum(ids, (id) => byId[id]?.sale_price || 0), f.discount_type, f.discount_value)
  const toggle = (id) => setIds((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const oldImages = sortedImages(initial || {}).filter((m) => !removed.includes(m.id))
  const submit = (e) => { e.preventDefault(); onSubmit({ ...f, product_ids: ids, files, remove_image_ids: removed }) }
  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label="Tên set (không bắt buộc)"><input className="input" value={f.name} onChange={set('name')} placeholder="Để trống sẽ dùng mã set tự động" /></Field>
      <Field label="Ghi chú / ý tưởng"><textarea className="input" rows={2} value={f.note} onChange={set('note')} /></Field>

      <div className="space-y-2">
        <div className="text-xs font-medium text-slate-500">Chọn sản phẩm cho set ({ids.length} đã chọn)</div>
        <input className="input" placeholder="Tìm theo mã hoặc tên sản phẩm…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="grid max-h-60 grid-cols-3 gap-2 overflow-y-auto rounded-lg border p-2 sm:grid-cols-4">
          {shown.map((p) => (
            <button type="button" key={p.id} onClick={() => toggle(p.id)} className={`relative overflow-hidden rounded-lg border-2 text-left ${ids.includes(p.id) ? 'border-slate-900' : 'border-transparent'} ${p.status === 'sold' ? 'opacity-50' : ''}`}>
              <div className="aspect-square bg-slate-100">{coverOf(p) && <img src={coverOf(p)} className="h-full w-full object-cover" loading="lazy" />}</div>
              {p.code && <div className="px-1 pt-0.5 text-[10px] text-slate-400">{p.code}</div>}
              <div className="truncate px-1 text-[11px]">{p.name || 'Chưa đặt tên'}</div>
              <div className="px-1 pb-1 text-[11px] font-semibold">{money(p.sale_price)}</div>
              {ids.includes(p.id) && <span className="absolute right-1 top-1 rounded-full bg-slate-900 p-0.5 text-white"><Check size={12} /></span>}
            </button>))}
          {!shown.length && <div className="col-span-full py-4 text-center text-sm text-slate-400">Không có sản phẩm</div>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Field label="Giảm giá khi mua theo set"><Select options={DISCOUNT} value={f.discount_type} onChange={set('discount_type')} /></Field>
        <Field label={f.discount_type === 'percent' ? 'Giảm (%)' : 'Giảm (₫)'}><input type="number" min="0" max={f.discount_type === 'percent' ? 100 : undefined} className="input" value={f.discount_value} onChange={set('discount_value')} /></Field>
      </div>
      <div className="card space-y-1 bg-slate-50 p-3 text-sm">
        <div className="flex justify-between"><span>Tổng giá các sản phẩm</span><span>{money(total)}</span></div>
        <div className="flex justify-between"><span>Giảm giá</span><span>−{money(discount)}</span></div>
        <div className="flex justify-between font-semibold"><span>Giá set</span><span>{money(final)}</span></div>
      </div>

      <div className="space-y-2">
        <div className="text-xs font-medium text-slate-500">Ảnh mẫu mặc set</div>
        <div className="flex flex-wrap gap-2">
          {oldImages.map((m) => <Thumb key={m.id} url={m.url} onRemove={() => setRemoved((s) => [...s, m.id])} />)}
          {previews.map((p) => <Thumb key={p.url} url={p.url} onRemove={() => setFiles((s) => s.filter((x) => x !== p.x))} />)}
          <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed text-xs text-slate-400"><Images size={18} />Thêm ảnh<input hidden type="file" accept="image/*" multiple onChange={(e) => { setFiles((s) => [...s, ...e.target.files]); e.target.value = '' }} /></label>
        </div>
      </div>
      <button className="btn-primary w-full" disabled={submitting || !ids.length}>{submitting ? 'Đang lưu…' : initial ? 'Lưu thay đổi' : 'Tạo set'}</button>
    </form>
  )
}
const Thumb = ({ url, onRemove }) => (
  <div className="relative h-20 w-20 overflow-hidden rounded-lg bg-slate-100"><img src={url} className="h-full w-full object-cover" />
    <button type="button" aria-label="Bỏ ảnh" onClick={onRemove} className="absolute right-0.5 top-0.5 rounded-full bg-black/60 p-0.5 text-white"><X size={12} /></button></div>
)