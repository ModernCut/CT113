import { useState, type ReactNode } from 'react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';

interface ConfirmDialogProps {
  moKhi: boolean;
  onDoiTrangThai: (mo: boolean) => void;
  tieuDe: string;
  moTa: ReactNode;
  nhanXacNhan?: string;
  nhanHuy?: string;
  /** Dùng cho hành động phá hủy (xóa) — nút xác nhận chuyển sang màu đỏ. */
  nguyHiem?: boolean;
  onXacNhan: () => void | Promise<void>;
}

export function ConfirmDialog({
  moKhi, onDoiTrangThai, tieuDe, moTa,
  nhanXacNhan = 'Xác nhận', nhanHuy = 'Hủy', nguyHiem = false, onXacNhan,
}: ConfirmDialogProps) {
  const [dangXuLy, setDangXuLy] = useState(false);

  const xuLy = async (e: React.MouseEvent) => {
    e.preventDefault();
    setDangXuLy(true);
    try {
      await onXacNhan();
      onDoiTrangThai(false);
    } finally {
      setDangXuLy(false);
    }
  };

  return (
    <AlertDialog open={moKhi} onOpenChange={onDoiTrangThai}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{tieuDe}</AlertDialogTitle>
          <AlertDialogDescription asChild><div>{moTa}</div></AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={dangXuLy}>{nhanHuy}</AlertDialogCancel>
          <AlertDialogAction
            onClick={xuLy}
            disabled={dangXuLy}
            className={cn(nguyHiem && 'bg-destructive text-destructive-foreground hover:bg-destructive/90')}
          >
            {dangXuLy ? 'Đang xử lý…' : nhanXacNhan}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
