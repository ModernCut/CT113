import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';
import { NHAN_DUONG_DAN } from '@/config/navigation';

/** Sinh breadcrumb từ URL hiện tại, tra nhãn tiếng Việt trong cấu hình điều hướng. */
export function Breadcrumb() {
  const { pathname } = useLocation();
  if (pathname === '/') return null;

  const doan = pathname.split('/').filter(Boolean);
  const duongDanTichLuy = doan.map((_, i) => '/' + doan.slice(0, i + 1).join('/'));

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-muted-foreground">
      <Link to="/" className="flex items-center hover:text-foreground transition-colors">
        <Home className="h-3.5 w-3.5" />
      </Link>
      {duongDanTichLuy.map((dd, i) => {
        const laCuoi = i === duongDanTichLuy.length - 1;
        const nhan = NHAN_DUONG_DAN[dd] ?? decodeURIComponent(doan[i]);
        return (
          <span key={dd} className="flex items-center gap-1">
            <ChevronRight className="h-3.5 w-3.5 opacity-50" />
            {laCuoi
              ? <span className="font-medium text-foreground">{nhan}</span>
              : <Link to={dd} className="hover:text-foreground transition-colors">{nhan}</Link>}
          </span>
        );
      })}
    </nav>
  );
}
