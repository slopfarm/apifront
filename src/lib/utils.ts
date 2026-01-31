import { clsx, type ClassValue } from 'clsx';

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${(ms / 60000).toFixed(1)}m`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function truncateUrl(url: string, maxLength = 50): string {
  if (url.length <= maxLength) return url;
  return url.substring(0, maxLength - 3) + '...';
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'completed':
      return 'text-emerald-400';
    case 'processing':
      return 'text-blue-400';
    case 'pending':
      return 'text-amber-400';
    case 'failed':
      return 'text-red-400';
    case 'cancelled':
      return 'text-zinc-400';
    default:
      return 'text-zinc-400';
  }
}

export function getStatusBg(status: string): string {
  switch (status) {
    case 'completed':
      return 'bg-emerald-500/10 border-emerald-500/20';
    case 'processing':
      return 'bg-blue-500/10 border-blue-500/20';
    case 'pending':
      return 'bg-amber-500/10 border-amber-500/20';
    case 'failed':
      return 'bg-red-500/10 border-red-500/20';
    case 'cancelled':
      return 'bg-zinc-500/10 border-zinc-500/20';
    default:
      return 'bg-zinc-500/10 border-zinc-500/20';
  }
}

export function getSeverityColor(severity: string): string {
  switch (severity) {
    case 'high':
      return 'text-red-400 bg-red-500/10 border-red-500/20';
    case 'medium':
      return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
    case 'low':
      return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
    default:
      return 'text-zinc-400 bg-zinc-500/10 border-zinc-500/20';
  }
}

export function getMethodColor(method: string): string {
  switch (method.toUpperCase()) {
    case 'GET':
      return 'text-emerald-400 bg-emerald-500/10';
    case 'POST':
      return 'text-blue-400 bg-blue-500/10';
    case 'PUT':
      return 'text-amber-400 bg-amber-500/10';
    case 'PATCH':
      return 'text-purple-400 bg-purple-500/10';
    case 'DELETE':
      return 'text-red-400 bg-red-500/10';
    default:
      return 'text-zinc-400 bg-zinc-500/10';
  }
}
