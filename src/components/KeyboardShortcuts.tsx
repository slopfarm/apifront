'use client';

import { useState, useEffect } from 'react';
import { X, Command } from 'lucide-react';

interface ShortcutProps {
  keys: string[];
  description: string;
}

function Shortcut({ keys, description }: ShortcutProps) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="text-zinc-400">{description}</span>
      <div className="flex items-center gap-1">
        {keys.map((key, i) => (
          <kbd
            key={i}
            className="inline-flex h-6 min-w-[24px] items-center justify-center rounded border border-zinc-700 bg-zinc-800 px-1.5 font-mono text-xs text-zinc-300"
          >
            {key === 'cmd' ? <Command className="h-3 w-3" /> : key}
          </kbd>
        ))}
      </div>
    </div>
  );
}

export function KeyboardShortcutsModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (isOpen) {
      const handler = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handler);
      return () => window.removeEventListener('keydown', handler);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl animate-slide-up">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">Keyboard Shortcuts</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Navigation
            </h3>
            <div className="space-y-1">
              <Shortcut keys={['G', 'H']} description="Go to Dashboard" />
              <Shortcut keys={['G', 'J']} description="Go to All Scans" />
              <Shortcut keys={['/']} description="Focus search" />
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Actions
            </h3>
            <div className="space-y-1">
              <Shortcut keys={['N']} description="New scan" />
              <Shortcut keys={['R']} description="Refresh" />
              <Shortcut keys={['Esc']} description="Close modal / Clear search" />
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Results
            </h3>
            <div className="space-y-1">
              <Shortcut keys={['1']} description="Endpoints tab" />
              <Shortcut keys={['2']} description="Secrets tab" />
              <Shortcut keys={['3']} description="Routes tab" />
              <Shortcut keys={['4']} description="URLs tab" />
              <Shortcut keys={['5']} description="Vulnerabilities tab" />
              <Shortcut keys={['E']} description="Expand all" />
              <Shortcut keys={['C']} description="Collapse all" />
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
              General
            </h3>
            <div className="space-y-1">
              <Shortcut keys={['?']} description="Show shortcuts" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
