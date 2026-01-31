'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useApp } from './Providers';
import { Radar, LayoutDashboard, List, Keyboard, Plus } from 'lucide-react';

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard, shortcut: 'G H' },
  { href: '/jobs', label: 'All Scans', icon: List, shortcut: 'G J' },
];

export function Navbar() {
  const pathname = usePathname();
  const { setShowShortcuts } = useApp();

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-blue-600">
              <Radar className="h-4 w-4 text-white" />
            </div>
            <span className="text-base font-semibold text-white">API Scout</span>
          </Link>

          <nav className="flex items-center gap-1">
            {navItems.map((item) => {
              const isActive = pathname === item.href ||
                (item.href === '/jobs' && pathname.startsWith('/jobs/'));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'group flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-all',
                    isActive
                      ? 'bg-zinc-800 text-white'
                      : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200'
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                  <kbd className="hidden rounded bg-zinc-700/50 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 group-hover:inline">
                    {item.shortcut}
                  </kbd>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-blue-500"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">New Scan</span>
            <kbd className="hidden rounded bg-blue-500/50 px-1 py-0.5 font-mono text-[10px] sm:inline">
              N
            </kbd>
          </Link>

          <button
            onClick={() => setShowShortcuts(true)}
            className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-300"
            title="Keyboard shortcuts"
          >
            <Keyboard className="h-4 w-4" />
            <kbd className="rounded bg-zinc-800 px-1 py-0.5 font-mono text-[10px]">?</kbd>
          </button>
        </div>
      </div>
    </header>
  );
}
