export const PRODUCT_STATUS = { available: 'Chưa bán', sold: 'Đã bán' }
export const ORDER_STATUS = { pending: 'Chờ xác nhận', confirmed: 'Đã xác nhận', shipping: 'Đang giao', delivered: 'Đã giao', cancelled: 'Đã hủy', returned: 'Hoàn hàng' }
export const ACTIVE_ORDER_STATUSES = ['pending', 'confirmed', 'shipping', 'delivered']
export const PAYMENT_METHOD = { cod: 'COD', transfer: 'Chuyển khoản', cash: 'Tiền mặt' }
export const PAYMENT_STATUS = { unpaid: 'Chưa thanh toán', partial: 'Thanh toán một phần', paid: 'Đã thanh toán' }
export const SCHEDULE_STATUS = { planned: 'Dự kiến', posted: 'Đã đăng', cancelled: 'Đã hủy' }
export const EXPENSE_KIND = { incurred: 'Đã phát sinh', planned: 'Dự kiến' }
export const PURCHASE_CATEGORY = 'Giá nhập'
export const MARKETING_CATEGORY = 'Marketing'
export const DEFAULT_EXPENSE_CATEGORIES = [PURCHASE_CATEGORY, MARKETING_CATEGORY, 'Vận chuyển', 'Đóng gói', 'Khác']
export const SORT_OPTIONS = { newest: 'Mới nhất', oldest: 'Cũ nhất', priceAsc: 'Giá tăng dần', priceDesc: 'Giá giảm dần' }
export const RANGE_OPTIONS = { today: 'Hôm nay', '7d': '7 ngày', month: 'Tháng này', lastMonth: 'Tháng trước', year: 'Năm nay', custom: 'Tùy chọn' }
export const GROUP_OPTIONS = { day: 'Ngày', week: 'Tuần', month: 'Tháng', year: 'Năm' }
export const VISIBLE_FIELD_LABELS = { sale_price: 'Giá bán', category: 'Danh mục', material: 'Chất liệu', color: 'Màu sắc', size: 'Kích thước', quantity: 'Số lượng', note: 'Ghi chú', styling_ideas: 'Ý tưởng phối đồ', created_at: 'Ngày đăng', measurements: 'Số đo (dài, rộng, V1…)' }
export const CONTACT_TYPES = { threads: 'Threads', instagram: 'Instagram', phone: 'Số điện thoại' }
export const INQUIRY_STATUS = { new: 'Mới', done: 'Đã liên hệ' }
export const PRODUCT_COLORS = [
  { value: 'Đen', hex: '#111827' }, { value: 'Trắng', hex: '#ffffff' }, { value: 'Xám', hex: '#9ca3af' }, { value: 'Kem', hex: '#f5e6c8' },
  { value: 'Nâu', hex: '#92400e' }, { value: 'Đỏ', hex: '#dc2626' }, { value: 'Hồng', hex: '#f472b6' }, { value: 'Cam', hex: '#f97316' },
  { value: 'Vàng', hex: '#facc15' }, { value: 'Xanh lá', hex: '#16a34a' }, { value: 'Xanh dương', hex: '#2563eb' }, { value: 'Tím', hex: '#9333ea' },
]