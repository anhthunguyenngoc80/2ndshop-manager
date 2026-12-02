import { useMemo, useState } from 'react'
import { Download, FileText, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAsync } from '../hooks/useAsync'
import { designService, formatSize } from '../services/designService'
import { run } from '../lib/errors'
import { Spinner, Empty, Modal, Field, PageHeader } from '../components/ui'
import ImageViewer from '../components/ImageViewer'
import DesignUploadForm from '../features/designs/DesignUploadForm'
import { dateVN, confirmDelete } from '../utils/format'

function EditForm({ design, submitting, onSubmit }) {
  const [f, setF] = useState({ title: design.title, note: design.note || '' })
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); onSubmit(f) }}>
      <Field label="Tên bản vẽ"><input required className="input" maxLength={120} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
      <Field label="Ghi chú"><textarea className="input" rows={3} maxLength={500} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
      <button className="btn-primary w-full" disabled={submitting}>{submitting ? 'Đang lưu…' : 'Lưu'}</button>
    </form>
  )
}

export default function DesignsPage() {
  const { data, loading, reload } = useAsync(designService.list)
  const [q, setQ] = useState(''), [adding, setAdding] = useState(false), [progress, setProgress] = useState(null)
  const [editing, setEditing] = useState(null), [saving, setSaving] = useState(false), [viewer, setViewer] = useState(null)
  const list = useMemo(() => (data || []).filter((d) => !q || d.title.toLowerCase().includes(q.toLowerCase())), [data, q])
  const images = list.filter((d) => d.file_type === 'image')

  const upload = async (payload) => {
    setProgress({ done: 0, total: payload.items.length })
    let res
    const ok = await run(async () => { res = await designService.upload({ ...payload, onProgress: (done, total) => setProgress({ done, total }) }) })
    setProgress(null); reload()
    if (!ok || !res) return payload.items
    if (res.failed.length) { toast.warning(`Đã tải ${res.created} file, ${res.failed.length} file lỗi: ${res.failed[0].reason}`); return res.failed.map((x) => ({ file: x.file, title: x.title })) }
    toast.success(`Đã tải lên ${res.created} bản vẽ`); setAdding(false); return []
  }
  const saveEdit = async (f) => { setSaving(true); const ok = await run(() => designService.update(editing.id, f), 'Đã lưu'); setSaving(false); if (ok) { setEditing(null); reload() } }
  const del = async (d) => { if (confirmDelete(`Xóa bản vẽ "${d.title}"?`)) { await run(() => designService.remove(d), 'Đã xóa bản vẽ'); reload() } }
  const download = (d) => run(async () => { const a = document.createElement('a'); a.href = await designService.downloadUrl(d); a.download = d.file_name; document.body.appendChild(a); a.click(); a.remove() })

  return (
    <>
      <PageHeader title="Bản vẽ thiết kế"><button className="btn-primary" onClick={() => setAdding(true)}><Plus size={16} />Tải lên</button></PageHeader>
      <div className="relative mb-4 sm:max-w-sm"><Search size={16} className="absolute left-3 top-3 text-slate-400" /><input className="input pl-9" placeholder="Tìm theo tên…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {loading ? <Spinner /> : !list.length ? <Empty text={data?.length ? 'Không tìm thấy bản vẽ' : 'Chưa có bản vẽ. Nhấn Tải lên để thêm.'} /> : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{list.map((d) => (
          <div key={d.id} className="card overflow-hidden">
            {d.file_type === 'image'
              ? <button className="block aspect-[4/3] w-full cursor-zoom-in bg-slate-100" onClick={() => setViewer({ index: images.findIndex((x) => x.id === d.id) })}><img src={d.url} alt={d.title} loading="lazy" className="h-full w-full object-cover" /></button>
              : <a href={d.url} target="_blank" rel="noreferrer" className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-1 bg-slate-100 text-slate-500"><FileText size={36} /><span className="text-xs">PDF · bấm để mở</span></a>}
            <div className="space-y-1 p-2">
              <div className="truncate text-sm font-medium" title={d.title}>{d.title}</div>
              <div className="text-xs text-slate-500">{dateVN(d.created_at)} · {formatSize(d.size_bytes)}</div>
              {d.note && <div className="line-clamp-2 text-xs text-slate-500">{d.note}</div>}
              <div className="flex gap-1 pt-1">
                <button className="btn-outline flex-1 !py-1 text-xs" onClick={() => download(d)}><Download size={14} />Tải về</button>
                <button className="btn-outline !px-2 !py-1" aria-label="Sửa" onClick={() => setEditing(d)}><Pencil size={14} /></button>
                <button className="btn-outline !px-2 !py-1 text-red-600" aria-label="Xóa" onClick={() => del(d)}><Trash2 size={14} /></button>
              </div>
            </div>
          </div>))}</div>)}
      {adding && <Modal title="Tải lên bản vẽ thiết kế" onClose={() => !progress && setAdding(false)}><DesignUploadForm progress={progress} onSubmit={upload} /></Modal>}
      {editing && <Modal title="Sửa bản vẽ" onClose={() => setEditing(null)}><EditForm design={editing} submitting={saving} onSubmit={saveEdit} /></Modal>}
      {viewer && viewer.index >= 0 && <ImageViewer items={images.map((d) => ({ url: d.url, type: 'image' }))} index={viewer.index} onChange={(i) => setViewer({ index: i })} onClose={() => setViewer(null)} />}
    </>
  )
}
