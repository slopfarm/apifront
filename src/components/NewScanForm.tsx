'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Button } from './Button';
import { Input } from './Input';
import { Card, CardContent } from './Card';
import type { Provider } from '@/types/api';
import { cn } from '@/lib/utils';
import { Scan, ChevronDown, ChevronUp, Zap } from 'lucide-react';

export function NewScanForm() {
  const router = useRouter();
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [selectedProvider, setSelectedProvider] = useState('');
  const [filterVendor, setFilterVendor] = useState(true);
  const [waitForDynamic, setWaitForDynamic] = useState(true);

  useEffect(() => {
    api.providers().then((res) => {
      setProviders(res.providers.filter((p) => p.available));
      setSelectedProvider(res.default_provider);
    }).catch(console.error);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!url) {
      setError('Please enter a URL');
      return;
    }

    // Validate URL format
    try {
      new URL(url);
    } catch {
      setError('Please enter a valid URL');
      return;
    }

    setLoading(true);
    try {
      const response = await api.createJob({
        url,
        options: {
          ai_provider: selectedProvider || undefined,
          filter_vendor_modules: filterVendor,
          wait_for_dynamic_js: waitForDynamic,
        },
      });
      router.push(`/jobs/${response.job.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start scan');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex gap-3">
            <div className="flex-1">
              <Input
                placeholder="https://example.com"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                error={error}
                className="h-12 text-base"
              />
            </div>
            <Button
              type="submit"
              loading={loading}
              loadingText="Scanning..."
              size="lg"
              className="h-12 px-8"
            >
              <Scan className="h-4 w-4" />
              Scan
            </Button>
          </div>

          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-300 transition-colors"
          >
            {showAdvanced ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
            Advanced options
          </button>

          {showAdvanced && (
            <div className="space-y-4 pt-2 animate-fade-in">
              {/* AI Provider Selection */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-300">
                  AI Provider
                </label>
                <div className="flex flex-wrap gap-2">
                  {providers.map((provider) => (
                    <button
                      key={provider.name}
                      type="button"
                      onClick={() => setSelectedProvider(provider.name)}
                      className={cn(
                        'flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm transition-all',
                        selectedProvider === provider.name
                          ? 'border-blue-500 bg-blue-500/10 text-blue-400'
                          : 'border-zinc-700 bg-zinc-800/50 text-zinc-400 hover:border-zinc-600 hover:text-zinc-300'
                      )}
                    >
                      <Zap className="h-3.5 w-3.5" />
                      {provider.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Toggle Options */}
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filterVendor}
                    onChange={(e) => setFilterVendor(e.target.checked)}
                    className="h-4 w-4 rounded border-zinc-600 bg-zinc-800 text-blue-500 focus:ring-blue-500 focus:ring-offset-zinc-900"
                  />
                  <span className="text-sm text-zinc-400">Filter vendor modules</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={waitForDynamic}
                    onChange={(e) => setWaitForDynamic(e.target.checked)}
                    className="h-4 w-4 rounded border-zinc-600 bg-zinc-800 text-blue-500 focus:ring-blue-500 focus:ring-offset-zinc-900"
                  />
                  <span className="text-sm text-zinc-400">Wait for dynamic JS</span>
                </label>
              </div>
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
