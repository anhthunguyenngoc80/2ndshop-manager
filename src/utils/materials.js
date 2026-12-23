/** Giá nhập của một vật liệu = tổng tiền của toàn bộ số lượng (không nhân với số lượng). Lưu ở cột unit_price. */
export const materialTotal = (m) => Number(m.unit_price) || 0

/** "3 × 1.5 m" (dài × rộng); trả về chuỗi rỗng nếu chưa nhập kích thước. */
export function materialSize(m) {
  const l = Number(m.dim_length) || 0, w = Number(m.dim_width) || 0, u = m.unit || 'm'
  if (l && w) return `${l} × ${w} ${u}`
  if (l) return `Dài ${l} ${u}`
  if (w) return `Rộng ${w} ${u}`
  return ''
}