import { outfitRepository as repo } from '../repositories/outfitRepository'
import { productRepository } from '../repositories/productRepository'
import { compressImage } from '../utils/image'
import { sum } from '../utils/format'
import { buildCodeMap } from '../utils/productCode'

/** Giảm giá theo % hoặc số tiền; không vượt quá tổng. */
export const applyDiscount = (total, type, value) => {
  const v = Number(value) || 0
  const discount = Math.min(total, Math.max(0, type === 'percent' ? Math.round((total * v) / 100) : v))
  return { total, discount, final: total - discount }
}
/** Giá set = tổng giá bán HIỆN TẠI của các sản phẩm − giảm giá (nên luôn đồng bộ khi sửa giá sản phẩm). */
export const calcPricing = (outfit) => applyDiscount(sum(outfit.outfit_items || [], (i) => i.products?.sale_price || 0), outfit.discount_type, outfit.discount_value)
export const sortedItems = (o) => [...(o.outfit_items || [])].sort((a, b) => a.position - b.position)
export const sortedImages = (o) => [...(o.outfit_images || [])].sort((a, b) => a.position - b.position)
export const sortedItemImages = (item) => [...(item.outfit_item_images || [])].sort((a, b) => a.position - b.position)
const itemPaths = (items) => (items || []).flatMap((i) => (i.outfit_item_images || []).map((m) => m.storage_path))

const clean = (f) => {
  const name = (f.name || '').trim()
  const type = f.discount_type === 'amount' ? 'amount' : 'percent'
  let value = Math.max(0, Number(f.discount_value) || 0)
  if (type === 'percent') value = Math.min(100, value)
  return { name: name || null, note: f.note?.trim() || null, discount_type: type, discount_value: value }
}
const folder = (outfitId) => `outfits/${outfitId}` // lưu trong bucket product-media: {user}/outfits/{id}/…
async function uploadImages(outfitId, files, startPos) {
  const rows = []
  for (const [i, file] of files.entries()) {
    const { path, url } = await productRepository.uploadFile(folder(outfitId), await compressImage(file))
    rows.push({ outfit_id: outfitId, url, storage_path: path, position: startPos + i })
  }
  await repo.insertImages(rows)
}
/** Gắn mã sản phẩm (số thứ tự) vào sản phẩm trong set. */
async function withCodes(outfits, setMap) {
  const map = buildCodeMap(await productRepository.listIds())
  return outfits.map((o) => ({ ...o, code: setMap.get(o.id), outfit_items: (o.outfit_items || []).map((i) => ({ ...i, products: i.products && { ...i.products, code: map.get(i.products.id) } })) }))
}
const removeFiles = (paths) => productRepository.removeFiles(paths.filter(Boolean)).catch(() => {})

export const outfitService = {
  async list() { const rows = await repo.list(); return withCodes(rows, buildCodeMap(rows, 'SET')) },
  async get(id) { const [o, ids] = await Promise.all([repo.get(id), repo.listIds()]); return (await withCodes([o], buildCodeMap(ids, 'SET')))[0] },
  async create({ files = [], product_ids = [], ...fields }) {
    if (!product_ids.length) throw new Error('Hãy chọn ít nhất 1 sản phẩm')
    const o = await repo.create(clean(fields))
    try {
      await repo.insertItems(product_ids.map((product_id, position) => ({ outfit_id: o.id, product_id, position })))
      await uploadImages(o.id, files, 0)
    } catch (e) { await repo.remove(o.id).catch(() => {}); throw e }
    return o
  },
  async update(outfit, { files = [], product_ids = [], remove_image_ids = [], ...fields }) {
    if (!product_ids.length) throw new Error('Hãy chọn ít nhất 1 sản phẩm')
    await repo.update(outfit.id, clean(fields))
    const current = outfit.outfit_items || [], keep = new Set(product_ids), have = new Set(current.map((i) => i.product_id))
    const drop = current.filter((i) => !keep.has(i.product_id))
    await repo.deleteItems(drop.map((i) => i.id)); await removeFiles(itemPaths(drop))
    await repo.insertItems(product_ids.filter((id) => !have.has(id)).map((product_id, k) => ({ outfit_id: outfit.id, product_id, position: current.length + k })))
    const rm = (outfit.outfit_images || []).filter((m) => remove_image_ids.includes(m.id))
    await repo.deleteImages(rm.map((m) => m.id)); await removeFiles(rm.map((m) => m.storage_path))
    await uploadImages(outfit.id, files, (outfit.outfit_images?.length || 0) + 1000)
  },
  async remove(outfit) {
    await removeFiles([...(outfit.outfit_images || []).map((m) => m.storage_path), ...itemPaths(outfit.outfit_items)])
    await repo.remove(outfit.id)
  },
  async removeItem(item) { await repo.deleteItems([item.id]); await removeFiles(itemPaths([item])) },
  /** Lưu ghi chú + nhiều ảnh "sau biến đổi" cho một sản phẩm trong set. */
  async setAfter(item, { files = [], remove_ids = [], note }) {
    const rm = (item.outfit_item_images || []).filter((m) => remove_ids.includes(m.id))
    const rows = []
    for (const [i, file] of files.entries()) {
      const { path, url } = await productRepository.uploadFile(folder(item.outfit_id), await compressImage(file))
      rows.push({ item_id: item.id, url, storage_path: path, position: (item.outfit_item_images?.length || 0) + 1000 + i })
    }
    await repo.insertItemImages(rows)
    await repo.deleteItemImages(rm.map((m) => m.id))
    await repo.updateItem(item.id, { after_note: note?.trim() || null })
    await removeFiles(rm.map((m) => m.storage_path))
  },
  async clearAfter(item) {
    await repo.deleteItemImages((item.outfit_item_images || []).map((m) => m.id))
    await repo.updateItem(item.id, { after_note: null })
    await removeFiles(itemPaths([item]))
  },
  /** Sửa giá bán của sản phẩm (đồng bộ ở mọi nơi vì set tính giá từ giá sản phẩm). */
  updateProductPrice(productId, price) {
    const n = Number(price)
    if (!Number.isFinite(n) || n < 0) throw new Error('Giá không hợp lệ')
    return productRepository.update(productId, { sale_price: n })
  },
}