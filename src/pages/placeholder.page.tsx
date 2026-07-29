import { Construction } from 'lucide-react';
import { EmptyState } from '@/components/shared/empty-state';
import { PageHeader } from '@/components/shared/page-header';
import { Card } from '@/components/ui/card';

interface PlaceholderPageProps {
  tieuDe: string;
  phase: string;
  moTa?: string;
}

/**
 * Trang tạm cho các màn hình sẽ làm ở phase sau.
 * Giữ điều hướng hoạt động đầy đủ ngay từ P0, giúp thấy được toàn cảnh hệ thống.
 */
export function PlaceholderPage({ tieuDe, phase, moTa }: PlaceholderPageProps) {
  return (
    <div className="space-y-5">
      <PageHeader tieuDe={tieuDe} moTa={moTa} />
      <Card>
        <EmptyState
          icon={Construction}
          tieuDe={`Màn hình này thuộc ${phase}`}
          moTa="Chức năng sẽ được xây dựng ở phase tiếp theo theo đúng kế hoạch phát triển."
        />
      </Card>
    </div>
  );
}
