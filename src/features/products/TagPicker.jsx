import { useState } from 'react'
import { X } from 'lucide-react'
import { useAsync } from '../../hooks/useAsync'
import { tagService } from '../../services/tagService'
import { run } from '../../lib/errors'
import { confirmDelete } from '../../utils/format'

/** Chọn nhiều tag có sẵn hoặc tạo tag mới ngay tại chỗ. value = mảng id tag. */
export default function TagPicker({ value, onChange }) {
  const { data: tags, reload } = useAsync(tagService.list)
  const [name, setName] = useState(''), [busy, setBusy] = useState(false), [manage, setManage] = useState(false)
  const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id])
  const add = async () => {
    if (!name.trim()) return
    setBusy(true)
    let tag
    const ok = await run(async () => { tag = await tagService.create(name) })
    setBusy(false)
    if (ok && tag) { setName(''); await reload(); if (!value.includes(tag.id)) onChange([...value, tag.id]) }
  }
  const remove = async (t) => {
    if (!confirmDelete(`Xóa tag "${t.name}"? Tag sẽ bị gỡ khỏi tất cả sản phẩm.`)) return
    if (await run(() => tagService.remove(t.id), 'Đã xóa tag')) { onChange(value.filter((x) => x !== t.id)); reload() }
  }
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="text-xs font-medium text-slate-500">Tag</div>
        {!!tags?.length && <button type="button" className="text-xs text-blue-600" onClick={() => setManage(!manage)}>{manage ? 'Xong' : 'Xóa tag'}</button>}
      </div>
      <div className="flex flex-wrap gap-1">
        {(tags || []).map((t) => (
          <div key={t.id} className={`flex items-center rounded-full border text-xs ${value.includes(t.id) ? 'border-slate-900 bg-slate-900 text-white' : 'bg-white'}`}>
            <button type="button" className={`py-0.5 pl-2 ${manage ? 'pr-1' : 'pr-2'}`} onClick={() => toggle(t.id)}>{t.name}</button>
            {manage && <button type="button" aria-label={`Xóa tag ${t.name}`} className="pr-1.5 text-red-500" onClick={() => remove(t)}><X size={12} /></button>}
          </div>))}
        {tags && !tags.length && <span className="text-xs text-slate-400">Chưa có tag — tạo tag mới bên dưới</span>}
      </div>
      <div className="flex gap-2">
        <input className="input" placeholder="Tạo tag mới…" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }} />
        <button type="button" className="btn-outline" disabled={busy} onClick={add}>Thêm</button>
      </div>
    </div>
  )
}