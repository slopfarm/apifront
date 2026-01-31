'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import type { APIEndpoint } from '@/types/api';
import { cn, getMethodColor } from '@/lib/utils';
import { useLocalStorage } from '@/lib/hooks';
import { useToast } from '../Toast';
import { HttpRequestBuilder } from '../HttpRequestBuilder';
import {
  Search,
  Copy,
  Check,
  ChevronDown,
  ChevronRight,
  X,
  Download,
  Eye,
  EyeOff,
  ChevronsUpDown,
} from 'lucide-react';

interface EndpointsTabProps {
  endpoints: APIEndpoint[];
  jobId?: string;
  observedDomains?: string[];
}

type SortKey = 'method' | 'path' | 'type';

export function EndpointsTab({ endpoints, jobId = 'default', observedDomains = [] }: EndpointsTabProps) {
  const { copyToast } = useToast();
  const searchRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [methodFilter, setMethodFilter] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>('path');
  const [showDismissed, setShowDismissed] = useState(false);
  const [dismissed, setDismissed] = useLocalStorage<string[]>(`dismissed-endpoints-${jobId}`, []);

  // Collect all domains from endpoints
  const allDomains = useMemo(() => {
    const domains = new Set<string>();
    endpoints.forEach(e => {
      if (e.base_url) domains.add(e.base_url);
      if (e.full_url) {
        try {
          domains.add(new URL(e.full_url).origin);
        } catch {}
      }
    });
    observedDomains.forEach(d => domains.add(d));
    return [...domains];
  }, [endpoints, observedDomains]);

  // Focus search on / key
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement !== searchRef.current) {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === 'Escape' && document.activeElement === searchRef.current) {
        setSearch('');
        searchRef.current?.blur();
      }
      // E to expand all, C to collapse all
      if (document.activeElement?.tagName !== 'INPUT') {
        if (e.key.toLowerCase() === 'e') {
          setExpandedIds(new Set(filtered.map((_, i) => `endpoint-${i}`)));
        }
        if (e.key.toLowerCase() === 'c') {
          setExpandedIds(new Set());
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const methods = useMemo(() =>
    [...new Set(endpoints.map(e => e.method))].sort(),
    [endpoints]
  );

  const filtered = useMemo(() => {
    let result = endpoints.filter((e) => {
      const id = `${e.method}-${e.path}`;
      if (!showDismissed && dismissed.includes(id)) return false;

      const matchesSearch =
        e.path.toLowerCase().includes(search.toLowerCase()) ||
        e.method.toLowerCase().includes(search.toLowerCase()) ||
        e.full_url?.toLowerCase().includes(search.toLowerCase()) ||
        e.description?.toLowerCase().includes(search.toLowerCase());

      const matchesMethod = !methodFilter || e.method === methodFilter;

      return matchesSearch && matchesMethod;
    });

    // Sort
    result.sort((a, b) => {
      if (sortKey === 'method') return a.method.localeCompare(b.method);
      if (sortKey === 'path') return a.path.localeCompare(b.path);
      if (sortKey === 'type') return (a.api_type || '').localeCompare(b.api_type || '');
      return 0;
    });

    return result;
  }, [endpoints, search, methodFilter, dismissed, showDismissed, sortKey]);

  const dismissedCount = useMemo(() =>
    endpoints.filter(e => dismissed.includes(`${e.method}-${e.path}`)).length,
    [endpoints, dismissed]
  );

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    copyToast();
    setTimeout(() => setCopiedId(null), 1500);
  };

  const copyAll = () => {
    const text = filtered.map(e => `${e.method} ${e.full_url || e.path}`).join('\n');
    navigator.clipboard.writeText(text);
    copyToast(`Copied ${filtered.length} endpoints`);
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `endpoints-${jobId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleExpand = (id: string) => {
    const next = new Set(expandedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setExpandedIds(next);
  };

  const dismissEndpoint = (e: React.MouseEvent, endpoint: APIEndpoint) => {
    e.stopPropagation();
    const id = `${endpoint.method}-${endpoint.path}`;
    setDismissed(prev => [...prev, id]);
    copyToast('Marked as false positive');
  };

  const restoreEndpoint = (e: React.MouseEvent, endpoint: APIEndpoint) => {
    e.stopPropagation();
    const id = `${endpoint.method}-${endpoint.path}`;
    setDismissed(prev => prev.filter(d => d !== id));
  };

  if (endpoints.length === 0) {
    return (
      <div className="py-16 text-center text-zinc-500">
        No endpoints discovered
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {/* Toolbar */}
      <div className="sticky top-0 z-10 border-b border-zinc-800 bg-zinc-900/95 backdrop-blur-sm p-3 space-y-3">
        {/* Search and actions */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              ref={searchRef}
              type="text"
              placeholder="Search endpoints... (press /)"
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
            title="Copy all visible endpoints"
          >
            <Copy className="h-3.5 w-3.5" />
            Copy All
          </button>

          <button
            onClick={exportJson}
            className="flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-800/50 px-2.5 py-1.5 text-xs text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
            title="Export as JSON"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </button>
        </div>

        {/* Filters */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {/* Method filter */}
            <div className="flex items-center gap-1">
              {methods.map((method) => (
                <button
                  key={method}
                  onClick={() => setMethodFilter(methodFilter === method ? null : method)}
                  className={cn(
                    'rounded px-2 py-0.5 text-xs font-medium transition-all',
                    methodFilter === method
                      ? getMethodColor(method)
                      : 'bg-zinc-800 text-zinc-500 hover:text-zinc-300'
                  )}
                >
                  {method}
                </button>
              ))}
            </div>

            {/* Show dismissed toggle */}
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

          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <span>{filtered.length} endpoint{filtered.length !== 1 ? 's' : ''}</span>
            <button
              onClick={() => setSortKey(sortKey === 'path' ? 'method' : 'path')}
              className="flex items-center gap-1 text-zinc-500 hover:text-zinc-300"
            >
              <ChevronsUpDown className="h-3 w-3" />
              Sort: {sortKey}
            </button>
          </div>
        </div>
      </div>

      {/* Endpoints List */}
      <div className="divide-y divide-zinc-800/50">
        {filtered.map((endpoint, idx) => {
          const id = `endpoint-${idx}`;
          const uniqueId = `${endpoint.method}-${endpoint.path}`;
          const isExpanded = expandedIds.has(id);
          const isDismissed = dismissed.includes(uniqueId);

          return (
            <div
              key={id}
              className={cn('group', isDismissed && 'opacity-50')}
            >
              <div
                className="flex cursor-pointer items-center gap-2 px-4 py-2.5 hover:bg-zinc-800/30"
                onClick={() => toggleExpand(id)}
              >
                <button className="text-zinc-600">
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </button>

                <span
                  className={cn(
                    'rounded px-1.5 py-0.5 text-[10px] font-bold uppercase',
                    getMethodColor(endpoint.method)
                  )}
                >
                  {endpoint.method}
                </span>

                <code className="flex-1 truncate font-mono text-sm text-zinc-300">
                  {endpoint.path}
                </code>

                {endpoint.api_type && (
                  <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-500">
                    {endpoint.api_type}
                  </span>
                )}

                <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      copyToClipboard(endpoint.full_url || endpoint.path, id);
                    }}
                    className="rounded p-1 hover:bg-zinc-700"
                    title="Copy URL"
                  >
                    {copiedId === id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-zinc-500" />
                    )}
                  </button>

                  {isDismissed ? (
                    <button
                      onClick={(e) => restoreEndpoint(e, endpoint)}
                      className="rounded p-1 text-zinc-500 hover:bg-zinc-700 hover:text-zinc-300"
                      title="Restore"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <button
                      onClick={(e) => dismissEndpoint(e, endpoint)}
                      className="rounded p-1 text-zinc-600 hover:bg-zinc-700 hover:text-zinc-400"
                      title="Mark as false positive"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {isExpanded && (
                <div className="border-t border-zinc-800/30 bg-zinc-900/30 px-4 py-3 pl-10">
                  {endpoint.description && (
                    <p className="mb-3 text-sm text-zinc-400">{endpoint.description}</p>
                  )}

                  {endpoint.source_file && (
                    <p className="mb-3 text-xs text-zinc-600 font-mono">
                      Source: {endpoint.source_file}
                    </p>
                  )}

                  {/* Parameters */}
                  {endpoint.parameters && endpoint.parameters.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {endpoint.parameters.map((param, i) => (
                        <div
                          key={i}
                          className={cn(
                            'flex items-center gap-1.5 rounded px-2 py-1 text-xs',
                            param.location === 'body' && 'bg-purple-500/10 text-purple-400',
                            param.location === 'query' && 'bg-blue-500/10 text-blue-400',
                            param.location === 'header' && 'bg-amber-500/10 text-amber-400',
                            param.location === 'path' && 'bg-emerald-500/10 text-emerald-400'
                          )}
                        >
                          <code className="font-mono font-medium">{param.name}</code>
                          {param.required && (
                            <span className="text-red-400">*</span>
                          )}
                          {param.example && (
                            <span className="text-zinc-500">= {param.example}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Inline HTTP Request Builder */}
                  <HttpRequestBuilder
                    endpoint={endpoint}
                    observedDomains={allDomains}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="py-12 text-center text-zinc-500">
          {search || methodFilter ? 'No endpoints match your filters' : 'No endpoints to show'}
        </div>
      )}
    </div>
  );
}
