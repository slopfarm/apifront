'use client';

import { ReactNode, useState, useEffect, createContext, useContext } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { ToastProvider } from './Toast';
import { KeyboardShortcutsModal } from './KeyboardShortcuts';

interface AppContextType {
  showShortcuts: boolean;
  setShowShortcuts: (show: boolean) => void;
  focusSearch: () => void;
  searchRef: React.RefObject<HTMLInputElement | null> | null;
  setSearchRef: (ref: React.RefObject<HTMLInputElement | null>) => void;
}

const AppContext = createContext<AppContextType | null>(null);

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within Providers');
  return context;
}

export function Providers({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [searchRef, setSearchRef] = useState<React.RefObject<HTMLInputElement | null> | null>(null);

  const focusSearch = () => {
    searchRef?.current?.focus();
  };

  // Global keyboard shortcuts
  useEffect(() => {
    let lastKey = '';
    let lastKeyTime = 0;

    const handler = (e: KeyboardEvent) => {
      // Ignore if in input
      const isInput =
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA';

      const now = Date.now();
      const isCombo = now - lastKeyTime < 500;

      // ? for shortcuts
      if (e.key === '?' && !isInput) {
        e.preventDefault();
        setShowShortcuts(true);
        return;
      }

      // Escape to close modals or blur input
      if (e.key === 'Escape') {
        if (showShortcuts) {
          setShowShortcuts(false);
        } else if (isInput) {
          (document.activeElement as HTMLElement)?.blur();
        }
        return;
      }

      if (isInput) return;

      // / to focus search
      if (e.key === '/') {
        e.preventDefault();
        focusSearch();
        return;
      }

      // G + H = go home
      if (e.key.toLowerCase() === 'h' && lastKey === 'g' && isCombo) {
        e.preventDefault();
        router.push('/');
        return;
      }

      // G + J = go to home (jobs list)
      if (e.key.toLowerCase() === 'j' && lastKey === 'g' && isCombo) {
        e.preventDefault();
        router.push('/');
        return;
      }

      // N = new scan (focus URL input on home)
      if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        if (pathname !== '/') {
          router.push('/');
        }
        // Focus will be handled by the page
        setTimeout(() => {
          const urlInput = document.querySelector('input[placeholder*="https"]') as HTMLInputElement;
          urlInput?.focus();
        }, 100);
        return;
      }

      // R = refresh
      if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        window.location.reload();
        return;
      }

      lastKey = e.key.toLowerCase();
      lastKeyTime = now;
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [router, pathname, showShortcuts, searchRef]);

  return (
    <AppContext.Provider value={{ showShortcuts, setShowShortcuts, focusSearch, searchRef, setSearchRef }}>
      <ToastProvider>
        {children}
        <KeyboardShortcutsModal isOpen={showShortcuts} onClose={() => setShowShortcuts(false)} />
      </ToastProvider>
    </AppContext.Provider>
  );
}
