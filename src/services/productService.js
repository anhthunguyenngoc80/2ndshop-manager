import { productRepository as repo } from '../repositories/productRepository'
import { emptyToNull, sortedMedia } from '../utils/format'
import { compressImage } from '../utils/image'
import { parseColors } from '../utils/colors'
import { assignCodes, buildCodeMap } from '../utils/productCode'
import { tagRepository as tagRepo } from '../repositories/tagRepository'

export const chunk = (arr, n) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n))

export function cleanProduct(form) {
  const o = emptyToNull(form)
  ;['cost_price', 'sale_price'].forEach((k) => { if (o[k] != null) o[k] = Number(o[k]) })
  o.measurements = (o.measurements || []).filter((m) => (m.label || '').trim()).map((m) => ({ label: m.label.trim(), value: String(m.value ?? '').trim() }))
  if (o.quantity == null) delete o.quantity; else o.quantity = Number(o.quantity)
  return o
}
export function filterProducts(list, { search = '', status = 'all', tag = 'all', color = 'all', sort = 'newest' }) {
  const q = search.trim().toLowerCase()
  const sorters = {
    newest: (a, b) => new Date(b.created_at) - new Date(a.created_at),
    oldest: (a, b) => new Date(a.created_at) - new Date(b.created_at),
    priceAsc: (a, b) => (a.sale_price || 0) - (b.sale_price || 0),
    priceDesc: (a, b) => (b.sale_price || 0) - (a.sale_price || 0),
  }
  return list.filter((p) => (color === 'all' || parseColors(p.color).includes(color)) && (status === 'all' || p.status === status) && (tag === 'all' || (p.product_tags || []).some((t) => t.tag_id === tag)) && (!q || (p.brand || '').toLowerCase().includes(q) || (p.code || '').toLowerCase().includes(q))).sort(sorters[sort])
}
async function uploadAll(productId, files, startPos) {
  const rows = []
  for (const [i, f] of files.entries()) {
    const { path, url } = await repo.uploadFile(productId, f)
    rows.push({ product_id: productId, url, storage_path: path, media_type: f.type.startsWith('video') ? 'video' : 'image', position: startPos + i })
  }
  if (rows.length) await repo.addMedia(rows)
}
export const productService = {
  async list() { return assignCodes(await repo.list()) },
  async get(id) {
    const [p, ids] = await Promise.all([repo.get(id), repo.listIds()])
    return { ...p, code: buildCodeMap(ids).get(id) }
  },
  async create({ files = [], tag_ids = [], ...fields }) {
    const p = await repo.create(cleanProduct(fields))
    try { await uploadAll(p.id, files, 0); if (tag_ids.length) await tagRepo.setProductTags(p.id, tag_ids) } catch (e) { await repo.remove(p.id).catch(() => {}); throw e } // không để lại sản phẩm thiếu ảnh
    return p
  },
  /** Thêm nhiều sản phẩm cùng lúc: cứ `perProduct` ảnh thành 1 sản phẩm, dùng chung giá/danh mục… */
  async createBulk({ files, perProduct = 1, fields = {}, onProgress }) {
    const groups = chunk(files, Math.max(1, perProduct))
    const base = Date.now(), failedFiles = []
    let done = 0, next = 0, failedGroups = 0
    const worker = async () => {
      while (next < groups.length) {
        const i = next++
        try {
          const prepared = await Promise.all(groups[i].map((f) => compressImage(f)))
          // created_at tăng dần theo thứ tự chọn → ảnh đầu tiên có mã nhỏ nhất
          await productService.create({ ...fields, created_at: new Date(base - (groups.length - 1 - i) * 1000).toISOString(), files: prepared })
        } catch (e) { console.error(e); failedGroups++; failedFiles.push(...groups[i]) }
        onProgress?.(++done, groups.length)
      }
    }
    await Promise.all(Array.from({ length: Math.min(3, groups.length) }, worker))
    return { created: groups.length - failedGroups, failedFiles }
  },
  async update(id, { tag_ids, ...fields }) {
    const p = await repo.update(id, cleanProduct(fields))
    if (tag_ids) await tagRepo.setProductTags(id, tag_ids)
    return p
  },
  /** Sửa giá bán của sản phẩm (dùng ở trang nhóm / set). */
  updatePrice(id, price) {
    const n = Number(price)
    if (!Number.isFinite(n) || n < 0) throw new Error('Giá không hợp lệ')
    return repo.update(id, { sale_price: n })
  },
  setSold: (id, sold) => repo.update(id, { status: sold ? 'sold' : 'available' }),
  async remove(product) {
    await repo.removeFiles(sortedMedia(product).map((m) => m.storage_path))
    await repo.remove(product.id)
  },
  addMedia: (product, files) => uploadAll(product.id, files, (product.product_media?.length || 0) + 1000),
  async removeMedia(m) { await repo.removeFiles([m.storage_path]); await repo.removeMedia(m.id) },
  async moveMedia(product, index, dir) {
    const list = sortedMedia(product), j = index + dir
    if (j < 0 || j >= list.length) return
    list.splice(j, 0, list.splice(index, 1)[0])
    await Promise.all(list.map((m, i) => repo.setMediaPosition(m.id, i)))
  },
}