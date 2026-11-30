import { outfitRepository as repo } from '../repositories/outfitRepository'
import { productRepository } from '../repositories/productRepository'
import { compressImage } from '../utils/image'
import { sum } from '../utils/format'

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

const clean = (f) => {
  const name = (f.name || '').trim()
  if (!name) throw new Error('Vui lòng nhập tên set')
  const type = f.discount_type === 'amount' ? 'amount' : 'percent'
  let value = Math.max(0, Number(f.discount_value) || 0)
  if (type === 'percent') value = Math.min(100, value)
  return { name, note: f.note?.trim() || null, discount_type: type, discount_value: value }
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
const removeFiles = (paths) => productRepository.removeFiles(paths.filter(Boolean)).catch(() => {})

export const outfitService = {
  list: () => repo.list(),
  get: (id) => repo.get(id),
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
    await repo.deleteItems(drop.map((i) => i.id)); await removeFiles(drop.map((i) => i.after_storage_path))
    await repo.insertItems(product_ids.filter((id) => !have.has(id)).map((product_id, k) => ({ outfit_id: outfit.id, product_id, position: current.length + k })))
    const rm = (outfit.outfit_images || []).filter((m) => remove_image_ids.includes(m.id))
    await repo.deleteImages(rm.map((m) => m.id)); await removeFiles(rm.map((m) => m.storage_path))
    await uploadImages(outfit.id, files, (outfit.outfit_images?.length || 0) + 1000)
  },
  async remove(outfit) {
    await removeFiles([...(outfit.outfit_images || []).map((m) => m.storage_path), ...(outfit.outfit_items || []).map((i) => i.after_storage_path)])
    await repo.remove(outfit.id)
  },
  async removeItem(item) { await repo.deleteItems([item.id]); await removeFiles([item.after_storage_path]) },
  /** Lưu ảnh/ghi chú "sau biến đổi" cho một sản phẩm trong set. */
  async setAfter(item, { file, note }) {
    const patch = { after_note: note?.trim() || null }
    if (file) {
      const { path, url } = await productRepository.uploadFile(folder(item.outfit_id), await compressImage(file))
      patch.after_url = url; patch.after_storage_path = path
    }
    if (!file && !item.after_url && !patch.after_note) throw new Error('Hãy chọn ảnh hoặc nhập mô tả biến đổi')
    await repo.updateItem(item.id, patch)
    if (file) await removeFiles([item.after_storage_path])
  },
  async clearAfter(item) { await repo.updateItem(item.id, { after_url: null, after_storage_path: null, after_note: null }); await removeFiles([item.after_storage_path]) },
  /** Sửa giá bán của sản phẩm (đồng bộ ở mọi nơi vì set tính giá từ giá sản phẩm). */
  updateProductPrice(productId, price) {
    const n = Number(price)
    if (!Number.isFinite(n) || n < 0) throw new Error('Giá không hợp lệ')
    return productRepository.update(productId, { sale_price: n })
  },
}
