'use client';

import { useState, useMemo, useRef } from 'react';
import type { DiscoveredSecret } from '@/types/api';
import { cn, getSeverityColor } from '@/lib/utils';
import { useLocalStorage } from '@/lib/hooks';
import { useToast } from '../Toast';
import {
  Search,
  Copy,
  Check,
  Eye,
  EyeOff,
  X,
  Download,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';

interface SecretsTabProps {
  secrets: DiscoveredSecret[];
  jobId?: string;
}

export function SecretsTab({ secrets, jobId = 'default' }: SecretsTabProps) {
  const { copyToast } = useToast();
  const searchRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [severityFilter, setSeverityFilter] = useState<string | null>(null);
  const [showDismissed, setShowDismissed] = useState(false);
  const [dismissed, setDismissed] = useLocalStorage<string[]>(`dismissed-secrets-${jobId}`, []);

  const severityCounts = useMemo(() => ({
    high: secrets.filter(s => s.severity === 'high').length,
    medium: secrets.filter(s => s.severity === 'medium').length,
    low: secrets.filter(s => s.severity === 'low').length,
  }), [secrets]);

  const filtered = useMemo(() => {
    return secrets.filter((s) => {
      const id = `${s.type}-${s.value.slice(0, 20)}`;
      if (!showDismissed && dismissed.includes(id)) return false;

      const matchesSearch =
        s.type.toLowerCase().includes(search.toLowerCase()) ||
        s.description?.toLowerCase().includes(search.toLowerCase()) ||
        s.value.toLowerCase().includes(search.toLowerCase());

      const matchesSeverity = !severityFilter || s.severity === severityFilter;

      return matchesSearch && matchesSeverity;
    });
  }, [secrets, search, severityFilter, dismissed, showDismissed]);

  const dismissedCount = useMemo(() =>
    secrets.filter(s => dismissed.includes(`${s.type}-${s.value.slice(0, 20)}`)).length,
    [secrets, dismissed]
  );

  const copyToClipboard = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedId(idx);
    copyToast();
    setTimeout(() => setCopiedId(null), 1500);
  };

  const copyAll = () => {
    const text = filtered.map(s => `${s.type}: ${s.value}`).join('\n');
    navigator.clipboard.writeText(text);
    copyToast(`Copied ${filtered.length} secrets`);
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `secrets-${jobId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const dismissSecret = (secret: DiscoveredSecret) => {
    const id = `${secret.type}-${secret.value.slice(0, 20)}`;
    setDismissed(prev => [...prev, id]);
    copyToast('Marked as false positive');
  };

  const restoreSecret = (secret: DiscoveredSecret) => {
    const id = `${secret.type}-${secret.value.slice(0, 20)}`;
    setDismissed(prev => prev.filter(d => d !== id));
  };

  if (secrets.length === 0) {
    return (
      <div className="py-16 text-center">
        <ShieldCheck className="mx-auto h-8 w-8 text-emerald-500/50" />
        <p className="mt-3 text-zinc-500">No secrets discovered</p>
        <p className="mt-1 text-xs text-zinc-600">This is good news!</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {/* Severity summary */}
      <div className="flex items-center gap-4 border-b border-zinc-800 bg-zinc-900/50 px-4 py-3">
        <AlertTriangle className="h-4 w-4 text-amber-500" />
        <div className="flex items-center gap-4 text-sm">
          {severityCounts.high > 0 && (
            <button
              onClick={() => setSeverityFilter(severityFilter === 'high' ? null : 'high')}
              className={cn(
                'flex items-center gap-1.5 rounded-full px-2 py-0.5 transition-all',
                severityFilter === 'high'
                  ? 'bg-red-500/20 text-red-400'
                  : 'text-red-400 hover:bg-red-500/10'
              )}
            >
              <span className="h-2 w-2 rounded-full bg-red-500" />
              {severityCounts.high} High
            </button>
          )}
          {severityCounts.medium > 0 && (
            <button
              onClick={() => setSeverityFilter(severityFilter === 'medium' ? null : 'medium')}
              className={cn(
                'flex items-center gap-1.5 rounded-full px-2 py-0.5 transition-all',
                severityFilter === 'medium'
                  ? 'bg-amber-500/20 text-amber-400'
                  : 'text-amber-400 hover:bg-amber-500/10'
              )}
            >
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              {severityCounts.medium} Medium
            </button>
          )}
          {severityCounts.low > 0 && (
            <button
              onClick={() => setSeverityFilter(severityFilter === 'low' ? null : 'low')}
              className={cn(
                'flex items-center gap-1.5 rounded-full px-2 py-0.5 transition-all',
                severityFilter === 'low'
                  ? 'bg-blue-500/20 text-blue-400'
                  : 'text-blue-400 hover:bg-blue-500/10'
              )}
            >
              <span className="h-2 w-2 rounded-full bg-blue-500" />
              {severityCounts.low} Low
            </button>
          )}
        </div>
      </div>

      {/* Toolbar */}
      <div className="sticky top-0 z-10 border-b border-zinc-800 bg-zinc-900/95 backdrop-blur-sm p-3">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              ref={searchRef}
              type="text"
              placeholder="Search secrets..."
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

          {dismissedCount > 0 && (
            <button
              onClick={() => setShowDismissed(!showDismissed)}
              className={cn(
                'flex items-center gap-1 rounded-md px-2 py-1.5 text-xs transition-colors',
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
      </div>

      {/* Secrets List */}
      <div className="divide-y divide-zinc-800/50">
        {filtered.map((secret, idx) => {
          const isDismissed = dismissed.includes(`${secret.type}-${secret.value.slice(0, 20)}`);

          return (
            <div
              key={idx}
              className={cn(
                'group p-4 hover:bg-zinc-800/30',
                isDismissed && 'opacity-50'
              )}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'rounded-full border px-2 py-0.5 text-xs font-medium',
                        getSeverityColor(secret.severity)
                      )}
                    >
                      {secret.severity}
                    </span>
                    <span className="font-medium text-zinc-200">{secret.type}</span>
                  </div>

                  {secret.description && (
                    <p className="mt-1.5 text-sm text-zinc-400">{secret.description}</p>
                  )}

                  {/* Secret value - always visible */}
                  <div className="mt-2 flex items-center gap-2">
                    <code className="flex-1 rounded bg-zinc-800 px-2 py-1.5 font-mono text-sm text-zinc-200 break-all">
                      {secret.value}
                    </code>

                    <button
                      onClick={() => copyToClipboard(secret.value, idx)}
                      className="shrink-0 rounded p-1.5 text-zinc-500 hover:bg-zinc-700 hover:text-zinc-300"
                      title="Copy value"
                    >
                      {copiedId === idx ? (
                        <Check className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>

                    {isDismissed ? (
                      <button
                        onClick={() => restoreSecret(secret)}
                        className="shrink-0 rounded p-1.5 text-zinc-500 hover:bg-zinc-700 hover:text-zinc-300"
                        title="Restore"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    ) : (
                      <button
                        onClick={() => dismissSecret(secret)}
                        className="shrink-0 rounded p-1.5 text-zinc-600 opacity-0 transition-opacity hover:bg-zinc-700 hover:text-zinc-400 group-hover:opacity-100"
                        title="Mark as false positive"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {secret.source_file && (
                    <p className="mt-2 text-xs text-zinc-600">
                      {secret.source_file}
                      {secret.line_number && secret.line_number > 0 && `:${secret.line_number}`}
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="py-12 text-center text-zinc-500">
          {search || severityFilter ? 'No secrets match your filters' : 'No secrets to show'}
        </div>
      )}
    </div>
  );
}
