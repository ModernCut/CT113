import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const laToi = theme === 'dark';
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setTheme(laToi ? 'light' : 'dark')}
      aria-label={laToi ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
    >
      {laToi ? <Sun /> : <Moon />}
    </Button>
  );
}
