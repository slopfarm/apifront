// API Types matching the apiscout backend

export type JobStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';

export interface AnalysisOptions {
  ai_provider?: string;
  ai_model?: string;
  filter_vendor_modules?: boolean;
  timeout_seconds?: number;
  wait_for_dynamic_js?: boolean;
  follow_redirects?: boolean;
}

export interface APIParameter {
  name: string;
  type: string;
  required: boolean;
  location: string;
  description?: string;
  example?: string;
  default_value?: string;
}

export interface ExampleRequest {
  url: string;
  resolved_url?: string;           // Guaranteed no template variables - use this!
  method: string;
  headers: Record<string, string>;
  query_params?: Record<string, unknown>;
  path_params?: Record<string, unknown>;
  body?: Record<string, unknown>;
  body_raw?: string;
  content_type?: string;
  curl_command?: string;
  resolved_curl_command?: string;  // Guaranteed no template variables
  notes?: string[];
}

export interface APIEndpoint {
  method: string;
  path: string;
  full_url: string;
  base_url: string;
  api_type: string;
  parameters: APIParameter[];
  headers: string[];
  description: string;
  source_file: string;
  example_request?: ExampleRequest;
}

export interface DiscoveredSecret {
  type: string;
  value: string;
  context?: string;
  severity: 'high' | 'medium' | 'low';
  description?: string;
  source_file?: string;
  line_number?: number;
}

export type FrameworkType = 'React' | 'Vue' | 'Angular' | 'Next.js' | 'Nuxt' | 'SvelteKit' | 'Other';

export interface FrontendRoute {
  path: string;
  component: string;
  framework?: FrameworkType;
  auth_required: boolean;
  roles: string[];
  description: string;
  source_file: string;
}

export interface DiscoveredURL {
  url: string;
  type: string;
  description: string;
  source_file: string;
}

export interface DOMInjection {
  type: string;
  sink: string;
  source: string;
  code_snippet?: string;
  severity: 'high' | 'medium' | 'low';
  description?: string;
  source_file?: string;
  line_number?: number;
}

export interface JSFileInfo {
  url: string;
  size: number;
  hash: string;
  source_type: string;
}

export interface AnalysisMetadata {
  base_url?: string;
  final_base_url?: string;
  all_hosts?: string[];
  was_redirected?: boolean;
  total_js_files: number;
  total_js_size: number;
  analysis_time_ms: number;
  ai_provider: string;
  ai_model: string;
  auth_wall_detected: boolean;
  redirect_blocked: boolean;
  security_challenge_detected?: boolean;
  security_challenge_type?: string;
  security_challenge_message?: string;
}

export interface AnalysisResult {
  url: string;
  timestamp: string;
  endpoints: APIEndpoint[];
  secrets: DiscoveredSecret[];
  routes: FrontendRoute[];
  urls: DiscoveredURL[];
  dom_injections: DOMInjection[];
  js_files: JSFileInfo[];
  metadata: AnalysisMetadata;
}

export interface Job {
  id: string;
  url: string;
  status: JobStatus;
  progress: number;
  message: string;
  options: AnalysisOptions;
  result?: AnalysisResult;
  error?: string;
  webhook_url?: string;
  created_at: string;
  started_at?: string;
  completed_at?: string;
}

export interface JobListResponse {
  success: boolean;
  jobs: Job[];
  total: number;
  limit: number;
  offset: number;
}

export interface JobResponse {
  success: boolean;
  job: Job;
}

export interface JobStatusResponse {
  success: boolean;
  id: string;
  status: JobStatus;
  progress: number;
  message: string;
  error?: string;
}

export interface StatsResponse {
  success: boolean;
  total_jobs: number;
  pending_jobs: number;
  processing_jobs: number;
  completed_jobs: number;
  failed_jobs: number;
  queue_length: number;
  available_providers: string[];
}

export interface Provider {
  name: string;
  available: boolean;
  model: string;
  max_tokens: number;
}

export interface ProvidersResponse {
  success: boolean;
  providers: Provider[];
  default_provider: string;
}

export interface HealthResponse {
  status: string;
  version: string;
  uptime: string;
  jobs: {
    total: number;
    pending: number;
    processing: number;
    completed: number;
    failed: number;
  };
}

export interface CreateJobRequest {
  url: string;
  options?: AnalysisOptions;
  webhook_url?: string;
}

export interface CreateJobResponse {
  success: boolean;
  message: string;
  job: Job;
  links: {
    self: string;
    status: string;
    result: string;
    cancel: string;
  };
}
