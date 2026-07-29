import { Navigate, Outlet, useLocation } from 'react-router-dom';
import type { VaiTro } from '@/config/enums';
import { useAuth } from '@/features/auth/auth.store';

/** Chặn truy cập khi chưa đăng nhập. */
export function RequireAuth() {
  const nguoiDung = useAuth((s) => s.nguoiDung);
  const location = useLocation();
  if (!nguoiDung) return <Navigate to="/login" state={{ from: location }} replace />;
  return <Outlet />;
}

/**
 * Chặn truy cập theo vai trò — thực thi ma trận phân quyền (BR-06, BR-08).
 *
 * Lưu ý: guard này là lớp phòng thủ thứ hai. Lớp thứ nhất là ẨN mục khỏi sidebar
 * (xem config/navigation.ts). Người dùng chỉ chạm tới guard này khi gõ thẳng URL.
 */
export function RequireRole({ vaiTro }: { vaiTro: VaiTro[] }) {
  const coQuyen = useAuth((s) => s.coQuyen);
  if (!coQuyen(vaiTro)) return <Navigate to="/403" replace />;
  return <Outlet />;
}
