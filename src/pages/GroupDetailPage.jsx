import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import { useAsync } from '../hooks/useAsync'
import { groupService, sortedGroupItems } from '../services/groupService'
import { productService } from '../services/productService'
import { run } from '../lib/errors'
import { Spinner, Modal, Badge } from '../components/ui'
import PriceInput from '../components/PriceInput'
import GroupForm from '../features/schedule/GroupForm'
import { money, dateVN, coverOf, confirmDelete, sum } from '../utils/format'
import { SCHEDULE_STATUS } from '../utils/constants'

const tone = { planned: 'amber', posted: 'green', cancelled: 'red' }

export default function GroupDetailPage() {
  const { id } = useParams(), nav = useNavigate()
  const { data: g, loading, reload } = useAsync(() => groupService.get(id), [id])
  const { data: products } = useAsync(productService.list)
  const [edit, setEdit] = useState(false), [saving, setSaving] = useState(false)
  if (loading) return <Spinner />
  if (!g) return <div className="py-12 text-center text-slate-400">Không tìm thấy nhóm</div>

  const items = sortedGroupItems(g)
  const total = sum(items, (i) => i.products?.sale_price || 0)
  const act = async (fn, msg) => { await run(fn, msg); reload() }
  const save = async (payload) => { setSaving(true); const ok = await run(() => groupService.save(g, payload), 'Đã lưu nhóm'); setSaving(false); if (ok) { setEdit(false); reload() } }
  const del = async () => { if (confirmDelete('Xóa nhóm này? Các sản phẩm không bị xóa.') && (await run(() => groupService.remove(g.id), 'Đã xóa nhóm'))) nav('/schedule') }

  return (
    <div className="space-y-4">
      <button className="flex items-center gap-1 text-sm text-slate-500" onClick={() => nav('/schedule')}><ArrowLeft size={16} />Quay lại</button>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">{g.code}</h1>
          <div className="text-sm text-slate-500">{items.length} sản phẩm</div>
        </div>
        <div className="flex gap-2"><button className="btn-outline" onClick={() => setEdit(true)}><Pencil size={16} />Sửa</button><button className="btn-outline text-red-600" onClick={del} aria-label="Xóa nhóm"><Trash2 size={16} /></button></div>
      </div>

      <div className="card space-y-2 p-4 text-sm">
        {g.scheduled_date && <div className="flex items-center justify-between"><span className="text-slate-500">Ngày đăng bán</span><span className="flex items-center gap-2 font-medium">{dateVN(g.scheduled_date)}<Badge tone={tone[g.status]}>{SCHEDULE_STATUS[g.status]}</Badge></span></div>}
        <div className="flex items-center justify-between"><span className="text-slate-500">Tổng giá các sản phẩm</span><span className="text-lg font-bold">{money(total)}</span></div>
        {g.note && <div className="border-t pt-2 text-slate-600">{g.note}</div>}
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-1"><h2 className="font-semibold">Sản phẩm trong nhóm</h2><span className="text-xs text-slate-500">Sửa giá ở đây sẽ cập nhật giá sản phẩm ở mọi nơi</span></div>
        <div className="grid gap-3 sm:grid-cols-2">
          {items.map((it) => {
            const p = it.products, cover = coverOf(p), measures = (p?.measurements || []).filter((m) => m.label)
            return (
              <div key={it.id} className="card flex cursor-pointer gap-3 p-3" onClick={(e) => { if (!e.target.closest('input,button,a')) nav(`/products/${p.id}`) }}>
                <Link to={`/products/${p?.id}`} className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100">{cover && <img src={cover} className="h-full w-full object-cover" />}</Link>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2"><Link to={`/products/${p?.id}`} className="font-medium hover:underline">{p?.code}</Link>{p?.status === 'sold' && <Badge tone="amber">Đã bán</Badge>}</div>
                  {p?.brand && <div className="text-xs text-slate-500">Brand: {p.brand}</div>}
                  {!!measures.length && <div className="flex flex-wrap gap-1">{measures.map((m, i) => <span key={i} className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">{m.label}: {m.value}</span>)}</div>}
                  <PriceInput value={p?.sale_price} onSave={(v) => act(() => productService.updatePrice(p.id, v), 'Đã cập nhật giá')} />
                </div>
              </div>)
          })}
        </div>
      </div>
      {edit && <Modal title={`Sửa ${g.code}`} onClose={() => !saving && setEdit(false)}><GroupForm group={g} products={products || []} submitting={saving} onSubmit={save} onDelete={del} /></Modal>}
    </div>
  )
}
