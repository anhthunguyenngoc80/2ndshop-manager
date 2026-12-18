import { materialRepository as repo } from '../repositories/materialRepository'
import { productRepository } from '../repositories/productRepository'
import { compressImage } from '../utils/image'

const num = (v) => (v === '' || v == null ? null : Number(v))
const removeFiles = (paths) => (paths.length ? productRepository.removeFiles(paths).catch(() => {}) : Promise.resolve())

export const materialService = {
  list: () => repo.list(),
  /** existing = vật liệu đang sửa (hoặc null nếu thêm mới). f.files = ảnh mới, f.remove_paths = ảnh cần xóa. */
  async save(existing, f) {
    const name = (f.name || '').trim(), quantity = Number(f.quantity), unit_price = Number(f.unit_price)
    const dim_length = num(f.dim_length), dim_width = num(f.dim_width)
    if (!name) throw new Error('Vui lòng nhập tên vật liệu')
    if (!(quantity > 0)) throw new Error('Số lượng phải lớn hơn 0')
    if (!(unit_price >= 0)) throw new Error('Giá nhập không hợp lệ')
    if ((dim_length != null && !(dim_length > 0)) || (dim_width != null && !(dim_width > 0))) throw new Error('Kích thước phải lớn hơn 0')

    const id = existing?.id || crypto.randomUUID()
    const removePaths = f.remove_paths || []
    const kept = (existing?.images || []).filter((i) => !removePaths.includes(i.path))
    const uploaded = []
    try {
      for (const file of f.files || []) {
        const { path, url } = await productRepository.uploadFile(`materials/${id}`, await compressImage(file))
        uploaded.push({ url, path })
      }
      const body = { name, quantity, unit: f.unit?.trim() || null, unit_price, dim_length, dim_width, purchased_on: f.purchased_on, note: f.note?.trim() || null, images: [...kept, ...uploaded] }
      if (existing) await repo.update(id, body); else await repo.create({ id, ...body })
    } catch (e) { await removeFiles(uploaded.map((i) => i.path)); throw e } // không để lại ảnh mồ côi
    await removeFiles(removePaths)
  },
  async remove(m) { await repo.remove(m.id); await removeFiles((m.images || []).map((i) => i.path)) },
}