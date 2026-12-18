import { materialRepository as repo } from '../repositories/materialRepository'
export const materialService = {
  list: () => repo.list(),
  async save(id, f) {
    const name = (f.name || '').trim(), quantity = Number(f.quantity), unit_price = Number(f.unit_price)
    if (!name) throw new Error('Vui lòng nhập tên vật liệu')
    if (!(quantity > 0)) throw new Error('Số lượng phải lớn hơn 0')
    if (!(unit_price >= 0)) throw new Error('Giá nhập không hợp lệ')
    const body = { name, quantity, unit: f.unit?.trim() || null, unit_price, purchased_on: f.purchased_on, note: f.note?.trim() || null }
    return id ? repo.update(id, body) : repo.create(body)
  },
  remove: (id) => repo.remove(id),
}
