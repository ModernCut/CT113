import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './components/sidebar';
import { Topbar } from './components/topbar';

export function DashboardLayout() {
  const [sidebarMo, setSidebarMo] = useState(false);

  return (
    <div className="min-h-screen bg-muted/30">
      <Sidebar moTrenMobile={sidebarMo} onDong={() => setSidebarMo(false)} />
      <div className="lg:pl-64">
        <Topbar onMoSidebar={() => setSidebarMo(true)} />
        <main className="p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
