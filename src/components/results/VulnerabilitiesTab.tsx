'use client';

import { useState, useMemo, useRef } from 'react';
import type { DOMInjection } from '@/types/api';
import { cn, getSeverityColor } from '@/lib/utils';
import { useLocalStorage } from '@/lib/hooks';
import { useToast } from '../Toast';
import {
  Search,
  Copy,
  Check,
  ChevronDown,
  ChevronRight,
  X,
  Download,
  AlertTriangle,
  ShieldCheck,
  Eye,
  EyeOff,
} from 'lucide-react';

interface VulnerabilitiesTabProps {
  vulnerabilities: DOMInjection[];
  jobId?: string;
}

export function VulnerabilitiesTab({ vulnerabilities, jobId = 'default' }: VulnerabilitiesTabProps) {
  const { copyToast } = useToast();
  const searchRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [severityFilter, setSeverityFilter] = useState<string | null>(null);
  const [showDismissed, setShowDismissed] = useState(false);
  const [dismissed, setDismissed] = useLocalStorage<string[]>(`dismissed-vulns-${jobId}`, []);

  const severityCounts = useMemo(() => ({
    high: vulnerabilities.filter(v => v.severity === 'high').length,
    medium: vulnerabilities.filter(v => v.severity === 'medium').length,
    low: vulnerabilities.filter(v => v.severity === 'low').length,
  }), [vulnerabilities]);

  const filtered = useMemo(() => {
    return vulnerabilities.filter((v) => {
      const id = `${v.type}-${v.sink}-${v.source_file}`;
      if (!showDismissed && dismissed.includes(id)) return false;

      const matchesSearch =
        v.type.toLowerCase().includes(search.toLowerCase()) ||
        v.sink?.toLowerCase().includes(search.toLowerCase()) ||
        v.description?.toLowerCase().includes(search.toLowerCase());

      const matchesSeverity = !severityFilter || v.severity === severityFilter;

      return matchesSearch && matchesSeverity;
    });
  }, [vulnerabilities, search, severityFilter, dismissed, showDismissed]);

  const dismissedCount = useMemo(() =>
    vulnerabilities.filter(v => dismissed.includes(`${v.type}-${v.sink}-${v.source_file}`)).length,
    [vulnerabilities, dismissed]
  );

  const toggleExpand = (idx: number) => {
    const next = new Set(expandedIds);
    if (next.has(idx)) {
      next.delete(idx);
    } else {
      next.add(idx);
    }
    setExpandedIds(next);
  };

  const expandAll = () => setExpandedIds(new Set(filtered.map((_, i) => i)));
  const collapseAll = () => setExpandedIds(new Set());

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    copyToast();
    setTimeout(() => setCopiedId(null), 1500);
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vulnerabilities-${jobId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const dismissVuln = (vuln: DOMInjection) => {
    const id = `${vuln.type}-${vuln.sink}-${vuln.source_file}`;
    setDismissed(prev => [...prev, id]);
    copyToast('Marked as false positive');
  };

  const restoreVuln = (vuln: DOMInjection) => {
    const id = `${vuln.type}-${vuln.sink}-${vuln.source_file}`;
    setDismissed(prev => prev.filter(d => d !== id));
  };

  if (vulnerabilities.length === 0) {
    return (
      <div className="py-16 text-center">
        <ShieldCheck className="mx-auto h-8 w-8 text-emerald-500/50" />
        <p className="mt-3 text-zinc-500">No vulnerabilities discovered</p>
        <p className="mt-1 text-xs text-zinc-600">No DOM-based security issues found</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {/* Severity summary */}
      <div className="flex items-center gap-4 border-b border-zinc-800 bg-zinc-900/50 px-4 py-3">
        <AlertTriangle className="h-4 w-4 text-red-500" />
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
              {severityCounts.high} Critical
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
              placeholder="Search vulnerabilities..."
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
            onClick={expandedIds.size === filtered.length ? collapseAll : expandAll}
            className="flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-800/50 px-2.5 py-1.5 text-xs text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
          >
            {expandedIds.size === filtered.length ? 'Collapse All' : 'Expand All'}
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

      {/* Vulnerabilities List */}
      <div className="divide-y divide-zinc-800/50">
        {filtered.map((vuln, idx) => {
          const isExpanded = expandedIds.has(idx);
          const isDismissed = dismissed.includes(`${vuln.type}-${vuln.sink}-${vuln.source_file}`);

          return (
            <div
              key={idx}
              className={cn('group', isDismissed && 'opacity-50')}
            >
              <div
                className="flex cursor-pointer items-start gap-3 p-4 hover:bg-zinc-800/30"
                onClick={() => toggleExpand(idx)}
              >
                <button className="mt-0.5 text-zinc-600">
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </button>

                <AlertTriangle
                  className={cn(
                    'mt-0.5 h-4 w-4 flex-shrink-0',
                    vuln.severity === 'high' ? 'text-red-400' :
                    vuln.severity === 'medium' ? 'text-amber-400' : 'text-blue-400'
                  )}
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-zinc-200">{vuln.type}</span>
                    <span
                      className={cn(
                        'rounded-full border px-2 py-0.5 text-xs font-medium',
                        getSeverityColor(vuln.severity)
                      )}
                    >
                      {vuln.severity}
                    </span>
                  </div>
                  {vuln.sink && (
                    <p className="mt-1 text-sm text-zinc-500">
                      Sink: <code className="text-zinc-400">{vuln.sink}</code>
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                  {isDismissed ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        restoreVuln(vuln);
                      }}
                      className="rounded p-1 text-zinc-500 hover:bg-zinc-700 hover:text-zinc-300"
                      title="Restore"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        dismissVuln(vuln);
                      }}
                      className="rounded p-1 text-zinc-600 hover:bg-zinc-700 hover:text-zinc-400"
                      title="Mark as false positive"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {isExpanded && (
                <div className="border-t border-zinc-800/30 bg-zinc-900/30 px-4 py-3 pl-12">
                  {vuln.description && (
                    <p className="mb-3 text-sm text-zinc-400">{vuln.description}</p>
                  )}

                  <div className="space-y-2 text-sm">
                    {vuln.source && (
                      <div>
                        <span className="text-zinc-600">Source: </span>
                        <code className="text-zinc-300">{vuln.source}</code>
                      </div>
                    )}

                    {vuln.code_snippet && (
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-zinc-600">Vulnerable Code:</span>
                          <button
                            onClick={() => copyToClipboard(vuln.code_snippet!, `code-${idx}`)}
                            className="rounded p-1 text-zinc-600 hover:bg-zinc-700 hover:text-zinc-400"
                          >
                            {copiedId === `code-${idx}` ? (
                              <Check className="h-3 w-3 text-emerald-400" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        </div>
                        <pre className="mt-1 overflow-x-auto rounded bg-zinc-800 p-3 font-mono text-xs text-zinc-300">
                          {vuln.code_snippet}
                        </pre>
                      </div>
                    )}

                    {vuln.source_file && (
                      <div className="text-zinc-600">
                        {vuln.source_file}
                        {vuln.line_number && vuln.line_number > 0 && `:${vuln.line_number}`}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="py-12 text-center text-zinc-500">
          {search || severityFilter ? 'No vulnerabilities match your filters' : 'No vulnerabilities to show'}
        </div>
      )}
    </div>
  );
}
