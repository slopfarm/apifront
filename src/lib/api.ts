import type {
  Job,
  JobListResponse,
  JobResponse,
  JobStatusResponse,
  StatsResponse,
  ProvidersResponse,
  HealthResponse,
  CreateJobRequest,
  CreateJobResponse,
  AnalysisResult,
} from '@/types/api';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

class APIError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'APIError';
  }
}

async function fetchAPI<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({ error: res.statusText }));
    throw new APIError(res.status, errorData.error || res.statusText);
  }

  return res.json();
}

export const api = {
  // Health & Info
  health: () => fetchAPI<HealthResponse>('/health'),
  stats: () => fetchAPI<StatsResponse>('/stats'),
  providers: () => fetchAPI<ProvidersResponse>('/providers'),

  // Jobs
  listJobs: (limit = 50, offset = 0) =>
    fetchAPI<JobListResponse>(`/jobs?limit=${limit}&offset=${offset}`),

  getJob: (id: string) => fetchAPI<JobResponse>(`/jobs/${id}`),

  getJobStatus: (id: string) => fetchAPI<JobStatusResponse>(`/jobs/${id}/status`),

  getJobResult: (id: string) =>
    fetchAPI<{ success: boolean; result: AnalysisResult }>(`/jobs/${id}/result`),

  createJob: (data: CreateJobRequest) =>
    fetchAPI<CreateJobResponse>('/jobs', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  cancelJob: (id: string) =>
    fetchAPI<{ success: boolean; message: string; job: Job }>(`/jobs/${id}/cancel`, {
      method: 'POST',
    }),
};

export { APIError };
