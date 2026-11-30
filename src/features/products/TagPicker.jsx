import { useState } from 'react'
import { useAsync } from '../../hooks/useAsync'
import { tagService } from '../../services/tagService'
import { run } from '../../lib/errors'

/** Chọn nhiều tag có sẵn hoặc tạo tag mới ngay tại chỗ. value = mảng id tag. */
export default function TagPicker({ value, onChange }) {
  const { data: tags, reload } = useAsync(tagService.list)
  const [name, setName] = useState(''), [busy, setBusy] = useState(false)
  const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id])
  const add = async () => {
    if (!name.trim()) return
    setBusy(true)
    let tag
    const ok = await run(async () => { tag = await tagService.create(name) })
    setBusy(false)
    if (ok && tag) { setName(''); await reload(); if (!value.includes(tag.id)) onChange([...value, tag.id]) }
  }
  return (
    <div className="space-y-2">
      <div className="text-xs font-medium text-slate-500">Tag</div>
      <div className="flex flex-wrap gap-1">
        {(tags || []).map((t) => <button type="button" key={t.id} onClick={() => toggle(t.id)} className={`rounded-full border px-2 py-0.5 text-xs ${value.includes(t.id) ? 'border-slate-900 bg-slate-900 text-white' : 'bg-white'}`}>{t.name}</button>)}
        {tags && !tags.length && <span className="text-xs text-slate-400">Chưa có tag — tạo tag mới bên dưới</span>}
      </div>
      <div className="flex gap-2">
        <input className="input" placeholder="Tạo tag mới…" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }} />
        <button type="button" className="btn-outline" disabled={busy} onClick={add}>Thêm</button>
      </div>
    </div>
  )
}
