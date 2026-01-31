'use client';

import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  loadingText?: string;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading,
  loadingText,
  disabled,
  className,
  children,
  ...props
}: ButtonProps) {
  const variants = {
    primary: cn(
      'bg-blue-600 text-white',
      'hover:bg-blue-500',
      'active:bg-blue-700 active:scale-[0.98]',
      'disabled:bg-blue-600/50',
      'shadow-lg shadow-blue-600/20 hover:shadow-blue-500/30'
    ),
    secondary: cn(
      'bg-zinc-800 text-zinc-100 border border-zinc-700',
      'hover:bg-zinc-700 hover:border-zinc-600',
      'active:bg-zinc-800 active:scale-[0.98]'
    ),
    ghost: cn(
      'bg-transparent text-zinc-400',
      'hover:text-zinc-100 hover:bg-zinc-800',
      'active:bg-zinc-900 active:scale-[0.98]'
    ),
    danger: cn(
      'bg-red-600/10 text-red-400 border border-red-500/20',
      'hover:bg-red-600/20',
      'active:bg-red-600/30 active:scale-[0.98]'
    ),
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-base',
  };

  return (
    <button
      className={cn(
        'relative inline-flex items-center justify-center gap-2 rounded-lg font-medium',
        'transition-all duration-150 ease-out',
        'disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-900',
        variants[variant],
        sizes[size],
        loading && 'cursor-wait',
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {/* Loading overlay */}
      <span
        className={cn(
          'inline-flex items-center gap-2 transition-opacity duration-150',
          loading ? 'opacity-100' : 'opacity-0 absolute'
        )}
        aria-hidden={!loading}
      >
        <Loader2 className="h-4 w-4 animate-spin" />
        {loadingText && <span>{loadingText}</span>}
      </span>

      {/* Normal content */}
      <span
        className={cn(
          'inline-flex items-center gap-2 transition-opacity duration-150',
          loading ? 'opacity-0' : 'opacity-100'
        )}
        aria-hidden={loading}
      >
        {children}
      </span>
    </button>
  );
}
