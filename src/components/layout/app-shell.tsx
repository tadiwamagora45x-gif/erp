'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { Sidebar } from './sidebar';
import { Header } from './header';
import { cn } from '@/lib/utils';
import Lightfall from '@/components/Lightfall';

export function AppShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const isLoginPage = pathname === '/login';

  if (isLoginPage) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-slate-50 relative">
      <div className="fixed inset-0 z-0 opacity-40">
        <Lightfall
          className=""
          dpr={undefined}
          mixBlendMode={undefined}
          colors={['#1e40af', '#3b82f6', '#60a5fa', '#93c5fd']}
          backgroundColor="#0f172a"
          speed={0.3}
          streakCount={2}
          glow={0.8}
          density={0.5}
          twinkle={1}
          zoom={3}
          backgroundGlow={0.3}
          opacity={0.6}
          mouseInteraction={true}
          mouseStrength={0.3}
          mouseRadius={0.8}
        />
      </div>
      <div className="relative z-10">
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
        <Header collapsed={collapsed} onToggleSidebar={() => setCollapsed(!collapsed)} />
        <main
          className={cn(
            'pt-20 pb-8 px-6 transition-all duration-300',
            collapsed ? 'ml-16' : 'ml-64'
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
