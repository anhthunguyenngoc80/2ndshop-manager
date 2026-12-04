import { useState } from 'react'
import { Check } from 'lucide-react'
import { coverOf, money } from '../utils/format'

/** Chọn nhiều sản phẩm có sẵn, tìm theo mã sản phẩm. value = mảng id. */
export default function ProductPicker({ products, value, onChange }) {
  const [q, setQ] = useState('')
  const shown = products.filter((p) => !q || (p.code || '').toLowerCase().includes(q.toLowerCase()))
  const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id])
  return (
    <div className="space-y-2">
      <div className="text-xs font-medium text-slate-500">Chọn sản phẩm ({value.length} đã chọn)</div>
      <input className="input" placeholder="Tìm theo mã sản phẩm…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="grid max-h-60 grid-cols-3 gap-2 overflow-y-auto rounded-lg border p-2 sm:grid-cols-4">
        {shown.map((p) => (
          <button type="button" key={p.id} onClick={() => toggle(p.id)} className={`relative overflow-hidden rounded-lg border-2 text-left ${value.includes(p.id) ? 'border-slate-900' : 'border-transparent'} ${p.status === 'sold' ? 'opacity-50' : ''}`}>
            <div className="aspect-square bg-slate-100">{coverOf(p) && <img src={coverOf(p)} className="h-full w-full object-cover" loading="lazy" />}</div>
            <div className="truncate px-1 pt-0.5 text-[11px] font-medium">{p.code}</div>
            <div className="px-1 pb-1 text-[11px] text-slate-500">{money(p.sale_price)}</div>
            {value.includes(p.id) && <span className="absolute right-1 top-1 rounded-full bg-slate-900 p-0.5 text-white"><Check size={12} /></span>}
          </button>))}
        {!shown.length && <div className="col-span-full py-4 text-center text-sm text-slate-400">Không có sản phẩm</div>}
      </div>
    </div>
  )
}
