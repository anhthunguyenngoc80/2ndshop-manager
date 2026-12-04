import { X } from 'lucide-react'
import { PRODUCT_COLORS } from '../utils/constants'

/** Chọn nhiều màu cơ bản (bấm lại để bỏ chọn). value / onChange dùng mảng tên màu, vd ["Đen", "Trắng"]. */
export default function ColorPicker({ value = [], onChange }) {
  const toggle = (v) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v])
  const legacy = value.filter((v) => !PRODUCT_COLORS.some((c) => c.value === v)) // màu cũ nhập tay
  return (
    <div className="space-y-1">
      <div className="text-xs font-medium text-slate-500">Màu sắc{value.length ? `: ${value.join(', ')}` : ''} <span className="font-normal text-slate-400">(chọn được nhiều màu)</span></div>
      <div className="flex flex-wrap gap-2">
        {PRODUCT_COLORS.map((c) => (
          <button type="button" key={c.value} title={c.value} aria-label={c.value} aria-pressed={value.includes(c.value)} onClick={() => toggle(c.value)}
            className={`h-8 w-8 rounded-full border border-slate-300 ${value.includes(c.value) ? 'ring-2 ring-slate-900 ring-offset-2' : ''}`} style={{ background: c.hex }} />))}
      </div>
      {!!legacy.length && (
        <div className="flex flex-wrap items-center gap-1 text-xs text-slate-500">Màu cũ:
          {legacy.map((v) => <span key={v} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5">{v}<button type="button" aria-label={`Bỏ ${v}`} onClick={() => toggle(v)}><X size={12} /></button></span>)}
        </div>)}
    </div>
  )
}