/** Thành tiền của một vật liệu = số lượng × đơn giá nhập. */
export const materialTotal = (m) => (Number(m.quantity) || 0) * (Number(m.unit_price) || 0)
