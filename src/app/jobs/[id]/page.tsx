'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { Job } from '@/types/api';
import { Card, CardContent } from '@/components/Card';
import { Button } from '@/components/Button';
import { StatusBadge } from '@/components/StatusBadge';
import { ProgressBar } from '@/components/ProgressBar';
import { EndpointsTab } from '@/components/results/EndpointsTab';
import { SecretsTab } from '@/components/results/SecretsTab';
import { RoutesTab } from '@/components/results/RoutesTab';
import { UrlsTab } from '@/components/results/UrlsTab';
import { VulnerabilitiesTab } from '@/components/results/VulnerabilitiesTab';
import { useToast } from '@/components/Toast';
import { cn, formatDate, formatDuration, formatBytes } from '@/lib/utils';
import {
  ArrowLeft,
  Loader2,
  XCircle,
  ExternalLink,
  Clock,
  Zap,
  FileCode2,
  Globe,
  Key,
  Route,
  Link2,
  ShieldAlert,
  Ban,
  Copy,
  Check,
  RefreshCw,
  Download,
} from 'lucide-react';
import Link from 'next/link';

type TabType = 'endpoints' | 'secrets' | 'routes' | 'urls' | 'vulnerabilities';

const tabOrder: TabType[] = ['endpoints', 'secrets', 'routes', 'urls', 'vulnerabilities'];

export default function JobDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { copyToast, toast } = useToast();
  const jobId = params.id as string;

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<TabType>('endpoints');
  const [cancelling, setCancelling] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const fetchJob = useCallback(async () => {
    try {
      const res = await api.getJob(jobId);
      setJob(res.job);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch job');
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    fetchJob();
    const interval = setInterval(() => {
      if (job?.status === 'pending' || job?.status === 'processing') {
        fetchJob();
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [fetchJob, job?.status]);

  // Keyboard shortcuts for tab switching
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const isInput =
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA';

      if (isInput) return;

      // Number keys 1-5 for tabs
      if (e.key >= '1' && e.key <= '5') {
        e.preventDefault();
        const tabIndex = parseInt(e.key) - 1;
        if (tabIndex < tabOrder.length) {
          setActiveTab(tabOrder[tabIndex]);
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const handleCancel = async () => {
    if (!job) return;
    setCancelling(true);
    try {
      await api.cancelJob(job.id);
      toast('Scan cancelled', 'success');
      fetchJob();
    } catch (err) {
      toast('Failed to cancel', 'error');
    } finally {
      setCancelling(false);
    }
  };

  const copyUrl = () => {
    if (!job) return;
    navigator.clipboard.writeText(job.url);
    setCopiedUrl(true);
    copyToast();
    setTimeout(() => setCopiedUrl(false), 1500);
  };

  const exportAllResults = () => {
    if (!job?.result) return;
    const blob = new Blob([JSON.stringify(job.result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scan-${jobId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Exported all results', 'success');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-500" />
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="space-y-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-zinc-200"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to scans
        </Link>
        <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-6 text-center">
          <XCircle className="mx-auto h-8 w-8 text-red-400" />
          <p className="mt-2 text-red-400">{error || 'Job not found'}</p>
        </div>
      </div>
    );
  }

  const result = job.result;
  const isInProgress = job.status === 'pending' || job.status === 'processing';

  const tabs = [
    {
      id: 'endpoints' as const,
      label: 'Endpoints',
      icon: Globe,
      count: result?.endpoints?.length || 0,
      shortcut: '1',
    },
    {
      id: 'secrets' as const,
      label: 'Secrets',
      icon: Key,
      count: result?.secrets?.length || 0,
      shortcut: '2',
      highlight: (result?.secrets?.length || 0) > 0,
    },
    {
      id: 'routes' as const,
      label: 'Routes',
      icon: Route,
      count: result?.routes?.length || 0,
      shortcut: '3',
    },
    {
      id: 'urls' as const,
      label: 'URLs',
      icon: Link2,
      count: result?.urls?.length || 0,
      shortcut: '4',
    },
    {
      id: 'vulnerabilities' as const,
      label: 'Vulns',
      icon: ShieldAlert,
      count: result?.dom_injections?.length || 0,
      shortcut: '5',
      highlight: (result?.dom_injections?.length || 0) > 0,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Back link */}
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-300 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to scans
      </Link>

      {/* Header Card */}
      <Card>
        <CardContent className="p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <StatusBadge status={job.status} />
                {isInProgress && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={handleCancel}
                    loading={cancelling}
                  >
                    <Ban className="h-3.5 w-3.5" />
                    Cancel
                  </Button>
                )}
              </div>

              <div className="mt-3 flex items-center gap-2">
                <h1 className="break-all text-base font-medium text-white">
                  {job.url}
                </h1>
                <button
                  onClick={copyUrl}
                  className="rounded p-1 text-zinc-600 hover:bg-zinc-800 hover:text-zinc-400"
                  title="Copy URL"
                >
                  {copiedUrl ? (
                    <Check className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {formatDate(job.created_at)}
                </span>
                {job.options?.ai_provider && (
                  <span className="flex items-center gap-1">
                    <Zap className="h-3.5 w-3.5" />
                    {job.options.ai_provider}
                  </span>
                )}
                {result?.metadata && (
                  <>
                    <span className="flex items-center gap-1">
                      <FileCode2 className="h-3.5 w-3.5" />
                      {result.metadata.total_js_files} JS files
                    </span>
                    <span className="text-zinc-600">
                      {formatBytes(result.metadata.total_js_size)} in{' '}
                      {formatDuration(result.metadata.analysis_time_ms)}
                    </span>
                  </>
                )}
              </div>

              {/* Progress for in-progress jobs */}
              {isInProgress && (
                <div className="mt-4 max-w-md">
                  <ProgressBar value={job.progress} showLabel />
                  <p className="mt-1.5 text-xs text-zinc-500">{job.message}</p>
                </div>
              )}

              {/* Error message */}
              {job.status === 'failed' && job.error && (
                <div className="mt-4 rounded-lg border border-red-500/20 bg-red-500/5 p-4">
                  {job.error.toLowerCase().includes('rate limit') ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Ban className="h-5 w-5 text-amber-400" />
                        <span className="font-medium text-amber-400">Rate Limited by AI Provider</span>
                      </div>
                      <p className="text-sm text-zinc-400">
                        The AI provider has temporarily limited requests. This usually happens when analyzing many pages quickly.
                      </p>
                      <p className="text-xs text-zinc-500 font-mono break-all">{job.error}</p>
                      <p className="pt-2 text-xs text-blue-400">
                        Wait a minute, then try scanning again
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm text-red-400">{job.error}</p>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              {result && (
                <button
                  onClick={exportAllResults}
                  className="flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-800/50 px-3 py-2 text-xs text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
                  title="Export all results as JSON"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export All
                </button>
              )}
              <a
                href={job.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-800/50 px-3 py-2 text-xs text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open URL
              </a>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results Tabs */}
      {result && job.status === 'completed' && (
        <Card>
          {/* Tab Headers */}
          <div className="flex overflow-x-auto border-b border-zinc-800">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'group flex items-center gap-1.5 whitespace-nowrap px-4 py-3 text-sm font-medium transition-colors',
                  activeTab === tab.id
                    ? 'border-b-2 border-blue-500 text-blue-400'
                    : 'text-zinc-500 hover:text-zinc-300'
                )}
              >
                <tab.icon className="h-4 w-4" />
                {tab.label}
                {tab.count > 0 && (
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
                      activeTab === tab.id
                        ? 'bg-blue-500/20 text-blue-400'
                        : tab.highlight
                        ? 'bg-red-500/20 text-red-400'
                        : 'bg-zinc-800 text-zinc-500'
                    )}
                  >
                    {tab.count}
                  </span>
                )}
                <kbd className="hidden rounded bg-zinc-800 px-1 py-0.5 font-mono text-[10px] text-zinc-600 group-hover:inline">
                  {tab.shortcut}
                </kbd>
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <CardContent className="p-0">
            {activeTab === 'endpoints' && (
              <EndpointsTab
                endpoints={result.endpoints || []}
                jobId={jobId}
                metadata={result.metadata}
              />
            )}
            {activeTab === 'secrets' && (
              <SecretsTab secrets={result.secrets || []} jobId={jobId} />
            )}
            {activeTab === 'routes' && (
              <RoutesTab routes={result.routes || []} jobId={jobId} baseUrl={result.metadata?.base_url || job.url} />
            )}
            {activeTab === 'urls' && (
              <UrlsTab urls={result.urls || []} jobId={jobId} />
            )}
            {activeTab === 'vulnerabilities' && (
              <VulnerabilitiesTab vulnerabilities={result.dom_injections || []} jobId={jobId} />
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
