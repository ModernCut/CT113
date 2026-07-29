import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { Breadcrumb } from './breadcrumb';
import { NotificationMenu } from './notification-menu';
import { UserMenu } from './user-menu';

interface TopbarProps {
  onMoSidebar: () => void;
}

export function Topbar({ onMoSidebar }: TopbarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onMoSidebar} aria-label="Mở menu">
        <Menu />
      </Button>
      <div className="flex-1 min-w-0 overflow-hidden">
        <Breadcrumb />
      </div>
      <div className="flex items-center gap-1">
        <ThemeToggle />
        <NotificationMenu />
        <UserMenu />
      </div>
    </header>
  );
}
