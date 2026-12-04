import { groupRepository as repo } from '../repositories/groupRepository'
import { productRepository } from '../repositories/productRepository'
import { buildCodeMap } from '../utils/productCode'

export const sortedGroupItems = (g) => [...(g.product_group_items || [])].sort((a, b) => a.position - b.position)

/** Gắn mã nhóm (NHOM0001…) và mã sản phẩm (SP0001…). */
const decorate = (g, groupCodes, productCodes) => ({
  ...g,
  code: groupCodes.get(g.id),
  product_group_items: (g.product_group_items || []).map((i) => ({ ...i, products: i.products && { ...i.products, code: productCodes.get(i.product_id) } })),
})

export const groupService = {
  async list() {
    const [rows, ids] = await Promise.all([repo.list(), productRepository.listIds()])
    const productCodes = buildCodeMap(ids), groupCodes = buildCodeMap(rows, 'NHOM')
    return rows.map((g) => decorate(g, groupCodes, productCodes))
  },
  async get(id) {
    const [g, groupIds, productIds] = await Promise.all([repo.get(id), repo.listIds(), productRepository.listIds()])
    return decorate(g, buildCodeMap(groupIds, 'NHOM'), buildCodeMap(productIds))
  },
  /** Tạo mới (group = null) hoặc cập nhật nhóm; đồng bộ danh sách sản phẩm trong nhóm. */
  async save(group, { product_ids = [], note, scheduled_date, status }) {
    if (!product_ids.length) throw new Error('Hãy chọn ít nhất 1 sản phẩm')
    const body = { note: note?.trim() || null, scheduled_date: scheduled_date || null, status: scheduled_date ? status : 'planned' }
    if (!group) {
      const g = await repo.create(body)
      try { await repo.insertItems(product_ids.map((product_id, position) => ({ group_id: g.id, product_id, position }))) } catch (e) { await repo.remove(g.id).catch(() => {}); throw e }
      return g
    }
    await repo.update(group.id, body)
    const current = group.product_group_items || [], keep = new Set(product_ids), have = new Set(current.map((i) => i.product_id))
    await repo.deleteItems(current.filter((i) => !keep.has(i.product_id)).map((i) => i.id))
    await repo.insertItems(product_ids.filter((id) => !have.has(id)).map((product_id, k) => ({ group_id: group.id, product_id, position: current.length + k })))
  },
  remove: (id) => repo.remove(id),
}