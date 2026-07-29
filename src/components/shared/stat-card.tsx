import type { LucideIcon } from 'lucide-react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface StatCardProps {
  nhan: string;
  giaTri: string | number;
  icon: LucideIcon;
  /** % thay đổi so với kỳ trước. Dương = tăng. */
  thayDoi?: number;
  moTa?: string;
  mauIcon?: string;
}

export function StatCard({ nhan, giaTri, icon: Icon, thayDoi, moTa, mauIcon = 'text-primary bg-primary/10' }: StatCardProps) {
  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-4 p-5">
        <div className="space-y-1 min-w-0">
          <p className="text-sm text-muted-foreground truncate">{nhan}</p>
          <p className="text-2xl font-semibold tabular-nums">{giaTri}</p>
          {thayDoi !== undefined && (
            <p className={cn('flex items-center gap-1 text-xs', thayDoi >= 0 ? 'text-success' : 'text-destructive')}>
              {thayDoi >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              {Math.abs(thayDoi).toFixed(1)}% so với kỳ trước
            </p>
          )}
          {moTa && <p className="text-xs text-muted-foreground">{moTa}</p>}
        </div>
        <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg', mauIcon)}>
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );
}
