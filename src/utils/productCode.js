export const formatCode = (n, prefix = 'SP') => prefix + String(n).padStart(4, '0')

/** Mã sản phẩm = số thứ tự theo ngày tạo (cũ nhất = SP0001). Tính khi hiển thị, không lưu trong database. */
export function buildCodeMap(rows, prefix = 'SP') {
  const sorted = [...rows].sort((a, b) => new Date(a.created_at) - new Date(b.created_at) || String(a.id).localeCompare(String(b.id)))
  return new Map(sorted.map((r, i) => [r.id, formatCode(i + 1, prefix)]))
}
export function assignCodes(products) {
  const map = buildCodeMap(products)
  return products.map((p) => ({ ...p, code: map.get(p.id) }))
}