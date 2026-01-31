'use client';

import { cn, formatDate } from '@/lib/utils';
import type { Job } from '@/types/api';
import { StatusBadge } from './StatusBadge';
import { ProgressBar } from './ProgressBar';
import { useToast } from './Toast';
import { ExternalLink, Clock, Zap, Copy, Check, Globe, Key, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

interface JobListItemProps {
  job: Job;
}

export function JobListItem({ job }: JobListItemProps) {
  const { copyToast } = useToast();
  const [copied, setCopied] = useState(false);
  const isProcessing = job.status === 'processing';
  const isCompleted = job.status === 'completed';

  const handleCopyUrl = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard.writeText(job.url);
    setCopied(true);
    copyToast();
    setTimeout(() => setCopied(false), 1500);
  };

  // Extract domain from URL
  const getDomain = (url: string) => {
    try {
      return new URL(url).hostname;
    } catch {
      return url;
    }
  };

  const result = job.result;
  const endpointCount = result?.endpoints?.length || 0;
  const secretCount = result?.secrets?.length || 0;
  const vulnCount = result?.dom_injections?.length || 0;

  return (
    <Link href={`/jobs/${job.id}`}>
      <div
        className={cn(
          'group flex items-center gap-4 rounded-lg border border-transparent p-3 transition-all',
          'hover:border-zinc-800 hover:bg-zinc-900/50'
        )}
      >
        {/* Status indicator dot */}
        <div
          className={cn(
            'h-2 w-2 flex-shrink-0 rounded-full',
            job.status === 'completed' && 'bg-emerald-500',
            job.status === 'processing' && 'bg-blue-500 animate-pulse',
            job.status === 'pending' && 'bg-amber-500',
            job.status === 'failed' && 'bg-red-500',
            job.status === 'cancelled' && 'bg-zinc-500'
          )}
        />

        {/* Main content */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-medium text-zinc-200 group-hover:text-white">
              {getDomain(job.url)}
            </span>
            <button
              onClick={handleCopyUrl}
              className="rounded p-0.5 text-zinc-600 opacity-0 transition-all hover:bg-zinc-800 hover:text-zinc-400 group-hover:opacity-100"
              title="Copy URL"
            >
              {copied ? (
                <Check className="h-3 w-3 text-emerald-400" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
            </button>
          </div>

          <div className="mt-1 flex items-center gap-3 text-xs text-zinc-500">
            <span>{formatDate(job.created_at)}</span>
            {job.options?.ai_provider && (
              <span className="flex items-center gap-1">
                <Zap className="h-3 w-3" />
                {job.options.ai_provider}
              </span>
            )}
          </div>

          {isProcessing && (
            <div className="mt-2 max-w-xs">
              <ProgressBar value={job.progress} size="sm" />
            </div>
          )}
        </div>

        {/* Result counts for completed jobs */}
        {isCompleted && result && (
          <div className="hidden items-center gap-3 text-xs sm:flex">
            {endpointCount > 0 && (
              <span className="flex items-center gap-1 text-zinc-500">
                <Globe className="h-3 w-3" />
                {endpointCount}
              </span>
            )}
            {secretCount > 0 && (
              <span className="flex items-center gap-1 text-amber-500">
                <Key className="h-3 w-3" />
                {secretCount}
              </span>
            )}
            {vulnCount > 0 && (
              <span className="flex items-center gap-1 text-red-500">
                <ShieldAlert className="h-3 w-3" />
                {vulnCount}
              </span>
            )}
          </div>
        )}

        {/* Status badge */}
        <StatusBadge status={job.status} size="sm" />
      </div>
    </Link>
  );
}
