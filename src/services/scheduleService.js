import { scheduleRepository as repo } from '../repositories/scheduleRepository'
import { productRepository } from '../repositories/productRepository'
import { buildCodeMap } from '../utils/productCode'
export const scheduleService = {
  async list() {
    const [rows, ids] = await Promise.all([repo.list(), productRepository.listIds()])
    const map = buildCodeMap(ids)
    return rows.map((s) => ({ ...s, products: s.products && { ...s.products, code: map.get(s.product_id) } }))
  },
  save: (id, f) => {
    const body = { product_id: f.product_id, scheduled_date: f.scheduled_date, caption: f.caption || null, status: f.status }
    return id ? repo.update(id, body) : repo.create(body)
  },
  remove: (id) => repo.remove(id),
}
