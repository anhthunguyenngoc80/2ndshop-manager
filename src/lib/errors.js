import { toast } from 'sonner'
import { supabase } from './supabase'

const isJwtExpired = (e) => e?.code === 'PGRST301' || e?.status === 401 || /jwt.*expired|invalid jwt/i.test(e?.message || '')
let redirecting = false

/** Phiên đăng nhập hết hạn (trang admin) → đăng xuất và chuyển về trang Login. */
function goToLogin() {
  if (redirecting) return
  redirecting = true
  try { sessionStorage.setItem('session_expired', '1') } catch { /* bỏ qua */ }
  supabase.auth.signOut({ scope: 'local' }).catch(() => {}).finally(() => window.location.replace('/login'))
}

export function handleError(e) {
  console.error(e)
  if (isJwtExpired(e) && !/^\/(shop|login)/.test(window.location.pathname)) return goToLogin() // khách ở /shop không bị đẩy sang Login
  toast.error(e?.message || 'Đã xảy ra lỗi')
}

/** Chạy một thao tác với thông báo thành công/lỗi tập trung. Trả về true nếu thành công. */
export async function run(fn, successMsg) {
  try { await fn(); if (successMsg) toast.success(successMsg); return true } catch (e) { handleError(e); return false }
}
