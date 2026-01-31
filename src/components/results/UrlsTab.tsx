'use client';

import { useState, useMemo, useRef } from 'react';
import type { DiscoveredURL } from '@/types/api';
import { cn } from '@/lib/utils';
import { useLocalStorage } from '@/lib/hooks';
import { useToast } from '../Toast';
import {
  Search,
  Copy,
  Check,
  ExternalLink,
  Globe,
  Server,
  Cloud,
  Link2,
  X,
  Download,
  Eye,
  EyeOff,
} from 'lucide-react';

interface UrlsTabProps {
  urls: DiscoveredURL[];
  jobId?: string;
}

const typeConfig: Record<string, { icon: typeof Globe; color: string; label: string }> = {
  api: { icon: Server, color: 'text-blue-400 bg-blue-500/10', label: 'API' },
  cdn: { icon: Cloud, color: 'text-purple-400 bg-purple-500/10', label: 'CDN' },
  external: { icon: ExternalLink, color: 'text-amber-400 bg-amber-500/10', label: 'External' },
  internal: { icon: Link2, color: 'text-emerald-400 bg-emerald-500/10', label: 'Internal' },
};

export function UrlsTab({ urls, jobId = 'default' }: UrlsTabProps) {
  const { copyToast } = useToast();
  const searchRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<string | null>(null);
  const [showDismissed, setShowDismissed] = useState(false);
  const [dismissed, setDismissed] = useLocalStorage<string[]>(`dismissed-urls-${jobId}`, []);

  const types = useMemo(() =>
    [...new Set(urls.map(u => u.type).filter(Boolean))],
    [urls]
  );

  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    urls.forEach(u => {
      if (u.type) counts[u.type] = (counts[u.type] || 0) + 1;
    });
    return counts;
  }, [urls]);

  const filtered = useMemo(() => {
    return urls.filter((u) => {
      if (!showDismissed && dismissed.includes(u.url)) return false;

      const matchesSearch =
        u.url.toLowerCase().includes(search.toLowerCase()) ||
        u.description?.toLowerCase().includes(search.toLowerCase());

      const matchesType = !typeFilter || u.type === typeFilter;

      return matchesSearch && matchesType;
    });
  }, [urls, search, typeFilter, dismissed, showDismissed]);

  const dismissedCount = useMemo(() =>
    urls.filter(u => dismissed.includes(u.url)).length,
    [urls, dismissed]
  );

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    copyToast();
    setTimeout(() => setCopiedId(null), 1500);
  };

  const copyAll = () => {
    const text = filtered.map(u => u.url).join('\n');
    navigator.clipboard.writeText(text);
    copyToast(`Copied ${filtered.length} URLs`);
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `urls-${jobId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const dismissUrl = (url: DiscoveredURL) => {
    setDismissed(prev => [...prev, url.url]);
    copyToast('Marked as false positive');
  };

  const restoreUrl = (url: DiscoveredURL) => {
    setDismissed(prev => prev.filter(d => d !== url.url));
  };

  if (urls.length === 0) {
    return (
      <div className="py-16 text-center text-zinc-500">
        No URLs discovered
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
              placeholder="Search URLs..."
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
            {types.map((type) => {
              const config = typeConfig[type] || { icon: Globe, color: 'text-zinc-400 bg-zinc-500/10', label: type };
              const Icon = config.icon;
              return (
                <button
                  key={type}
                  onClick={() => setTypeFilter(typeFilter === type ? null : type)}
                  className={cn(
                    'flex items-center gap-1.5 rounded-md px-2 py-1 text-xs transition-all',
                    typeFilter === type
                      ? config.color
                      : 'text-zinc-500 hover:text-zinc-300'
                  )}
                >
                  <Icon className="h-3 w-3" />
                  {config.label} ({typeCounts[type] || 0})
                </button>
              );
            })}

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
            {filtered.length} URL{filtered.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* URLs List */}
      <div className="divide-y divide-zinc-800/50">
        {filtered.map((url, idx) => {
          const config = typeConfig[url.type] || { icon: Globe, color: 'text-zinc-400 bg-zinc-500/10', label: url.type };
          const Icon = config.icon;
          const isDismissed = dismissed.includes(url.url);

          return (
            <div
              key={idx}
              className={cn(
                'group flex items-center gap-3 p-3 hover:bg-zinc-800/30',
                isDismissed && 'opacity-50'
              )}
            >
              <div className={cn('rounded-md p-1.5', config.color)}>
                <Icon className="h-3.5 w-3.5" />
              </div>

              <div className="min-w-0 flex-1">
                <code
                  className="block cursor-pointer truncate font-mono text-sm text-zinc-300 hover:text-white"
                  onClick={() => copyToClipboard(url.url, `url-${idx}`)}
                  title={url.url}
                >
                  {url.url}
                </code>
                {url.description && (
                  <p className="mt-0.5 truncate text-xs text-zinc-600">{url.description}</p>
                )}
              </div>

              <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                {copiedId === `url-${idx}` ? (
                  <span className="rounded p-1">
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  </span>
                ) : (
                  <button
                    onClick={() => copyToClipboard(url.url, `url-${idx}`)}
                    className="rounded p-1 text-zinc-600 hover:bg-zinc-700 hover:text-zinc-400"
                    title="Copy URL"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                )}

                <a
                  href={url.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded p-1 text-zinc-600 hover:bg-zinc-700 hover:text-zinc-400"
                  title="Open in new tab"
                  onClick={(e) => e.stopPropagation()}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>

                {isDismissed ? (
                  <button
                    onClick={() => restoreUrl(url)}
                    className="rounded p-1 text-zinc-500 hover:bg-zinc-700 hover:text-zinc-300"
                    title="Restore"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    onClick={() => dismissUrl(url)}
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
          {search || typeFilter ? 'No URLs match your filters' : 'No URLs to show'}
        </div>
      )}
    </div>
  );
}
