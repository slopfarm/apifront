'use client';

import { useState, useMemo, useRef } from 'react';
import type { APIEndpoint } from '@/types/api';
import { cn, getMethodColor } from '@/lib/utils';
import { useToast } from './Toast';
import { Copy, Check, ChevronDown, Globe } from 'lucide-react';

interface HttpRequestBuilderProps {
  endpoint: APIEndpoint;
  observedDomains: string[];
}

export function HttpRequestBuilder({ endpoint, observedDomains }: HttpRequestBuilderProps) {
  const { copyToast } = useToast();
  const [copied, setCopied] = useState(false);
  const [showDomains, setShowDomains] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [selectedDomain, setSelectedDomain] = useState<string>(() => {
    try {
      const url = new URL(endpoint.full_url || endpoint.base_url || '');
      return url.origin;
    } catch {
      return endpoint.base_url || observedDomains[0] || 'https://api.example.com';
    }
  });

  // Build HTTP request
  const httpRequest = useMemo(() => {
    let host: string;
    let pathWithQuery = endpoint.path;

    try {
      host = new URL(selectedDomain).host;
    } catch {
      host = selectedDomain.replace(/^https?:\/\//, '');
    }

    // Build query params
    const queryParams = endpoint.parameters?.filter(p => p.location === 'query') || [];
    if (queryParams.length > 0) {
      const qs = queryParams
        .map(p => `${encodeURIComponent(p.name)}=${encodeURIComponent(p.example || `{${p.name}}`)}`)
        .join('&');
      pathWithQuery = `${endpoint.path}${endpoint.path.includes('?') ? '&' : '?'}${qs}`;
    }

    // Headers
    const headers: string[] = [
      `Host: ${host}`,
      'User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Accept: application/json, text/plain, */*',
      'Accept-Language: en-US,en;q=0.9',
      'Connection: keep-alive',
    ];

    // Header params
    const headerParams = endpoint.parameters?.filter(p => p.location === 'header') || [];
    headerParams.forEach(p => {
      headers.push(`${p.name}: ${p.example || `{${p.name}}`}`);
    });

    // Body
    const bodyParams = endpoint.parameters?.filter(p => p.location === 'body') || [];
    const methodsWithBody = ['POST', 'PUT', 'PATCH'];
    let body = '';

    if (methodsWithBody.includes(endpoint.method.toUpperCase()) && bodyParams.length > 0) {
      headers.push('Content-Type: application/json');
      const bodyObj: Record<string, string> = {};
      bodyParams.forEach(p => {
        bodyObj[p.name] = p.example || `{${p.name}}`;
      });
      body = JSON.stringify(bodyObj, null, 2);
    }

    // Build full request
    let request = `${endpoint.method.toUpperCase()} ${pathWithQuery} HTTP/1.1\n`;
    request += headers.join('\n');
    if (body) {
      request += '\n\n' + body;
    }

    return request;
  }, [endpoint, selectedDomain]);

  // Unique domains
  const uniqueDomains = useMemo(() => {
    const domains = new Set<string>();
    if (endpoint.base_url) {
      try { domains.add(new URL(endpoint.base_url).origin); } catch {}
    }
    observedDomains.forEach(d => {
      try { domains.add(new URL(d).origin); } catch {
        if (d.includes('.')) domains.add(d.startsWith('http') ? d : `https://${d}`);
      }
    });
    return [...domains].filter(Boolean).sort();
  }, [endpoint.base_url, observedDomains]);

  const handleCopy = () => {
    navigator.clipboard.writeText(httpRequest);
    setCopied(true);
    copyToast('Copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  const selectDomain = (domain: string) => {
    setSelectedDomain(domain);
    setShowDomains(false);
  };

  return (
    <div className="mt-4 rounded-lg border border-zinc-700/50 bg-zinc-950/50 overflow-hidden">
      {/* Header bar */}
      <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/50 px-3 py-2">
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            HTTP Request
          </span>

          {/* Domain selector */}
          {uniqueDomains.length > 1 && (
            <div className="relative">
              <button
                onClick={() => setShowDomains(!showDomains)}
                className="flex items-center gap-1.5 rounded border border-zinc-700 bg-zinc-800 px-2 py-1 text-xs text-zinc-400 hover:border-zinc-600 hover:text-zinc-300"
              >
                <Globe className="h-3 w-3" />
                <span className="font-mono max-w-[150px] truncate">
                  {selectedDomain.replace(/^https?:\/\//, '')}
                </span>
                <ChevronDown className={cn('h-3 w-3 transition-transform', showDomains && 'rotate-180')} />
              </button>

              {showDomains && (
                <div className="absolute left-0 top-full z-20 mt-1 w-64 rounded-lg border border-zinc-700 bg-zinc-800 py-1 shadow-xl">
                  <div className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                    Select Target Host
                  </div>
                  {uniqueDomains.map((domain) => (
                    <button
                      key={domain}
                      onClick={() => selectDomain(domain)}
                      className={cn(
                        'flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs transition-colors',
                        domain === selectedDomain
                          ? 'bg-blue-500/10 text-blue-400'
                          : 'text-zinc-400 hover:bg-zinc-700/50 hover:text-zinc-200'
                      )}
                    >
                      {domain === selectedDomain && <Check className="h-3 w-3" />}
                      <span className={cn('font-mono truncate', domain !== selectedDomain && 'ml-5')}>
                        {domain.replace(/^https?:\/\//, '')}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <button
          onClick={handleCopy}
          className={cn(
            'flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-all',
            copied
              ? 'bg-emerald-500/20 text-emerald-400'
              : 'bg-blue-600 text-white hover:bg-blue-500'
          )}
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>

      {/* Request textarea */}
      <textarea
        ref={textareaRef}
        readOnly
        value={httpRequest}
        onClick={(e) => (e.target as HTMLTextAreaElement).select()}
        className="w-full resize-none bg-transparent p-3 font-mono text-xs leading-relaxed text-zinc-300 focus:outline-none"
        style={{ height: Math.min(300, httpRequest.split('\n').length * 18 + 24) }}
      />
    </div>
  );
}
