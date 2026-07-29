import { Link } from 'react-router-dom';
import { FileQuestion } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/shared/empty-state';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <EmptyState
        icon={FileQuestion}
        tieuDe="404 — Không tìm thấy trang"
        moTa="Đường dẫn bạn truy cập không tồn tại hoặc đã được di chuyển."
        hanhDong={<Button asChild><Link to="/">Về trang chủ</Link></Button>}
      />
    </div>
  );
}
