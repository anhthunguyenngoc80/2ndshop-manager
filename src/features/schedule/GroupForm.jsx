import { useState } from 'react'
import { Field, Select } from '../../components/ui'
import ProductPicker from '../../components/ProductPicker'
import { SCHEDULE_STATUS } from '../../utils/constants'

/** Tạo / sửa nhóm sản phẩm và (tùy chọn) lên lịch đăng bán cho cả nhóm. */
export default function GroupForm({ group, defaultDate = '', products, submitting, onSubmit, onDelete }) {
  const [f, setF] = useState({ scheduled_date: group?.scheduled_date || defaultDate, status: group?.status || 'planned', note: group?.note || '' })
  const [ids, setIds] = useState((group?.product_group_items || []).map((i) => i.product_id))
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); onSubmit({ ...f, product_ids: ids }) }}>
      <ProductPicker products={products} value={ids} onChange={setIds} />
      <Field label="Ngày đăng bán (không bắt buộc)">
        <div className="flex gap-2"><input type="date" className="input" value={f.scheduled_date} onChange={set('scheduled_date')} />{f.scheduled_date && <button type="button" className="btn-outline shrink-0" onClick={() => setF((s) => ({ ...s, scheduled_date: '' }))}>Bỏ ngày</button>}</div>
      </Field>
      {f.scheduled_date && <Field label="Trạng thái"><Select options={SCHEDULE_STATUS} value={f.status} onChange={set('status')} /></Field>}
      <Field label="Nội dung cần đăng (không bắt buộc)"><textarea className="input" rows={3} value={f.note} onChange={set('note')} /></Field>
      <div className="flex gap-2">
        <button className="btn-primary flex-1" disabled={submitting || !ids.length}>{submitting ? 'Đang lưu…' : group ? 'Lưu thay đổi' : 'Tạo nhóm'}</button>
        {onDelete && <button type="button" className="btn-danger" onClick={onDelete}>Xóa nhóm</button>}
      </div>
    </form>
  )
}
