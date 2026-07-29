import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface PageHeaderProps {
  tieuDe: string;
  moTa?: string;
  /** Khu vực nút hành động bên phải. */
  hanhDong?: ReactNode;
  className?: string;
}

export function PageHeader({ tieuDe, moTa, hanhDong, className }: PageHeaderProps) {
  return (
    <div className={cn('flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between', className)}>
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{tieuDe}</h1>
        {moTa && <p className="text-sm text-muted-foreground">{moTa}</p>}
      </div>
      {hanhDong && <div className="flex flex-wrap items-center gap-2">{hanhDong}</div>}
    </div>
  );
}
