import { Link } from 'react-router-dom';
import { ShieldX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/shared/empty-state';
import { useAuth } from '@/features/auth/auth.store';
import { VAI_TRO_META } from '@/config/enums';

export function ForbiddenPage() {
  const nguoiDung = useAuth((s) => s.nguoiDung);
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <EmptyState
        icon={ShieldX}
        tieuDe="403 — Không có quyền truy cập"
        moTa={
          nguoiDung
            ? `Vai trò "${VAI_TRO_META[nguoiDung.vaiTro].label}" không được phép truy cập chức năng này.`
            : 'Bạn không có quyền truy cập chức năng này.'
        }
        hanhDong={<Button asChild><Link to="/">Về trang chủ</Link></Button>}
      />
    </div>
  );
}
