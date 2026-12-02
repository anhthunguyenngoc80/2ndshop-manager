import { useEffect, useMemo, useState } from 'react'
import { FileText, Upload, X } from 'lucide-react'
import { Field } from '../../components/ui'
import { DESIGN_ACCEPT, defaultTitle, formatSize, validateFile } from '../../services/designService'

/** onSubmit({ items:[{file,title}], note }) phải trả về danh sách [{file,title}] bị lỗi để thử lại. */
export default function DesignUploadForm({ progress, onSubmit }) {
  const [items, setItems] = useState([]) // [{ id, file, title }]
  const [note, setNote] = useState('')
  const busy = !!progress
  const previews = useMemo(() => items.map((it) => ({ ...it, url: it.file.type.startsWith('image/') ? URL.createObjectURL(it.file) : null, error: validateFile(it.file) })), [items])
  useEffect(() => () => previews.forEach((p) => p.url && URL.revokeObjectURL(p.url)), [previews])
  const add = (files) => setItems((s) => [...s, ...[...files].map((file) => ({ id: crypto.randomUUID(), file, title: defaultTitle(file) }))])
  const setTitle = (id, title) => setItems((s) => s.map((x) => (x.id === id ? { ...x, title } : x)))
  const hasError = previews.some((p) => p.error)
  const submit = async (e) => {
    e.preventDefault()
    const left = await onSubmit({ items: items.map(({ file, title }) => ({ file, title })), note })
    setItems((left || []).map((x) => ({ id: crypto.randomUUID(), file: x.file, title: x.title })))
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <label className={`btn-outline w-full cursor-pointer ${busy ? 'pointer-events-none opacity-50' : ''}`}>
        <Upload size={16} />Chọn file bản vẽ (ảnh hoặc PDF, nhiều file)
        <input hidden type="file" accept={DESIGN_ACCEPT} multiple onChange={(e) => { add(e.target.files); e.target.value = '' }} />
      </label>
      {!!previews.length && (
        <div className="max-h-72 space-y-2 overflow-y-auto rounded-lg border p-2">
          {previews.map((p) => (
            <div key={p.id} className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded bg-slate-100 text-slate-400">{p.url ? <img src={p.url} className="h-full w-full object-cover" /> : <FileText size={20} />}</div>
                <input className="input" value={p.title} disabled={busy} maxLength={120} onChange={(e) => setTitle(p.id, e.target.value)} aria-label="Tên bản vẽ" />
                <span className="shrink-0 text-xs text-slate-400">{formatSize(p.file.size)}</span>
                {!busy && <button type="button" aria-label="Bỏ file" onClick={() => setItems((s) => s.filter((x) => x.id !== p.id))}><X size={16} /></button>}
              </div>
              {p.error && <div className="text-xs text-red-600">{p.error}</div>}
            </div>))}
        </div>)}
      <Field label="Ghi chú chung (không bắt buộc)"><textarea className="input" rows={2} maxLength={500} value={note} disabled={busy} onChange={(e) => setNote(e.target.value)} /></Field>
      {busy && <div className="space-y-1"><div className="h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full bg-slate-900 transition-all" style={{ width: `${(progress.done / progress.total) * 100}%` }} /></div><div className="text-center text-xs text-slate-500">Đang tải {progress.done}/{progress.total} file… vui lòng không đóng trang</div></div>}
      {hasError && <div className="text-xs text-red-600">Hãy bỏ các file không hợp lệ trước khi tải lên.</div>}
      <button className="btn-primary w-full" disabled={busy || !items.length || hasError}>{busy ? 'Đang tải…' : `Tải lên ${items.length || ''} file`}</button>
    </form>
  )
}
