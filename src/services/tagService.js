import { tagRepository as repo } from '../repositories/tagRepository'
export const tagService = {
  list: () => repo.list(),
  remove: (id) => repo.remove(id),
  /** Tạo tag mới; nếu đã có tag trùng tên (không phân biệt hoa thường) thì dùng lại. */
  async create(name) {
    const n = (name || '').trim()
    if (!n) throw new Error('Tên tag không được để trống')
    if (n.length > 40) throw new Error('Tên tag tối đa 40 ký tự')
    const found = (await repo.list()).find((t) => t.name.toLowerCase() === n.toLowerCase())
    return found || repo.create(n)
  },
}