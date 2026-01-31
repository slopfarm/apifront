'use client';

import { cn, getStatusColor, getStatusBg } from '@/lib/utils';
import type { JobStatus } from '@/types/api';
import { Loader2, CheckCircle2, XCircle, Clock, Ban } from 'lucide-react';

interface StatusBadgeProps {
  status: JobStatus;
  size?: 'sm' | 'md';
}

const statusIcons = {
  pending: Clock,
  processing: Loader2,
  completed: CheckCircle2,
  failed: XCircle,
  cancelled: Ban,
};

const statusLabels = {
  pending: 'Pending',
  processing: 'Processing',
  completed: 'Completed',
  failed: 'Failed',
  cancelled: 'Cancelled',
};

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const Icon = statusIcons[status];
  const isProcessing = status === 'processing';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-medium',
        getStatusBg(status),
        getStatusColor(status),
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm'
      )}
    >
      <Icon
        className={cn(
          size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5',
          isProcessing && 'animate-spin'
        )}
      />
      {statusLabels[status]}
    </span>
  );
}
