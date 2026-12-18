import { useMemo, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { useAsync } from '../hooks/useAsync'
import { materialService } from '../services/materialService'
import { run } from '../lib/errors'
import { Spinner, Empty, Modal, PageHeader, Stat } from '../components/ui'
import ImageViewer from '../components/ImageViewer'
import MaterialForm from '../features/materials/MaterialForm'
import { materialTotal, materialSize } from '../utils/materials'
import { money, dateVN, sum, confirmDelete } from '../utils/format'

export default function MaterialsPage() {
  const { data, loading, reload } = useAsync(materialService.list)
  const [q, setQ] = useState(''), [form, setForm] = useState(null), [saving, setSaving] = useState(false), [viewer, setViewer] = useState(null)
  const list = useMemo(() => (data || []).filter((m) => !q || m.name.toLowerCase().includes(q.toLowerCase())), [data, q])
  const save = async (f) => { setSaving(true); const ok = await run(() => materialService.save(form.id ? form.initial : null, f), 'Đã lưu vật liệu'); setSaving(false); if (ok) { setForm(null); reload() } }
  const del = async (m) => { if (confirmDelete(`Xóa vật liệu "${m.name}"?`)) { await run(() => materialService.remove(m), 'Đã xóa'); reload() } }
  return (
    <>
      <PageHeader title="Vật liệu"><button className="btn-primary" onClick={() => setForm({ initial: {} })}><Plus size={16} />Thêm vật liệu</button></PageHeader>
      <div className="mb-4 grid gap-2 sm:grid-cols-3">
        <Stat label="Số loại vật liệu" value={(data || []).length} />
        <Stat label="Tổng chi phí vật liệu (đã tính vào chi phí vốn)" value={money(sum(data || [], materialTotal))} />
        <div className="relative"><Search size={16} className="absolute left-3 top-3 text-slate-400" /><input className="input pl-9" placeholder="Tìm vật liệu…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      {loading ? <Spinner /> : !list.length ? <Empty text={data?.length ? 'Không tìm thấy vật liệu' : 'Chưa có vật liệu. Nhấn Thêm vật liệu để bắt đầu.'} /> : (
        <div className="card divide-y">{list.map((m) => {
          const imgs = m.images || [], size = materialSize(m)
          return (
            <div key={m.id} className="flex items-center gap-3 p-3 text-sm">
              <button className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-100 ${imgs.length ? 'cursor-zoom-in' : 'cursor-default'}`} onClick={() => imgs.length && setViewer({ items: imgs.map((i) => ({ url: i.url, type: 'image' })), index: 0 })}>{imgs[0] && <img src={imgs[0].url} className="h-full w-full object-cover" loading="lazy" />}</button>
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{m.name}</div>
                <div className="text-xs text-slate-500">{dateVN(m.purchased_on)} · {Number(m.quantity)}{m.unit ? ` ${m.unit}` : ''} × {money(m.unit_price)}</div>
                {(size || m.note) && <div className="text-xs text-slate-500">{size && `Kích thước: ${size}`}{size && m.note && ' · '}{m.note}</div>}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1"><b>{money(materialTotal(m))}</b><div className="flex gap-2"><button className="text-blue-600" onClick={() => setForm({ id: m.id, initial: m })}>Sửa</button><button className="text-red-600" onClick={() => del(m)}>Xóa</button></div></div>
            </div>)
        })}</div>)}
      {form && <Modal title={form.id ? 'Sửa vật liệu' : 'Thêm vật liệu'} onClose={() => !saving && setForm(null)}><MaterialForm initial={form.initial} submitting={saving} onSubmit={save} /></Modal>}
      {viewer && <ImageViewer items={viewer.items} index={viewer.index} onChange={(i) => setViewer({ ...viewer, index: i })} onClose={() => setViewer(null)} />}
    </>
  )
}