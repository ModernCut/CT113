import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/shared/empty-state';

/**
 * Trung tâm thông báo.
 * Hiện là khung rỗng — sẽ nối vào bảng THONGBAO ở phase P3
 * (thông báo khi đơn được duyệt, giường hết hạn giữ chỗ, hóa đơn tới hạn).
 */
export function NotificationMenu() {
  const soChuaDoc = 0;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label="Thông báo">
          <Bell />
          {soChuaDoc > 0 && (
            <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-medium text-destructive-foreground">
              {soChuaDoc > 9 ? '9+' : soChuaDoc}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0">
        <DropdownMenuLabel className="px-4 py-3">Thông báo</DropdownMenuLabel>
        <DropdownMenuSeparator className="m-0" />
        <EmptyState icon={Bell} tieuDe="Chưa có thông báo" moTa="Thông báo về đơn đăng ký và hóa đơn sẽ hiện ở đây." />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
