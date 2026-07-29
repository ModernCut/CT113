import type { LucideIcon } from 'lucide-react';
import { Inbox } from 'lucide-react';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon?: LucideIcon;
  tieuDe: string;
  moTa?: string;
  hanhDong?: ReactNode;
}

export function EmptyState({ icon: Icon = Inbox, tieuDe, moTa, hanhDong }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
        <Icon className="h-6 w-6 text-muted-foreground" />
      </div>
      <div className="space-y-1">
        <p className="font-medium">{tieuDe}</p>
        {moTa && <p className="text-sm text-muted-foreground max-w-sm">{moTa}</p>}
      </div>
      {hanhDong}
    </div>
  );
}
