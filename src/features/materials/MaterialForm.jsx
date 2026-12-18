import { useState } from 'react'
import { Field } from '../../components/ui'
import { materialTotal } from '../../utils/materials'
import { toISODate } from '../../utils/dates'
import { money } from '../../utils/format'

export default function MaterialForm({ initial, submitting, onSubmit }) {
  const [f, setF] = useState({ name: '', quantity: 1, unit: '', unit_price: '', purchased_on: toISODate(new Date()), note: '', ...initial })
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); onSubmit(f) }}>
      <Field label="Tên vật liệu"><input required className="input" value={f.name} onChange={set('name')} placeholder="vd: Vải lụa, cúc áo, ren…" /></Field>
      <div className="grid grid-cols-3 gap-2">
        <Field label="Số lượng"><input required type="number" min="0.01" step="any" className="input" value={f.quantity} onChange={set('quantity')} /></Field>
        <Field label="Đơn vị"><input className="input" value={f.unit || ''} onChange={set('unit')} placeholder="m, cuộn…" /></Field>
        <Field label="Giá nhập / đơn vị (₫)"><input required type="number" min="0" className="input" value={f.unit_price} onChange={set('unit_price')} /></Field>
      </div>
      <Field label="Ngày nhập"><input required type="date" className="input" value={f.purchased_on} onChange={set('purchased_on')} /></Field>
      <Field label="Ghi chú (không bắt buộc)"><input className="input" value={f.note || ''} onChange={set('note')} /></Field>
      <div className="flex justify-between rounded-lg bg-slate-50 p-3 text-sm"><span>Thành tiền (tính vào chi phí vốn)</span><b>{money(materialTotal(f))}</b></div>
      <button className="btn-primary w-full" disabled={submitting}>{submitting ? 'Đang lưu…' : 'Lưu'}</button>
    </form>
  )
}
