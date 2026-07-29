import { useNavigate } from 'react-router-dom';
import { LogOut, RotateCcw, User } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { VAI_TRO_META } from '@/config/enums';
import { useAuth } from '@/features/auth/auth.store';
import { resetDb } from '@/mock/db';
import { toast } from 'sonner';

function vietTat(hoTen: string): string {
  const phan = hoTen.trim().split(/\s+/);
  return (phan[0]?.[0] ?? '') + (phan[phan.length - 1]?.[0] ?? '');
}

export function UserMenu() {
  const nguoiDung = useAuth((s) => s.nguoiDung);
  const dangXuat = useAuth((s) => s.dangXuat);
  const navigate = useNavigate();

  if (!nguoiDung) return null;
  const meta = VAI_TRO_META[nguoiDung.vaiTro];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-9 gap-2 px-2">
          <Avatar><AvatarFallback>{vietTat(nguoiDung.hoTen).toUpperCase()}</AvatarFallback></Avatar>
          <div className="hidden text-left sm:block">
            <p className="text-sm font-medium leading-tight">{nguoiDung.hoTen}</p>
            <p className="text-[11px] leading-tight text-muted-foreground">{meta.label}</p>
          </div>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>
          <div className="space-y-1.5">
            <p className="text-sm font-medium">{nguoiDung.hoTen}</p>
            <p className="text-xs font-normal text-muted-foreground">@{nguoiDung.tenDangNhap}</p>
            <Badge variant={meta.variant}>{meta.label}</Badge>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => navigate('/profile')}>
          <User /> Hồ sơ cá nhân
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => {
            resetDb();
            toast.success('Đã khôi phục dữ liệu mẫu', { description: 'Tải lại trang để thấy dữ liệu mới.' });
          }}
        >
          <RotateCcw /> Khôi phục dữ liệu mẫu
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-destructive focus:text-destructive"
          onClick={() => { dangXuat(); navigate('/login'); }}
        >
          <LogOut /> Đăng xuất
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
