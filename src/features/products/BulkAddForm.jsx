import { useEffect, useMemo, useState } from 'react'
import { Images, X } from 'lucide-react'
import { Field } from '../../components/ui'
import TagPicker from './TagPicker'
import { chunk } from '../../services/productService'

/** onSubmit({ files, perProduct, namePrefix, fields }) phải trả về danh sách file lỗi (để thử lại). */
export default function BulkAddForm({ progress, onSubmit }) {
  const [files, setFiles] = useState([])
  const [f, setF] = useState({ perProduct: 1, sale_price: '', namePrefix: '', category: '', brand: '', tag_ids: [], cost_price: '', quantity: 1, is_published: false })
  const busy = !!progress
  const previews = useMemo(() => files.map((x) => ({ x, url: URL.createObjectURL(x) })), [files])
  useEffect(() => () => previews.forEach((p) => URL.revokeObjectURL(p.url)), [previews])
  const per = Math.max(1, Number(f.perProduct) || 1)
  const groups = chunk(previews, per)
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))
  const text = (k, label, type = 'text', extra = {}) => <Field label={label}><input className="input" type={type} value={f[k]} onChange={set(k)} disabled={busy} {...extra} /></Field>
  const submit = async (e) => {
    e.preventDefault()
    const { perProduct, namePrefix, ...fields } = f
    const left = await onSubmit({ files, perProduct: per, namePrefix: namePrefix.trim(), fields })
    setFiles(left || [])
  }
  const last = files.length % per
  return (
    <form onSubmit={submit} className="space-y-3">
      <label className={`btn-outline w-full cursor-pointer ${busy ? 'pointer-events-none opacity-50' : ''}`}>
        <Images size={16} />Chọn nhiều ảnh từ thư viện
        <input hidden type="file" accept="image/*" multiple onChange={(e) => { setFiles((s) => [...s, ...e.target.files]); e.target.value = '' }} />
      </label>
      <div className="grid grid-cols-2 gap-2">
        {text('perProduct', 'Số ảnh / 1 sản phẩm', 'number', { min: 1 })}
        {text('sale_price', 'Giá bán chung (₫)', 'number', { min: 0 })}
        {text('namePrefix', 'Tên chung (tự đánh số)')}
        {text('category', 'Danh mục')}
        {text('brand', 'Thương hiệu (brand)')}
        {text('cost_price', 'Giá nhập chung (₫)', 'number', { min: 0 })}
        {text('quantity', 'Số lượng mỗi sản phẩm', 'number', { min: 1 })}
      </div>
      <TagPicker value={f.tag_ids} onChange={(v) => setF((s) => ({ ...s, tag_ids: v }))} />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" disabled={busy} checked={f.is_published} onChange={(e) => setF((s) => ({ ...s, is_published: e.target.checked }))} />Đăng bán cho khách xem</label>

      {!!files.length && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <b>{files.length} ảnh → {groups.length} sản phẩm</b>
            <button type="button" className="text-red-600" disabled={busy} onClick={() => setFiles([])}>Xóa hết</button>
          </div>
          {last > 0 && per > 1 && <div className="text-xs text-amber-600">Sản phẩm cuối chỉ có {last} ảnh (ảnh còn lại).</div>}
          <div className="max-h-64 space-y-2 overflow-y-auto rounded-lg border p-2">
            {groups.map((g, i) => (
              <div key={g[0].url} className="flex items-center gap-2">
                <span className="w-10 shrink-0 text-xs text-slate-500">SP {i + 1}</span>
                <div className="flex flex-wrap gap-1">{g.map((p) => (
                  <div key={p.url} className="relative h-14 w-14 overflow-hidden rounded bg-slate-100">
                    <img src={p.url} className="h-full w-full object-cover" />
                    {!busy && <button type="button" aria-label="Bỏ ảnh" className="absolute right-0 top-0 rounded-bl bg-black/60 p-0.5 text-white" onClick={() => setFiles((s) => s.filter((x) => x !== p.x))}><X size={10} /></button>}
                  </div>))}</div>
              </div>))}
          </div>
        </div>)}

      {busy && <div className="space-y-1"><div className="h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full bg-slate-900 transition-all" style={{ width: `${(progress.done / progress.total) * 100}%` }} /></div><div className="text-center text-xs text-slate-500">Đang lưu {progress.done}/{progress.total} sản phẩm… vui lòng không đóng trang</div></div>}
      <button className="btn-primary w-full" disabled={busy || !files.length}>{busy ? 'Đang lưu…' : `Lưu ${groups.length || ''} sản phẩm`}</button>
    </form>
  )
}