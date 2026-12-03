import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Pencil, Trash2 } from 'lucide-react'
import { useAsync } from '../hooks/useAsync'
import { outfitService, calcPricing, sortedImages, sortedItems, sortedItemImages } from '../services/outfitService'
import { productService } from '../services/productService'
import { run } from '../lib/errors'
import { Spinner, Modal, Badge } from '../components/ui'
import ImageViewer from '../components/ImageViewer'
import OutfitForm from '../features/outfits/OutfitForm'
import AfterForm from '../features/outfits/AfterForm'
import { money, coverOf, confirmDelete } from '../utils/format'

function PriceInput({ value, onSave }) {
  const [v, setV] = useState(String(value ?? ''))
  useEffect(() => setV(String(value ?? '')), [value])
  const commit = () => { if (v !== '' && Number(v) !== Number(value)) onSave(Number(v)) }
  return <div className="flex items-center gap-1"><input type="number" min="0" className="input !py-1" value={v} onChange={(e) => setV(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /><span className="text-xs text-slate-500">₫</span></div>
}

export default function OutfitDetailPage() {
  const { id } = useParams(), nav = useNavigate()
  const { data: o, loading, reload } = useAsync(() => outfitService.get(id), [id])
  const { data: products } = useAsync(productService.list)
  const [edit, setEdit] = useState(false), [after, setAfter] = useState(null), [saving, setSaving] = useState(false), [viewer, setViewer] = useState(null), [idx, setIdx] = useState(0)
  if (loading) return <Spinner />
  if (!o) return <div className="py-12 text-center text-slate-400">Không tìm thấy set</div>

  const items = sortedItems(o), images = sortedImages(o), { total, discount, final } = calcPricing(o)
  const cur = images[Math.min(idx, images.length - 1)], curIdx = cur ? images.indexOf(cur) : 0
  const act = async (fn, msg) => { const ok = await run(fn, msg); reload(); return ok }
  const view = (urls, index = 0) => urls.length && setViewer({ items: urls.map((url) => ({ url, type: 'image' })), index })
  const saveEdit = async (payload) => { setSaving(true); const ok = await run(() => outfitService.update(o, payload), 'Đã lưu set'); setSaving(false); if (ok) { setEdit(false); reload() } }
  const saveAfter = async (payload) => { setSaving(true); const ok = await run(() => outfitService.setAfter(after, payload), 'Đã lưu biến đổi'); setSaving(false); if (ok) { setAfter(null); reload() } }
  const del = async () => { if (confirmDelete('Xóa set này? Các sản phẩm không bị xóa.') && (await run(() => outfitService.remove(o), 'Đã xóa set'))) nav('/outfits') }

  return (
    <div className="space-y-6">
      <button className="flex items-center gap-1 text-sm text-slate-500" onClick={() => nav('/outfits')}><ArrowLeft size={16} />Quay lại</button>

      <div className="grid gap-6 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:items-start">
        {/* Trái: ảnh mẫu phối đồ (lớn) */}
        <div className="space-y-2">
          <div className="flex h-[60vh] max-h-[640px] items-center justify-center overflow-hidden rounded-xl bg-slate-100">
            {cur ? <button className="h-full w-full cursor-zoom-in" onClick={() => view(images.map((x) => x.url), curIdx)}><img src={cur.url} className="h-full w-full object-contain" /></button>
              : <span className="px-4 text-center text-sm text-slate-400">Chưa có ảnh mẫu — bấm Sửa để thêm</span>}
          </div>
          {images.length > 1 && <div className="flex gap-2 overflow-x-auto pb-1">{images.map((m, i) => <button key={m.id} onClick={() => setIdx(i)} className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${i === curIdx ? 'border-slate-900' : 'border-transparent'}`}><img src={m.url} className="h-full w-full object-cover" /></button>)}</div>}
        </div>

        {/* Phải: tên, giảm giá, giá set */}
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div><h1 className="text-xl font-bold">{o.name || o.code}</h1><div className="text-sm text-slate-500">{o.name ? `${o.code} · ` : ''}{items.length} sản phẩm</div></div>
            <div className="flex gap-2"><button className="btn-outline" onClick={() => setEdit(true)}><Pencil size={16} />Sửa</button><button className="btn-outline text-red-600" onClick={del} aria-label="Xóa set"><Trash2 size={16} /></button></div>
          </div>
          {o.note && <p className="text-sm text-slate-600">{o.note}</p>}
          <div className="card space-y-3 p-4">
            {discount > 0 && <div className="flex items-center justify-between text-sm"><span className="text-slate-500">Giảm giá khi mua theo set</span><span className="font-medium text-green-600">{o.discount_type === 'percent' ? `${Number(o.discount_value)}% · ` : ''}−{money(discount)}</span></div>}
            <div>
              <div className="text-sm text-slate-500">Giá set</div>
              <div className="flex flex-wrap items-center gap-x-3">
                {discount > 0 && <><span className="text-lg text-slate-400 line-through">{money(total)}</span><ArrowRight size={18} className="text-slate-400" /></>}
                <span className="text-3xl font-bold">{money(final)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sản phẩm trong set (gọn) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-1"><h2 className="font-semibold">Sản phẩm trong set</h2><span className="text-xs text-slate-500">Sửa giá ở đây sẽ cập nhật giá sản phẩm ở mọi nơi</span></div>
        <div className="grid gap-3 sm:grid-cols-2">
          {items.map((it) => {
            const p = it.products, cover = coverOf(p), afterImgs = sortedItemImages(it), hasAfter = afterImgs.length > 0 || !!it.after_note
            return (
              <div key={it.id} className="card space-y-2 p-3">
                <div className="flex items-center gap-3">
                  <button className="h-16 w-16 shrink-0 cursor-zoom-in overflow-hidden rounded-lg bg-slate-100" onClick={() => cover && view([cover])}>{cover && <img src={cover} className="h-full w-full object-cover" />}</button>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1"><span className="truncate text-sm font-medium">{p?.name || 'Chưa đặt tên'}</span>{p?.code && <span className="text-[11px] text-slate-400">{p.code}</span>}{p?.status === 'sold' && <Badge tone="amber">Đã bán</Badge>}</div>
                    <PriceInput value={p?.sale_price} onSave={(v) => act(() => outfitService.updateProductPrice(p.id, v), 'Đã cập nhật giá')} />
                  </div>
                  {afterImgs.length > 0 && <>
                    <ArrowRight size={16} className="shrink-0 text-slate-400" />
                    <div className="flex max-w-[40%] gap-1 overflow-x-auto">{afterImgs.map((m, i) => <button key={m.id} className="h-16 w-16 shrink-0 cursor-zoom-in overflow-hidden rounded-lg bg-slate-100" onClick={() => view(afterImgs.map((x) => x.url), i)}><img src={m.url} className="h-full w-full object-cover" /></button>)}</div>
                  </>}
                </div>
                {it.after_note && <div className="rounded-lg bg-slate-50 p-2 text-xs text-slate-600">{it.after_note}</div>}
                <div className="flex gap-2">
                  <button className="btn-outline flex-1 !py-1 text-xs" onClick={() => setAfter(it)}>{hasAfter ? 'Sửa biến đổi' : '+ Thêm ảnh sau biến đổi / ghi chú'}</button>
                  <button className="btn-outline !py-1 text-xs text-red-600" onClick={() => confirmDelete('Gỡ sản phẩm này khỏi set?') && act(() => outfitService.removeItem(it), 'Đã gỡ khỏi set')}>Gỡ</button>
                </div>
              </div>)
          })}
        </div>
      </div>

      {edit && <Modal title="Sửa set" onClose={() => !saving && setEdit(false)}><OutfitForm initial={o} products={products || []} submitting={saving} onSubmit={saveEdit} /></Modal>}
      {after && <Modal title={`Biến đổi: ${after.products?.name || 'sản phẩm'}`} onClose={() => !saving && setAfter(null)}><AfterForm item={after} submitting={saving} onSubmit={saveAfter} onClear={async () => { if (await act(() => outfitService.clearAfter(after), 'Đã xóa biến đổi')) setAfter(null) }} /></Modal>}
      {viewer && <ImageViewer items={viewer.items} index={viewer.index} onChange={(i) => setViewer({ ...viewer, index: i })} onClose={() => setViewer(null)} />}
    </div>
  )
}