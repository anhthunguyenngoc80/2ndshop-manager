import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useAsync } from '../hooks/useAsync'
import { outfitService, calcPricing, sortedImages, sortedItems } from '../services/outfitService'
import { productService } from '../services/productService'
import { run } from '../lib/errors'
import { Spinner, Empty, Modal, Badge, PageHeader } from '../components/ui'
import OutfitForm from '../features/outfits/OutfitForm'
import { money, coverOf } from '../utils/format'

export default function OutfitsPage() {
  const nav = useNavigate()
  const { data: outfits, loading, reload } = useAsync(outfitService.list)
  const { data: products } = useAsync(productService.list)
  const [adding, setAdding] = useState(false), [saving, setSaving] = useState(false)
  const create = async (payload) => {
    setSaving(true)
    const ok = await run(() => outfitService.create(payload), 'Đã tạo set phối đồ')
    setSaving(false); if (ok) { setAdding(false); reload() }
  }
  return (
    <>
      <PageHeader title="Phối đồ"><button className="btn-primary" onClick={() => setAdding(true)}><Plus size={16} />Tạo set</button></PageHeader>
      {loading ? <Spinner /> : !outfits?.length ? <Empty text="Chưa có set phối đồ. Nhấn Tạo set để bắt đầu." /> : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{outfits.map((o) => {
          const items = sortedItems(o), cover = sortedImages(o)[0]?.url, { total, discount, final } = calcPricing(o)
          const soldCount = items.filter((i) => i.products?.status === 'sold').length
          return (
            <button key={o.id} onClick={() => nav(`/outfits/${o.id}`)} className="card overflow-hidden text-left">
              <div className="aspect-square bg-slate-100">
                {cover ? <img src={cover} className="h-full w-full object-cover" loading="lazy" />
                  : <div className="grid h-full grid-cols-2 grid-rows-2">{items.slice(0, 4).map((i) => <div key={i.id} className="overflow-hidden bg-slate-200">{coverOf(i.products) && <img src={coverOf(i.products)} className="h-full w-full object-cover" />}</div>)}</div>}
              </div>
              <div className="space-y-1 p-2">
                <div className="truncate text-sm font-medium">{o.name || o.code}</div>
                {o.name && <div className="text-[11px] text-slate-400">{o.code}</div>}
                <div className="text-xs text-slate-500">{items.length} sản phẩm</div>
                <div className="flex flex-wrap items-baseline gap-x-2"><span className="text-sm font-semibold">{money(final)}</span>{discount > 0 && <span className="text-xs text-slate-400 line-through">{money(total)}</span>}</div>
                {soldCount > 0 && <Badge tone="amber">{soldCount} sản phẩm đã bán</Badge>}
              </div>
            </button>)
        })}</div>)}
      {adding && <Modal title="Tạo set phối đồ" onClose={() => !saving && setAdding(false)}><OutfitForm products={products || []} submitting={saving} onSubmit={create} /></Modal>}
    </>
  )
}