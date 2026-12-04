import { PRODUCT_COLORS } from '../utils/constants'
/** Chọn 1 trong các màu cơ bản (bấm lại để bỏ chọn). Giá trị lưu là tên màu, vd "Đen". */
export default function ColorPicker({ value, onChange }) {
  const known = PRODUCT_COLORS.some((c) => c.value === value)
  return (
    <div className="space-y-1">
      <div className="text-xs font-medium text-slate-500">Màu sắc{value ? `: ${value}` : ''}</div>
      <div className="flex flex-wrap gap-2">
        {PRODUCT_COLORS.map((c) => (
          <button type="button" key={c.value} title={c.value} aria-label={c.value} aria-pressed={value === c.value} onClick={() => onChange(value === c.value ? '' : c.value)}
            className={`h-8 w-8 rounded-full border border-slate-300 ${value === c.value ? 'ring-2 ring-slate-900 ring-offset-2' : ''}`} style={{ background: c.hex }} />))}
      </div>
      {value && !known && <div className="text-xs text-slate-500">Giá trị cũ “{value}” — chọn một màu ở trên để thay thế.</div>}
    </div>
  )
}
