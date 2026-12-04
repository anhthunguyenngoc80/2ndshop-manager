import { useState } from 'react'
import { Check } from 'lucide-react'
import { useAsync } from '../hooks/useAsync'
import { tagService } from '../services/tagService'
import { Select } from './ui'
import { coverOf, money } from '../utils/format'

/** Chọn nhiều sản phẩm có sẵn: tìm theo mã sản phẩm, lọc theo tag. value = mảng id. */
export default function ProductPicker({ products, value, onChange }) {
  const { data: tags } = useAsync(tagService.list)
  const [q, setQ] = useState(''), [tag, setTag] = useState('all')
  const activeTag = tag !== 'all' && tags?.some((t) => t.id === tag) ? tag : 'all' // tag đã bị xóa → về "Tất cả"
  const shown = products.filter((p) => (activeTag === 'all' || (p.product_tags || []).some((t) => t.tag_id === activeTag)) && (!q || (p.code || '').toLowerCase().includes(q.toLowerCase())))
  const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id])
  const allSelected = shown.length > 0 && shown.every((p) => value.includes(p.id))
  const toggleAll = () => onChange(allSelected ? value.filter((id) => !shown.some((p) => p.id === id)) : [...new Set([...value, ...shown.map((p) => p.id)])])
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="text-xs font-medium text-slate-500">Chọn sản phẩm ({value.length} đã chọn)</div>
        {!!shown.length && <button type="button" className="text-xs text-blue-600" onClick={toggleAll}>{allSelected ? 'Bỏ chọn' : 'Chọn tất cả'} ({shown.length})</button>}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <input className="input" placeholder="Tìm theo mã sản phẩm…" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select options={{ all: 'Tất cả tag', ...Object.fromEntries((tags || []).map((t) => [t.id, t.name])) }} value={activeTag} onChange={(e) => setTag(e.target.value)} />
      </div>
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