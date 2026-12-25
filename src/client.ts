import type {
  OrchaChatMessage,
  OrchaClientConfig,
  OrchaDashboardOptions,
  OrchaDashboardResponse,
  OrchaQueryOptions,
  OrchaQueryResponse,
} from "./types";

export class OrchaClient {
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly defaultConfigId?: string;
  private readonly defaultModelId?: string;

  constructor(config: OrchaClientConfig) {
    if (!config.baseUrl) throw new Error("OrchaClient: `baseUrl` is required.");
    if (!config.apiKey) throw new Error("OrchaClient: `apiKey` is required.");
    this.baseUrl = config.baseUrl.replace(/\/+$/, "");
    this.apiKey = config.apiKey;
    this.defaultConfigId = config.configId;
    this.defaultModelId = config.modelId;
  }

  private headers(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.apiKey}`,
      "Content-Type": "application/json",
    };
  }

  /**
   * Executes a Text-to-SQL query via `POST /api/v1/query` and returns clean JSON.
   */
  async query(question: string, options: OrchaQueryOptions = {}): Promise<OrchaQueryResponse> {
    const res = await fetch(`${this.baseUrl}/api/v1/query`, {
      method: "POST",
      headers: this.headers(),
      signal: options.signal,
      body: JSON.stringify({
        question,
        configId: options.configId ?? this.defaultConfigId,
        modelId: options.modelId ?? this.defaultModelId,
        maxRows: options.maxRows ?? 100,
        execute: options.execute ?? true,
      }),
    });

    const data = (await res.json()) as OrchaQueryResponse;
    if (!res.ok || data.success === false) {
      throw new Error(data.error || `Orcha query failed with HTTP ${res.status}`);
    }
    return data;
  }

  /**
   * Generates a complete T2D (Text 2 Dashboard) payload from a single prompt.
   */
  async generateDashboard(
    prompt: string,
    options: OrchaDashboardOptions = {}
  ): Promise<OrchaDashboardResponse> {
    const res = await fetch(`${this.baseUrl}/api/t2d/generate`, {
      method: "POST",
      headers: this.headers(),
      signal: options.signal,
      body: JSON.stringify({
        prompt,
        configId: options.configId ?? this.defaultConfigId,
        modelId: options.modelId ?? this.defaultModelId,
      }),
    });

    const data = (await res.json()) as OrchaDashboardResponse;
    if (!res.ok || data.success === false) {
      throw new Error(data.error || `Orcha T2D failed with HTTP ${res.status}`);
    }
    return data;
  }

  /**
   * Refreshes an existing T2D plan with live SQL data (0 LLM tokens).
   */
  async refreshDashboard(
    plan: unknown,
    options: OrchaDashboardOptions = {}
  ): Promise<OrchaDashboardResponse> {
    const res = await fetch(`${this.baseUrl}/api/t2d/generate`, {
      method: "POST",
      headers: this.headers(),
      signal: options.signal,
      body: JSON.stringify({
        refreshPlan: plan,
        configId: options.configId ?? this.defaultConfigId,
      }),
    });

    const data = (await res.json()) as OrchaDashboardResponse;
    if (!res.ok || data.success === false) {
      throw new Error(data.error || `Orcha T2D refresh failed with HTTP ${res.status}`);
    }
    return data;
  }

  /**
   * Streams raw SSE chunks from `POST /api/chat`.
   */
  async chatStream(
    messages: OrchaChatMessage[],
    onChunk: (chunk: string) => void,
    options: { configId?: string; modelId?: string; signal?: AbortSignal } = {}
  ): Promise<void> {
    const res = await fetch(`${this.baseUrl}/api/chat`, {
      method: "POST",
      headers: this.headers(),
      signal: options.signal,
      body: JSON.stringify({
        messages,
        configId: options.configId ?? this.defaultConfigId,
        modelId: options.modelId ?? this.defaultModelId,
      }),
    });

    if (!res.ok || !res.body) {
      const errText = await res.text().catch(() => "");
      throw new Error(errText || `Orcha chat stream failed with HTTP ${res.status}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      onChunk(decoder.decode(value, { stream: true }));
    }
  }
}

export function createOrchaClient(config: OrchaClientConfig): OrchaClient {
  return new OrchaClient(config);
}
