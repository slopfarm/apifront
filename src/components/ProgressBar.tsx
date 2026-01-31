'use client';

import { cn } from '@/lib/utils';

interface ProgressBarProps {
  value: number;
  max?: number;
  size?: 'sm' | 'md';
  showLabel?: boolean;
  className?: string;
}

export function ProgressBar({
  value,
  max = 100,
  size = 'md',
  showLabel = false,
  className,
}: ProgressBarProps) {
  const safeValue = value ?? 0;
  const safeMax = max || 100;
  const percentage = Math.min(Math.max((safeValue / safeMax) * 100, 0), 100) || 0;

  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div
        className={cn(
          'flex-1 overflow-hidden rounded-full bg-zinc-800',
          size === 'sm' ? 'h-1.5' : 'h-2'
        )}
      >
        <div
          className={cn(
            'h-full rounded-full bg-gradient-to-r from-blue-600 to-blue-400 transition-all duration-500',
            percentage === 100 && 'from-emerald-600 to-emerald-400'
          )}
          style={{ width: `${percentage}%` }}
        />
      </div>
      {showLabel && (
        <span className="text-xs font-medium text-zinc-400 tabular-nums">
          {Math.round(percentage)}%
        </span>
      )}
    </div>
  );
}
