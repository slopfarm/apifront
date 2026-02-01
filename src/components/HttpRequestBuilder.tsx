'use client';

import { useState, useMemo, useEffect } from 'react';
import type { APIEndpoint } from '@/types/api';
import { cn } from '@/lib/utils';
import { useToast } from './Toast';
import { Copy, Check, ChevronDown, ExternalLink, Terminal, FileText, Link2 } from 'lucide-react';

interface HttpRequestBuilderProps {
  endpoint: APIEndpoint;
  allEndpoints?: APIEndpoint[];
  /** Hosts from metadata (includes original + final after redirects) */
  metadataHosts?: string[];
  /** The final base URL after redirects (preferred default) */
  preferredHost?: string;
}

type ContentType = 'json' | 'form';

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'] as const;

function resolveTemplateVariables(url: string, pathParams?: Record<string, unknown>): string {
  let resolved = url;

  try {
    resolved = decodeURIComponent(resolved);
  } catch {}

  if (pathParams) {
    for (const [name, value] of Object.entries(pathParams)) {
      const patterns = [`{${name}}`, `:${name}`, `\${${name}}`, `{{${name}}}`, `<${name}>`];
      for (const pattern of patterns) {
        resolved = resolved.split(pattern).join(String(value));
      }
    }
  }

  resolved = resolved.replace(/\{[^}]+\}/g, '1');
  resolved = resolved.replace(/\$\{[^}]+\}/g, '1');
  resolved = resolved.replace(/\{\{[^}]+\}\}/g, '1');

  return resolved;
}

function extractHosts(endpoints: APIEndpoint[]): string[] {
  const hosts = new Set<string>();

  for (const ep of endpoints) {
    try {
      if (ep.full_url) hosts.add(new URL(ep.full_url).host);
      if (ep.base_url) hosts.add(new URL(ep.base_url).host);
    } catch {}
  }

  return Array.from(hosts).sort();
}

function toFormUrlEncoded(body: Record<string, unknown>): string {
  const params = new URLSearchParams();

  function flatten(obj: Record<string, unknown>, prefix = '') {
    for (const [key, value] of Object.entries(obj)) {
      const fullKey = prefix ? `${prefix}[${key}]` : key;
      if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
        flatten(value as Record<string, unknown>, fullKey);
      } else if (Array.isArray(value)) {
        value.forEach((v, i) => params.append(`${fullKey}[${i}]`, String(v)));
      } else {
        params.append(fullKey, String(value ?? ''));
      }
    }
  }

  flatten(body);
  return params.toString();
}

export function HttpRequestBuilder({ endpoint, allEndpoints = [], metadataHosts, preferredHost }: HttpRequestBuilderProps) {
  const { copyToast } = useToast();
  const [copiedItem, setCopiedItem] = useState<string | null>(null);
  const [method, setMethod] = useState(endpoint.method.toUpperCase());
  const [contentType, setContentType] = useState<ContentType>('json');
  const [showMethodDropdown, setShowMethodDropdown] = useState(false);
  const [showHostDropdown, setShowHostDropdown] = useState(false);

  // Build available hosts list: prioritize metadata hosts, then extract from endpoints
  const availableHosts = useMemo(() => {
    const hostSet = new Set<string>();

    // First, add metadata hosts (original host first, then final redirected host)
    if (metadataHosts && metadataHosts.length > 0) {
      metadataHosts.forEach(h => hostSet.add(h));
    }

    // Then add hosts extracted from endpoints
    const endpoints = allEndpoints.length > 0 ? allEndpoints : [endpoint];
    for (const ep of endpoints) {
      try {
        if (ep.full_url) hostSet.add(new URL(ep.full_url).host);
        if (ep.base_url) hostSet.add(new URL(ep.base_url).host);
      } catch {}
    }

    // Convert to array - preserve metadata order if present, otherwise sort
    if (metadataHosts && metadataHosts.length > 0) {
      // Start with metadata hosts in order, then add any additional hosts sorted
      const result = [...metadataHosts];
      const additional = Array.from(hostSet).filter(h => !metadataHosts.includes(h)).sort();
      return [...result, ...additional];
    }

    return Array.from(hostSet).sort();
  }, [endpoint, allEndpoints, metadataHosts]);

  // Default host: use preferredHost (final after redirect), or endpoint host, or fallback
  const defaultHost = useMemo(() => {
    // If preferred host is specified (typically the final host after redirects), use it
    if (preferredHost) {
      try {
        return new URL(preferredHost.startsWith('http') ? preferredHost : `https://${preferredHost}`).host;
      } catch {}
    }

    // Fall back to endpoint URL
    try {
      const url = endpoint.full_url || endpoint.base_url;
      if (url) return new URL(url).host;
    } catch {}

    // Last resort: first available host or example.com
    return availableHosts[0] || 'example.com';
  }, [endpoint, preferredHost, availableHosts]);

  const [selectedHost, setSelectedHost] = useState(defaultHost);

  // Sync selectedHost when defaultHost changes (e.g., when metadata loads)
  useEffect(() => {
    setSelectedHost(defaultHost);
  }, [defaultHost]);

  // Get the full resolved URL
  const fullUrl = useMemo(() => {
    const req = endpoint.example_request;
    let rawUrl = req?.url || endpoint.full_url || endpoint.base_url + endpoint.path;
    const resolved = req?.resolved_url || resolveTemplateVariables(rawUrl, req?.path_params);

    // Replace host if different
    try {
      const parsed = new URL(resolved);
      if (parsed.host !== selectedHost) {
        parsed.host = selectedHost;
        return parsed.toString();
      }
      return resolved;
    } catch {
      return resolved;
    }
  }, [endpoint, selectedHost]);

  // Build cURL command (single line, no backslashes for reliable copy/paste)
  const curlCommand = useMemo(() => {
    const req = endpoint.example_request;
    const parts: string[] = ['curl'];

    // Method
    if (method !== 'GET') {
      parts.push(`-X ${method}`);
    }

    // Content-Type for methods with body
    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      const ct = contentType === 'json' ? 'application/json' : 'application/x-www-form-urlencoded';
      parts.push(`-H 'Content-Type: ${ct}'`);
    }

    // Add other headers from API (filter out garbage)
    if (req?.headers) {
      for (const [key, value] of Object.entries(req.headers)) {
        const keyLower = key.toLowerCase();
        // Skip host, content-type (we set it above), and garbage values
        if (keyLower === 'host' || keyLower === 'content-type') continue;
        if (value.includes(':') || value === '1' || value.includes('example_')) continue;
        // Escape single quotes in value
        const escapedValue = value.replace(/'/g, "'\\''");
        parts.push(`-H '${key}: ${escapedValue}'`);
      }
    }

    // Add body
    if (['POST', 'PUT', 'PATCH'].includes(method) && req?.body && Object.keys(req.body).length > 0) {
      const bodyStr = contentType === 'json'
        ? JSON.stringify(req.body)
        : toFormUrlEncoded(req.body);
      // Escape single quotes in body
      const escapedBody = bodyStr.replace(/'/g, "'\\''");
      parts.push(`-d '${escapedBody}'`);
    }

    // URL (escape single quotes)
    const escapedUrl = fullUrl.replace(/'/g, "'\\''");
    parts.push(`'${escapedUrl}'`);

    return parts.join(' ');
  }, [endpoint, method, contentType, fullUrl]);

  // Build HTTP request
  const httpRequest = useMemo(() => {
    const req = endpoint.example_request;

    let pathWithQuery: string;
    try {
      const parsed = new URL(fullUrl);
      pathWithQuery = parsed.pathname + parsed.search;
    } catch {
      pathWithQuery = fullUrl;
    }

    const headers: Record<string, string> = {};
    headers['Host'] = selectedHost;

    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      headers['Content-Type'] = contentType === 'json'
        ? 'application/json'
        : 'application/x-www-form-urlencoded';
    }

    if (req?.headers) {
      for (const [key, value] of Object.entries(req.headers)) {
        const keyLower = key.toLowerCase();
        if (keyLower === 'host' || keyLower === 'content-type') continue;
        if (value.includes('example_') || value === '1') continue;
        headers[key] = value;
      }
    }

    if (!headers['Accept']) headers['Accept'] = 'application/json, text/plain, */*';
    if (!headers['User-Agent']) headers['User-Agent'] = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36';
    if (!headers['Connection']) headers['Connection'] = 'keep-alive';

    const headerLines = Object.entries(headers).map(([k, v]) => `${k}: ${v}`).join('\n');

    let body = '';
    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      if (req?.body && Object.keys(req.body).length > 0) {
        body = contentType === 'json' ? JSON.stringify(req.body, null, 2) : toFormUrlEncoded(req.body);
      } else if (req?.body_raw) {
        body = req.body_raw;
      }
    }

    let request = `${method} ${pathWithQuery} HTTP/1.1\n`;
    request += headerLines;
    if (body) request += '\n\n' + body;

    return request;
  }, [endpoint, method, contentType, selectedHost, fullUrl]);

  const copyItem = (text: string, id: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedItem(id);
    copyToast(`Copied ${label}`);
    setTimeout(() => setCopiedItem(null), 2000);
  };

  const openInNewTab = () => {
    window.open(fullUrl, '_blank');
  };

  return (
    <div className="mt-3 rounded-lg border border-zinc-700/50 bg-zinc-950/50 overflow-hidden">
      {/* Quick Actions Bar - Always visible, obvious buttons */}
      <div className="flex items-center gap-2 border-b border-zinc-800 bg-zinc-900/70 px-3 py-2">
        <button
          onClick={openInNewTab}
          className="flex items-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 px-3 py-1.5 text-xs font-medium text-white transition-colors"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Open URL
        </button>

        <button
          onClick={() => copyItem(fullUrl, 'url', 'URL')}
          className={cn(
            'flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors',
            copiedItem === 'url'
              ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-400'
              : 'border-zinc-700 bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white'
          )}
        >
          {copiedItem === 'url' ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
          Copy URL
        </button>

        <button
          onClick={() => copyItem(curlCommand, 'curl', 'cURL')}
          className={cn(
            'flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors',
            copiedItem === 'curl'
              ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-400'
              : 'border-zinc-700 bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white'
          )}
        >
          {copiedItem === 'curl' ? <Check className="h-3.5 w-3.5" /> : <Terminal className="h-3.5 w-3.5" />}
          Copy cURL
        </button>

        <button
          onClick={() => copyItem(httpRequest, 'http', 'HTTP Request')}
          className={cn(
            'flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors',
            copiedItem === 'http'
              ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-400'
              : 'border-zinc-700 bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white'
          )}
        >
          {copiedItem === 'http' ? <Check className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}
          Copy HTTP
        </button>
      </div>

      {/* Options Bar */}
      <div className="flex items-center gap-2 border-b border-zinc-800/50 bg-zinc-900/30 px-3 py-2 flex-wrap">
        {/* Method Selector */}
        <div className="relative">
          <button
            onClick={() => setShowMethodDropdown(!showMethodDropdown)}
            className={cn(
              'flex items-center gap-1 rounded px-2 py-1 text-xs font-bold transition-all',
              method === 'GET' && 'bg-emerald-500/20 text-emerald-400',
              method === 'POST' && 'bg-blue-500/20 text-blue-400',
              method === 'PUT' && 'bg-amber-500/20 text-amber-400',
              method === 'PATCH' && 'bg-orange-500/20 text-orange-400',
              method === 'DELETE' && 'bg-red-500/20 text-red-400',
              !['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && 'bg-zinc-700 text-zinc-300'
            )}
          >
            {method}
            <ChevronDown className="h-3 w-3" />
          </button>

          {showMethodDropdown && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowMethodDropdown(false)} />
              <div className="absolute top-full left-0 mt-1 z-50 bg-zinc-800 border border-zinc-700 rounded-md shadow-xl py-1 min-w-[100px]">
                {HTTP_METHODS.map((m) => (
                  <button
                    key={m}
                    onClick={() => {
                      setMethod(m);
                      setShowMethodDropdown(false);
                    }}
                    className={cn(
                      'w-full text-left px-3 py-1.5 text-xs font-medium hover:bg-zinc-700',
                      method === m ? 'text-blue-400' : 'text-zinc-300'
                    )}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Content-Type Toggle */}
        {['POST', 'PUT', 'PATCH'].includes(method) && (
          <div className="flex rounded-md border border-zinc-700 overflow-hidden">
            <button
              onClick={() => setContentType('json')}
              className={cn(
                'px-2 py-1 text-[10px] font-medium transition-all',
                contentType === 'json'
                  ? 'bg-blue-600 text-white'
                  : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'
              )}
            >
              JSON
            </button>
            <button
              onClick={() => setContentType('form')}
              className={cn(
                'px-2 py-1 text-[10px] font-medium transition-all border-l border-zinc-700',
                contentType === 'form'
                  ? 'bg-blue-600 text-white'
                  : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'
              )}
            >
              Form
            </button>
          </div>
        )}

        {/* Host Selector */}
        {availableHosts.length > 1 && (
          <div className="relative">
            <button
              onClick={() => setShowHostDropdown(!showHostDropdown)}
              className="flex items-center gap-1 rounded px-2 py-1 text-[10px] bg-zinc-800 text-zinc-400 hover:text-zinc-200 border border-zinc-700"
            >
              Host: {selectedHost}
              <ChevronDown className="h-3 w-3" />
            </button>

            {showHostDropdown && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowHostDropdown(false)} />
                <div className="absolute top-full left-0 mt-1 z-50 bg-zinc-800 border border-zinc-700 rounded-md shadow-xl py-1 max-h-60 overflow-y-auto min-w-[220px]">
                  {availableHosts.map((host) => (
                    <button
                      key={host}
                      onClick={() => {
                        setSelectedHost(host);
                        setShowHostDropdown(false);
                      }}
                      className={cn(
                        'w-full text-left px-3 py-1.5 text-xs font-mono hover:bg-zinc-700',
                        selectedHost === host ? 'text-blue-400' : 'text-zinc-300'
                      )}
                    >
                      {host}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Request Preview - Selectable text, no click-to-copy on the whole thing */}
      <pre className="p-3 font-mono text-xs leading-relaxed text-zinc-300 overflow-x-auto whitespace-pre-wrap break-all select-text">
        {httpRequest}
      </pre>
    </div>
  );
}
