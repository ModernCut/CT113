import { NavLink } from 'react-router-dom';
import { Building2, X } from 'lucide-react';
import { locDieuHuongTheoVaiTro } from '@/config/navigation';
import { useAuth } from '@/features/auth/auth.store';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface SidebarProps {
  moTrenMobile: boolean;
  onDong: () => void;
}

export function Sidebar({ moTrenMobile, onDong }: SidebarProps) {
  const nguoiDung = useAuth((s) => s.nguoiDung);
  if (!nguoiDung) return null;

  const nhomMuc = locDieuHuongTheoVaiTro(nguoiDung.vaiTro);

  return (
    <>
      {/* Lớp phủ trên mobile */}
      {moTrenMobile && (
        <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={onDong} aria-hidden />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-sidebar text-sidebar-foreground transition-transform duration-200',
          'lg:translate-x-0',
          moTrenMobile ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* Logo */}
        <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-white/10 px-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
            <Building2 className="h-4 w-4 text-primary-foreground" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">Quản lý KTX</p>
            <p className="truncate text-[11px] text-sidebar-foreground/60">Dormitory Management</p>
          </div>
          <Button variant="ghost" size="icon-sm" className="lg:hidden text-sidebar-foreground hover:bg-white/10" onClick={onDong}>
            <X />
          </Button>
        </div>

        {/* Danh sách menu */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {nhomMuc.map((nhom) => (
            <div key={nhom.tieuDe} className="space-y-1">
              <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/40">
                {nhom.tieuDe}
              </p>
              {nhom.cacMuc.map((muc) => (
                <NavLink
                  key={muc.duongDan}
                  to={muc.duongDan}
                  end={muc.duongDan === '/'}
                  onClick={onDong}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors',
                      isActive
                        ? 'bg-primary text-primary-foreground font-medium'
                        : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-white',
                    )
                  }
                >
                  <muc.icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{muc.nhan}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-white/10 p-3">
          <p className="text-[11px] text-sidebar-foreground/40">
            Phiên bản Frontend • Dữ liệu mô phỏng
          </p>
        </div>
      </aside>
    </>
  );
}
