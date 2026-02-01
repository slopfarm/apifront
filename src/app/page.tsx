'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '@/lib/api';
import type { Job, StatsResponse } from '@/types/api';
import { NewScanForm } from '@/components/NewScanForm';
import { JobListItem } from '@/components/JobListItem';
import { Card, CardHeader, CardContent } from '@/components/Card';
import { Button } from '@/components/Button';
import { useToast } from '@/components/Toast';
import { cn } from '@/lib/utils';
import {
  Layers,
  CheckCircle2,
  Clock,
  Loader2,
  XCircle,
  RefreshCw,
  Wifi,
  WifiOff,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

interface StatCardProps {
  label: string;
  value: number;
  icon: React.ElementType;
  color: 'blue' | 'emerald' | 'amber' | 'red' | 'zinc';
  subtitle?: string;
}

const colorMap = {
  blue: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
  emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  amber: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  red: 'text-red-400 bg-red-500/10 border-red-500/20',
  zinc: 'text-zinc-400 bg-zinc-500/10 border-zinc-500/20',
};

function StatCard({ label, value, icon: Icon, color, subtitle }: StatCardProps) {
  const displayValue = typeof value === 'number' && (isNaN(value) || value === undefined) ? 0 : value;

  return (
    <div className="group relative overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 transition-all hover:border-zinc-700 hover:bg-zinc-900">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">{label}</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-white">{displayValue}</p>
          {subtitle && <p className="mt-0.5 text-xs text-zinc-600">{subtitle}</p>}
        </div>
        <div className={cn('rounded-lg border p-2', colorMap[color])}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
    </div>
  );
}

const ITEMS_PER_PAGE = 20;

export default function Dashboard() {
  const { toast } = useToast();
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const pollRef = useRef<NodeJS.Timeout | null>(null);

  const fetchData = useCallback(async (showToast = false) => {
    try {
      const [statsRes, jobsRes] = await Promise.all([
        api.stats(),
        api.listJobs(ITEMS_PER_PAGE, offset),
      ]);
      setStats(statsRes);
      setJobs(jobsRes.jobs || []);
      setTotal(jobsRes.total || 0);
      setConnected(true);
      setLastUpdated(new Date());
      if (showToast) toast('Refreshed', 'success');
    } catch (err) {
      setConnected(false);
      if (showToast) toast('Failed to connect to API', 'error');
    } finally {
      setLoading(false);
    }
  }, [toast, offset]);

  useEffect(() => {
    fetchData();
    pollRef.current = setInterval(() => fetchData(), 3000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [fetchData]);

  // Keyboard shortcut for refresh
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'r' && !e.ctrlKey && !e.metaKey) {
        const isInput =
          document.activeElement?.tagName === 'INPUT' ||
          document.activeElement?.tagName === 'TEXTAREA';
        if (!isInput) {
          e.preventDefault();
          fetchData(true);
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [fetchData]);

  const processingJobs = jobs.filter(j => j.status === 'processing');
  const totalPages = Math.ceil(total / ITEMS_PER_PAGE);
  const currentPage = Math.floor(offset / ITEMS_PER_PAGE) + 1;

  const handlePrev = () => {
    setOffset(Math.max(0, offset - ITEMS_PER_PAGE));
  };

  const handleNext = () => {
    if (offset + ITEMS_PER_PAGE < total) {
      setOffset(offset + ITEMS_PER_PAGE);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with connection status */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white">API Scanner</h1>
          <p className="mt-0.5 text-sm text-zinc-500">
            Scan websites to discover APIs, secrets, and vulnerabilities
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div
            className={cn(
              'flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
              connected
                ? 'bg-emerald-500/10 text-emerald-400'
                : 'bg-red-500/10 text-red-400'
            )}
          >
            {connected ? (
              <>
                <Wifi className="h-3 w-3" />
                Connected
              </>
            ) : (
              <>
                <WifiOff className="h-3 w-3" />
                Disconnected
              </>
            )}
          </div>
          <button
            onClick={() => fetchData(true)}
            className="rounded-md p-1.5 text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-300"
            title="Refresh (R)"
          >
            <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
          </button>
        </div>
      </div>

      {/* New Scan Form */}
      <NewScanForm />

      {/* Stats Grid */}
      {connected && stats && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard
            label="Total Scans"
            value={stats.total_jobs ?? 0}
            icon={Layers}
            color="blue"
          />
          <StatCard
            label="Completed"
            value={stats.completed_jobs ?? 0}
            icon={CheckCircle2}
            color="emerald"
            subtitle={stats.total_jobs && stats.total_jobs > 0 ? `${Math.round(((stats.completed_jobs ?? 0) / stats.total_jobs) * 100)}% success` : undefined}
          />
          <StatCard
            label="In Progress"
            value={(stats.processing_jobs ?? 0) + (stats.pending_jobs ?? 0)}
            icon={(stats.processing_jobs ?? 0) > 0 ? Loader2 : Clock}
            color="amber"
          />
          <StatCard
            label="Failed"
            value={stats.failed_jobs ?? 0}
            icon={XCircle}
            color="red"
          />
        </div>
      )}

      {/* Processing Jobs Alert */}
      {processingJobs.length > 0 && (
        <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-3">
          <div className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
            <span className="text-sm font-medium text-blue-400">
              {processingJobs.length} scan{processingJobs.length > 1 ? 's' : ''} in progress
            </span>
          </div>
        </div>
      )}

      {/* All Scans */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between py-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-white">All Scans</h2>
            {total > 0 && (
              <span className="text-xs text-zinc-500">
                {total} total
              </span>
            )}
            {lastUpdated && (
              <span className="text-xs text-zinc-600">
                · Updated {lastUpdated.toLocaleTimeString()}
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-2">
          {!connected ? (
            <div className="py-12 text-center">
              <WifiOff className="mx-auto h-8 w-8 text-zinc-700" />
              <p className="mt-3 text-sm text-zinc-500">Cannot connect to API server</p>
              <p className="mt-1 text-xs text-zinc-600">
                Make sure the server is running on localhost:8080
              </p>
              <button
                onClick={() => fetchData(true)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-zinc-800 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-700"
              >
                <RefreshCw className="h-3 w-3" />
                Retry Connection
              </button>
            </div>
          ) : jobs.length === 0 ? (
            <div className="py-12 text-center">
              <TrendingUp className="mx-auto h-8 w-8 text-zinc-700" />
              <p className="mt-3 text-sm text-zinc-500">No scans yet</p>
              <p className="mt-1 text-xs text-zinc-600">
                Enter a URL above to start your first scan
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {jobs.map((job) => (
                <JobListItem key={job.id} job={job} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-zinc-500">
            Showing {offset + 1}-{Math.min(offset + ITEMS_PER_PAGE, total)} of {total}
          </p>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handlePrev}
              disabled={offset === 0}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleNext}
              disabled={offset + ITEMS_PER_PAGE >= total}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
