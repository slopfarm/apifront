'use client';

import { useState, useMemo, useRef } from 'react';
import type { FrontendRoute, FrameworkType } from '@/types/api';
import { cn } from '@/lib/utils';
import { useLocalStorage } from '@/lib/hooks';
import { useToast } from '../Toast';
import { Search, Copy, Check, Lock, Unlock, Users, X, Download, Eye, EyeOff, ExternalLink } from 'lucide-react';

interface RoutesTabProps {
  routes: FrontendRoute[];
  jobId?: string;
  baseUrl?: string; // Base URL of the scanned site for building links
}

// Framework badge colors
const frameworkColors: Record<FrameworkType | string, string> = {
  'React': 'bg-cyan-500/20 text-cyan-400',
  'Vue': 'bg-emerald-500/20 text-emerald-400',
  'Angular': 'bg-red-500/20 text-red-400',
  'Next.js': 'bg-zinc-600/40 text-zinc-200',
  'Nuxt': 'bg-green-500/20 text-green-400',
  'SvelteKit': 'bg-orange-500/20 text-orange-400',
  'Other': 'bg-zinc-700/50 text-zinc-400',
};

// Build full URL for a route
function buildRouteUrl(baseUrl: string | undefined, routePath: string): string | null {
  if (!baseUrl) return null;

  try {
    const base = new URL(baseUrl);
    // Handle different path formats
    const cleanPath = routePath.startsWith('/') ? routePath : '/' + routePath;
    return `${base.origin}${cleanPath}`;
  } catch {
    return null;
  }
}

export function RoutesTab({ routes, jobId = 'default', baseUrl }: RoutesTabProps) {
  const { copyToast } = useToast();
  const searchRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [authFilter, setAuthFilter] = useState<boolean | null>(null);
  const [frameworkFilter, setFrameworkFilter] = useState<string | null>(null);
  const [showDismissed, setShowDismissed] = useState(false);
  const [dismissed, setDismissed] = useLocalStorage<string[]>(`dismissed-routes-${jobId}`, []);

  // Extract unique frameworks from routes
  const frameworks = useMemo(() => {
    const fws = new Set<string>();
    routes.forEach(r => {
      if (r.framework) fws.add(r.framework);
    });
    return Array.from(fws).sort();
  }, [routes]);

  const filtered = useMemo(() => {
    return routes.filter((r) => {
      const id = r.path;
      if (!showDismissed && dismissed.includes(id)) return false;

      const matchesSearch =
        r.path.toLowerCase().includes(search.toLowerCase()) ||
        r.component?.toLowerCase().includes(search.toLowerCase()) ||
        r.framework?.toLowerCase().includes(search.toLowerCase()) ||
        r.description?.toLowerCase().includes(search.toLowerCase());

      const matchesAuth = authFilter === null || r.auth_required === authFilter;
      const matchesFramework = frameworkFilter === null || r.framework === frameworkFilter;

      return matchesSearch && matchesAuth && matchesFramework;
    });
  }, [routes, search, authFilter, frameworkFilter, dismissed, showDismissed]);

  const dismissedCount = useMemo(() =>
    routes.filter(r => dismissed.includes(r.path)).length,
    [routes, dismissed]
  );

  const authCounts = useMemo(() => ({
    protected: routes.filter(r => r.auth_required).length,
    public: routes.filter(r => !r.auth_required).length,
  }), [routes]);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    copyToast();
    setTimeout(() => setCopiedId(null), 1500);
  };

  const copyAll = () => {
    const text = filtered.map(r => r.path).join('\n');
    navigator.clipboard.writeText(text);
    copyToast(`Copied ${filtered.length} routes`);
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `routes-${jobId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const dismissRoute = (route: FrontendRoute) => {
    setDismissed(prev => [...prev, route.path]);
    copyToast('Marked as false positive');
  };

  const restoreRoute = (route: FrontendRoute) => {
    setDismissed(prev => prev.filter(d => d !== route.path));
  };

  if (routes.length === 0) {
    return (
      <div className="py-16 text-center text-zinc-500">
        No routes discovered
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {/* Toolbar */}
      <div className="sticky top-0 z-10 border-b border-zinc-800 bg-zinc-900/95 backdrop-blur-sm p-3 space-y-3">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              ref={searchRef}
              type="text"
              placeholder="Search routes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-md border border-zinc-700 bg-zinc-800/50 py-1.5 pl-9 pr-8 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-zinc-500 hover:text-zinc-300"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            onClick={copyAll}
            className="flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-800/50 px-2.5 py-1.5 text-xs text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
          >
            <Copy className="h-3.5 w-3.5" />
            Copy All
          </button>

          <button
            onClick={exportJson}
            className="flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-800/50 px-2.5 py-1.5 text-xs text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </button>
        </div>

        {/* Filters */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setAuthFilter(authFilter === true ? null : true)}
              className={cn(
                'flex items-center gap-1.5 rounded-md px-2 py-1 text-xs transition-all',
                authFilter === true
                  ? 'bg-amber-500/20 text-amber-400'
                  : 'text-zinc-500 hover:text-zinc-300'
              )}
            >
              <Lock className="h-3 w-3" />
              Protected ({authCounts.protected})
            </button>
            <button
              onClick={() => setAuthFilter(authFilter === false ? null : false)}
              className={cn(
                'flex items-center gap-1.5 rounded-md px-2 py-1 text-xs transition-all',
                authFilter === false
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : 'text-zinc-500 hover:text-zinc-300'
              )}
            >
              <Unlock className="h-3 w-3" />
              Public ({authCounts.public})
            </button>

            {/* Framework filters */}
            {frameworks.length > 0 && (
              <div className="ml-2 flex items-center gap-1 border-l border-zinc-700 pl-2">
                {frameworks.map((fw) => (
                  <button
                    key={fw}
                    onClick={() => setFrameworkFilter(frameworkFilter === fw ? null : fw)}
                    className={cn(
                      'rounded px-2 py-0.5 text-xs font-medium transition-all',
                      frameworkFilter === fw
                        ? frameworkColors[fw] || frameworkColors['Other']
                        : 'bg-zinc-800 text-zinc-500 hover:text-zinc-300'
                    )}
                  >
                    {fw}
                  </button>
                ))}
              </div>
            )}

            {dismissedCount > 0 && (
              <button
                onClick={() => setShowDismissed(!showDismissed)}
                className={cn(
                  'flex items-center gap-1 rounded-md px-2 py-1 text-xs transition-colors',
                  showDismissed
                    ? 'bg-zinc-700 text-zinc-300'
                    : 'text-zinc-500 hover:text-zinc-300'
                )}
              >
                {showDismissed ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                {dismissedCount} hidden
              </button>
            )}
          </div>

          <span className="text-xs text-zinc-500">
            {filtered.length} route{filtered.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Routes List */}
      <div className="divide-y divide-zinc-800/50">
        {filtered.map((route, idx) => {
          const isDismissed = dismissed.includes(route.path);
          const routeUrl = buildRouteUrl(baseUrl, route.path);

          return (
            <div
              key={idx}
              className={cn(
                'group flex items-center gap-3 p-4 hover:bg-zinc-800/30',
                isDismissed && 'opacity-50'
              )}
            >
              {route.auth_required ? (
                <Lock className="h-4 w-4 flex-shrink-0 text-amber-500" />
              ) : (
                <Unlock className="h-4 w-4 flex-shrink-0 text-emerald-500" />
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  {routeUrl ? (
                    <a
                      href={routeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group/link flex items-center gap-1.5 font-mono text-sm text-blue-400 hover:text-blue-300"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <code>{route.path}</code>
                      <ExternalLink className="h-3 w-3 opacity-0 transition-opacity group-hover/link:opacity-100" />
                    </a>
                  ) : (
                    <code
                      className="cursor-pointer font-mono text-sm text-blue-400 hover:text-blue-300"
                      onClick={() => copyToClipboard(route.path, `route-${idx}`)}
                    >
                      {route.path}
                    </code>
                  )}
                  {route.framework && (
                    <span
                      className={cn(
                        'rounded px-1.5 py-0.5 text-[10px] font-medium',
                        frameworkColors[route.framework] || frameworkColors['Other']
                      )}
                    >
                      {route.framework}
                    </span>
                  )}
                  {copiedId === `route-${idx}` && (
                    <Check className="h-3 w-3 text-emerald-400" />
                  )}
                </div>

                <div className="mt-1 flex items-center gap-3 text-xs text-zinc-500">
                  {route.component && (
                    <span>
                      Component: <span className="text-zinc-400">{route.component}</span>
                    </span>
                  )}
                  {route.description && (
                    <span className="truncate">{route.description}</span>
                  )}
                </div>

                {route.roles && route.roles.length > 0 && (
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <Users className="h-3 w-3 text-zinc-600" />
                    <div className="flex gap-1">
                      {route.roles.map((role, i) => (
                        <span
                          key={i}
                          className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400"
                        >
                          {role}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                <button
                  onClick={() => copyToClipboard(route.path, `route-copy-${idx}`)}
                  className="rounded p-1 text-zinc-600 hover:bg-zinc-700 hover:text-zinc-400"
                  title="Copy path"
                >
                  {copiedId === `route-copy-${idx}` ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>

                {isDismissed ? (
                  <button
                    onClick={() => restoreRoute(route)}
                    className="rounded p-1 text-zinc-500 hover:bg-zinc-700 hover:text-zinc-300"
                    title="Restore"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    onClick={() => dismissRoute(route)}
                    className="rounded p-1 text-zinc-600 hover:bg-zinc-700 hover:text-zinc-400"
                    title="Mark as false positive"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="py-12 text-center text-zinc-500">
          {search || authFilter !== null ? 'No routes match your filters' : 'No routes to show'}
        </div>
      )}
    </div>
  );
}
