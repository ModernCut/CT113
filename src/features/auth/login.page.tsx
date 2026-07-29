import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Building2, GraduationCap, ShieldCheck, UserCog } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { useAuth } from './auth.store';

/** Tài khoản demo — chỉ tồn tại ở phiên bản mock, giúp chấm bài nhanh. */
const TAI_KHOAN_DEMO = [
  { tenDangNhap: 'sinhvien', nhan: 'Sinh viên', icon: GraduationCap, moTa: 'Đăng ký lưu trú, xem đơn & hóa đơn' },
  { tenDangNhap: 'nhanvien', nhan: 'Nhân viên QLKTX', icon: UserCog, moTa: 'Duyệt đơn, xếp phòng, xử lý sửa chữa' },
  { tenDangNhap: 'admin', nhan: 'Quản trị viên', icon: ShieldCheck, moTa: 'Toàn quyền: danh mục, bảng giá, nhật ký' },
] as const;

export function LoginPage() {
  const [tenDangNhap, setTenDangNhap] = useState('');
  const [matKhau, setMatKhau] = useState('');
  const { nguoiDung, dangNhap, dangTai } = useAuth();
  const navigate = useNavigate();

  if (nguoiDung) return <Navigate to="/" replace />;

  const xuLyDangNhap = async (e: React.FormEvent, tk?: string) => {
    e.preventDefault();
    try {
      await dangNhap(tk ?? tenDangNhap, tk ? '123456' : matKhau);
      toast.success('Đăng nhập thành công');
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Đăng nhập thất bại');
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <div className="absolute right-4 top-4"><ThemeToggle /></div>

      <div className="w-full max-w-md space-y-5">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary shadow-lg">
            <Building2 className="h-7 w-7 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Hệ thống Quản lý Ký túc xá</h1>
            <p className="text-sm text-muted-foreground">Đăng nhập để tiếp tục</p>
          </div>
        </div>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base">Đăng nhập</CardTitle>
            <CardDescription>Nhập tài khoản được cấp hoặc chọn nhanh bên dưới</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={(e) => xuLyDangNhap(e)} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="tenDangNhap">Tên đăng nhập</Label>
                <Input
                  id="tenDangNhap" value={tenDangNhap} autoComplete="username"
                  onChange={(e) => setTenDangNhap(e.target.value)} placeholder="sinhvien / nhanvien / admin"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="matKhau">Mật khẩu</Label>
                <Input
                  id="matKhau" type="password" value={matKhau} autoComplete="current-password"
                  onChange={(e) => setMatKhau(e.target.value)} placeholder="123456"
                />
              </div>
              <Button type="submit" className="w-full" dangTai={dangTai}>Đăng nhập</Button>
            </form>

            <div className="relative">
              <Separator />
              <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-card px-2 text-xs text-muted-foreground">
                hoặc chọn nhanh vai trò
              </span>
            </div>

            <div className="space-y-2">
              {TAI_KHOAN_DEMO.map((tk) => (
                <button
                  key={tk.tenDangNhap}
                  type="button"
                  disabled={dangTai}
                  onClick={(e) => xuLyDangNhap(e, tk.tenDangNhap)}
                  className="flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-accent disabled:opacity-50"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <tk.icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{tk.nhan}</p>
                    <p className="truncate text-xs text-muted-foreground">{tk.moTa}</p>
                  </div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          Phiên bản Frontend • Toàn bộ dữ liệu là mô phỏng, chưa kết nối máy chủ
        </p>
      </div>
    </div>
  );
}
