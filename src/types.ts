export interface OrchaClientConfig {
  /** Base URL of your Orcha Agent OS server (e.g. "http://localhost:3000" or "https://app.yourdomain.com") */
  baseUrl: string;
  /** API Key generated in Orcha Developers Portal */
  apiKey: string;
  /** Optional default database configId */
  configId?: string;
  /** Optional default AI modelId (e.g. "claude:claude-sonnet-5-6", "gemini:gemini-helium") */
  modelId?: string;
}

export interface OrchaQueryOptions {
  configId?: string;
  modelId?: string;
  maxRows?: number;
  /** Set false to return generated SQL without executing it */
  execute?: boolean;
  signal?: AbortSignal;
}

export interface OrchaQueryResponse {
  success: boolean;
  question: string;
  database?: {
    id: string;
    name: string;
    type: string;
  };
  model?: string;
  sql?: string;
  summary?: string;
  columns?: string[];
  rows?: Record<string, unknown>[];
  rowCount?: number;
  truncated?: boolean;
  retried?: boolean;
  executed?: boolean;
  perf?: {
    sqlGenMs: number;
    execMs: number;
    totalMs: number;
  };
  error?: string;
}

export interface OrchaDashboardOptions {
  configId?: string;
  modelId?: string;
  signal?: AbortSignal;
}

export interface OrchaDashboardResponse {
  success: boolean;
  plan?: unknown;
  dashboard?: {
    title: string;
    subtitle: string;
    executiveSummary: string;
    generatedAt: number;
    databaseName: string;
    databaseType: string;
    kpis: Array<{
      id: string;
      title: string;
      sql: string;
      format: "number" | "currency" | "percent";
      note: string;
      value: number | null;
      error?: string;
    }>;
    charts: Array<{
      id: string;
      title: string;
      subtitle: string;
      chartType: string;
      xKey: string;
      yKeys: string[];
      span: "half" | "full";
      sql: string;
      data: Record<string, unknown>[];
      error?: string;
    }>;
    table: {
      title: string;
      subtitle: string;
      sql: string;
      data: Record<string, unknown>[];
      error?: string;
    };
  };
  perf?: {
    planMs: number;
    queryMs: number;
    totalMs: number;
    queryCount: number;
  };
  error?: string;
}

export interface OrchaChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}
