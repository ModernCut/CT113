import { Badge } from '@/components/ui/badge';
import type { EnumMeta } from '@/config/enums';
import { cn } from '@/lib/utils';

interface StatusBadgeProps<T extends string> {
  /** Giá trị enum cần hiển thị. */
  giaTri: T | undefined | null;
  /** Bảng META tương ứng trong config/enums.ts. */
  meta: Record<T, EnumMeta>;
  className?: string;
}

/**
 * Hiển thị badge trạng thái từ bảng META.
 *
 * Nhờ component này, UI không bao giờ hard-code chuỗi tiếng Việt hay màu sắc:
 * đổi nhãn hoặc màu chỉ cần sửa duy nhất ở config/enums.ts.
 */
export function StatusBadge<T extends string>({ giaTri, meta, className }: StatusBadgeProps<T>) {
  if (!giaTri || !meta[giaTri]) {
    return <span className="text-muted-foreground text-xs">—</span>;
  }
  const { label, variant } = meta[giaTri];
  return <Badge variant={variant} className={cn(className)}>{label}</Badge>;
}
