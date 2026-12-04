import { useEffect, useState } from 'react'
/** Ô sửa giá tại chỗ: lưu khi rời ô hoặc nhấn Enter. */
export default function PriceInput({ value, onSave }) {
  const [v, setV] = useState(String(value ?? ''))
  useEffect(() => setV(String(value ?? '')), [value])
  const commit = () => { if (v !== '' && Number(v) !== Number(value)) onSave(Number(v)) }
  return (
    <div className="flex items-center gap-1">
      <input type="number" min="0" className="input !py-1" value={v} onChange={(e) => setV(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      <span className="text-xs text-slate-500">₫</span>
    </div>
  )
}
