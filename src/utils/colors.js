/** Nhiều màu được lưu trong cột "color" dạng chuỗi ngăn cách bằng dấu phẩy, vd "Đen, Trắng" (màu cũ 1 giá trị vẫn hợp lệ). */
export const parseColors = (s) => (s ? s.split(',').map((x) => x.trim()).filter(Boolean) : [])
export const joinColors = (arr) => arr.join(', ')
