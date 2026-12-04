import { useState, useMemo, useEffect, useRef } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, LayoutGrid, List, Search, Images } from 'lucide-react'
import { toast } from 'sonner'
import { useAsync } from '../hooks/useAsync'
import { productService, filterProducts } from '../services/productService'
import { tagService } from '../services/tagService'
import { run } from '../lib/errors'
import { Spinner, Empty, Badge, Modal, Select, PageHeader } from '../components/ui'
import ProductForm from '../features/products/ProductForm'
import BulkAddForm from '../features/products/BulkAddForm'
import { money, coverOf, confirmDelete } from '../utils/format'
import { parseColors } from '../utils/colors'
import { PRODUCT_STATUS, SORT_OPTIONS, PRODUCT_COLORS } from '../utils/constants'

export default function ProductsPage() {
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const { data, loading, reload } = useAsync(productService.list)
  const { data: tags, reload: reloadTags } = useAsync(tagService.list)
  const [view, setView] = useState('grid')
  const [q, setQ] = useState({ search: '', status: 'all', tag: 'all', color: 'all', sort: 'newest' })
  const [saving, setSaving] = useState(false)
  const [bulk, setBulk] = useState(false), [progress, setProgress] = useState(null)
  const adding = params.get('new') === '1'
  // Đóng form (có thể đã xóa/tạo tag) → tải lại sản phẩm và danh sách tag
  const wasOpen = useRef(false)
  useEffect(() => { const open = adding || bulk; if (wasOpen.current && !open) { reload(); reloadTags() } wasOpen.current = open }, [adding, bulk]) // eslint-disable-line react-hooks/exhaustive-deps
  // Tag đang lọc bị xóa → quay về "Tất cả tag"
  useEffect(() => { if (tags && q.tag !== 'all' && !tags.some((t) => t.id === q.tag)) setQ((s) => ({ ...s, tag: 'all' })) }, [tags, q.tag])
  const list = useMemo(() => filterProducts(data || [], q), [data, q])
  const colorOptions = useMemo(() => {
    const extra = [...new Set((data || []).flatMap((p) => parseColors(p.color)).filter((c) => !PRODUCT_COLORS.some((x) => x.value === c)))] // màu cũ nhập tay
    return { all: 'Tất cả màu', ...Object.fromEntries([...PRODUCT_COLORS.map((c) => c.value), ...extra].map((v) => [v, v])) }
  }, [data])
  const sold = (data || []).filter((p) => p.status === 'sold').length

  const create = async (form) => {
    setSaving(true)
    const ok = await run(() => productService.create(form), 'Đã thêm sản phẩm')
    setSaving(false)
    if (ok) { setParams({}); reload(); reloadTags() }
  }
  const bulkCreate = async (payload) => {
    setProgress({ done: 0, total: Math.ceil(payload.files.length / payload.perProduct) })
    let res
    const ok = await run(async () => { res = await productService.createBulk({ ...payload, onProgress: (done, total) => setProgress({ done, total }) }) })
    setProgress(null); reload(); reloadTags()
    if (!ok || !res) return payload.files
    if (res.failedFiles.length) { toast.warning(`Đã thêm ${res.created} sản phẩm, ${res.failedFiles.length} ảnh bị lỗi — đã giữ lại để bạn thử lại`); return res.failedFiles }
    toast.success(`Đã thêm ${res.created} sản phẩm`); setBulk(false); return []
  }
  const toggle = (e, p) => { e.preventDefault(); e.stopPropagation(); run(() => productService.setSold(p.id, p.status !== 'sold'), 'Đã cập nhật trạng thái').then(reload) }
  const del = async (e, p) => { e.preventDefault(); e.stopPropagation(); if (confirmDelete()) { await run(() => productService.remove(p), 'Đã xóa sản phẩm'); reload() } }
  const StatusBadge = ({ p }) => <Badge tone={p.status === 'sold' ? 'green' : 'amber'}>{PRODUCT_STATUS[p.status]}</Badge>

  return (
    <>
      <PageHeader title="Sản phẩm">
        <button className="btn-outline" onClick={() => setView(view === 'grid' ? 'table' : 'grid')}>{view === 'grid' ? <List size={16} /> : <LayoutGrid size={16} />}</button>
        <button className="btn-outline" onClick={() => setBulk(true)}><Images size={16} />Thêm nhiều</button>
        <button className="btn-primary" onClick={() => setParams({ new: '1' })}><Plus size={16} />Thêm</button>
      </PageHeader>
      <div className="mb-3 text-sm text-slate-500">Đã bán <b>{sold}</b> · Chưa bán <b>{(data || []).length - sold}</b></div>
      <div className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-6">
        <div className="relative col-span-2"><Search size={16} className="absolute left-3 top-3 text-slate-400" /><input className="input pl-9" placeholder="Tìm theo mã hoặc brand…" value={q.search} onChange={(e) => setQ({ ...q, search: e.target.value })} /></div>
        <Select options={{ all: 'Tất cả', ...PRODUCT_STATUS }} value={q.status} onChange={(e) => setQ({ ...q, status: e.target.value })} />
        <Select options={SORT_OPTIONS} value={q.sort} onChange={(e) => setQ({ ...q, sort: e.target.value })} />
        <Select options={{ all: 'Tất cả tag', ...Object.fromEntries((tags || []).map((t) => [t.id, t.name])) }} value={q.tag} onChange={(e) => setQ({ ...q, tag: e.target.value })} />
        <Select options={colorOptions} value={q.color} onChange={(e) => setQ({ ...q, color: e.target.value })} />
      </div>
      {loading ? <Spinner /> : !list.length ? <Empty text="Chưa có sản phẩm. Nhấn + để thêm." /> : view === 'grid' ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{list.map((p) => (
          <Link key={p.id} to={`/products/${p.id}`} className="card block overflow-hidden">
            <div className="aspect-square bg-slate-100">{coverOf(p) && <img src={coverOf(p)} className="h-full w-full object-cover" loading="lazy" />}</div>
            <div className="space-y-1 p-2">
              <div className="truncate text-sm font-medium">{p.is_published && <span title="Đang đăng bán cho khách">🌐 </span>}{p.code}</div>
              {p.brand && <div className="truncate text-xs text-slate-500">{p.brand}</div>}
              {!!p.product_tags?.length && <div className="truncate text-xs text-slate-400">{p.product_tags.map((t) => '#' + t.tags?.name).join(' ')}</div>}
              <div className="flex items-center justify-between"><span className="text-sm font-semibold">{money(p.sale_price)}</span><StatusBadge p={p} /></div>
              <div className="flex gap-1"><button className="btn-outline flex-1 !py-1 text-xs" onClick={(e) => toggle(e, p)}>{p.status === 'sold' ? 'Đánh dấu chưa bán' : 'Đánh dấu đã bán'}</button><button className="btn-outline !py-1 text-xs text-red-600" onClick={(e) => del(e, p)}>Xóa</button></div>
            </div>
          </Link>))}</div>
      ) : (
        <div className="card overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-left text-xs text-slate-500"><tr><th className="p-2">Ảnh</th><th>Tên</th><th>Giá bán</th><th>SL</th><th>Trạng thái</th><th /></tr></thead><tbody>{list.map((p) => (
          <tr key={p.id} className="cursor-pointer border-t" onClick={(e) => { if (!e.target.closest('a,button')) nav(`/products/${p.id}`) }}>
            <td className="p-2"><Link to={`/products/${p.id}`} className="block h-10 w-10 overflow-hidden rounded bg-slate-100">{coverOf(p) && <img src={coverOf(p)} className="h-full w-full object-cover" />}</Link></td>
            <td><Link to={`/products/${p.id}`} className="hover:underline">{p.code}</Link>{p.brand && <span className="text-xs text-slate-500"> · {p.brand}</span>}{!!p.product_tags?.length && <div className="text-xs text-slate-400">{p.product_tags.map((t) => '#' + t.tags?.name).join(' ')}</div>}</td><td>{money(p.sale_price)}</td><td>{p.quantity}</td><td><StatusBadge p={p} /></td>
            <td className="space-x-2 pr-2 text-right"><button className="text-blue-600" onClick={(e) => toggle(e, p)}>{p.status === 'sold' ? 'Chưa bán' : 'Đã bán'}</button><button className="text-red-600" onClick={(e) => del(e, p)}>Xóa</button></td></tr>))}</tbody></table></div>
      )}
      {bulk && <Modal title="Thêm nhiều sản phẩm" onClose={() => !progress && setBulk(false)}><BulkAddForm progress={progress} onSubmit={bulkCreate} /></Modal>}
      {adding && <Modal title="Thêm sản phẩm" onClose={() => setParams({})}><ProductForm withFiles submitting={saving} onSubmit={create} /></Modal>}
    </>
  )
}