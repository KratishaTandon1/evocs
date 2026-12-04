import { appEnv } from "@/config/env";

export class ApiClientError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = "API_ERROR") {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
  }
}

export class BackendNotConfiguredError extends ApiClientError {
  constructor() {
    super(
      "Backend API URL is not configured. Set NEXT_PUBLIC_API_BASE_URL or switch NEXT_PUBLIC_APP_MODE to 'demo'.",
      503,
      "BACKEND_NOT_CONFIGURED"
    );
    this.name = "BackendNotConfiguredError";
  }
}

export interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
}

/**
 * Lightweight HTTP client for future independently developed backend integration.
 * Uses only public NEXT_PUBLIC_API_BASE_URL; never embeds secret API keys.
 */
export class ApiClient {
  private readonly baseUrl: string;
  private tokenProvider?: () => string | null;

  constructor(baseUrl = appEnv.apiBaseUrl, tokenProvider?: () => string | null) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.tokenProvider = tokenProvider;
  }

  setTokenProvider(provider: () => string | null) {
    this.tokenProvider = provider;
  }

  getAccessToken(): string | null {
    return this.tokenProvider?.() || null;
  }

  get isConfigured(): boolean {
    return this.baseUrl.length > 0;
  }

  getOriginUrl(): string {
    if (!this.isConfigured) {
      throw new BackendNotConfiguredError();
    }
    const parsed = new URL(this.baseUrl);
    return parsed.origin;
  }

  getWebSocketUrl(path: string): string {
    const origin = this.getOriginUrl();
    const wsOrigin = origin.replace(/^http:/i, "ws:").replace(/^https:/i, "wss:");
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    return `${wsOrigin}${cleanPath}`;
  }

  private buildUrl(
    path: string,
    query?: Record<string, string | number | boolean | undefined>
  ): string {
    if (!this.isConfigured) {
      throw new BackendNotConfiguredError();
    }
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    const url = new URL(`${this.baseUrl}${cleanPath}`);
    if (query) {
      Object.entries(query).forEach(([key, val]) => {
        if (val !== undefined && val !== "") {
          url.searchParams.set(key, String(val));
        }
      });
    }
    return url.toString();
  }

  async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const { body, query, headers, ...init } = options;
    const url = this.buildUrl(path, query);
    const token = this.tokenProvider?.();

    const mergedHeaders: HeadersInit = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    };

    const response = await fetch(url, {
      ...init,
      headers: mergedHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      let errorMessage = `Request failed with status ${response.status}`;
      let errorCode = "API_ERROR";
      try {
        const errPayload = (await response.json()) as {
          message?: string;
          error?: { code?: string; message?: string };
        };
        if (errPayload?.error?.message) {
          errorMessage = errPayload.error.message;
          if (errPayload.error.code) errorCode = errPayload.error.code;
        } else if (errPayload?.message) {
          errorMessage = errPayload.message;
        }
      } catch {
        // Ignore non-JSON error body
      }
      throw new ApiClientError(errorMessage, response.status, errorCode);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  }

  get<T>(path: string, query?: RequestOptions["query"]): Promise<T> {
    return this.request<T>(path, { method: "GET", query });
  }

  post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>(path, { method: "POST", body });
  }

  patch<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>(path, { method: "PATCH", body });
  }

  delete<T>(path: string): Promise<T> {
    return this.request<T>(path, { method: "DELETE" });
  }
}

export const apiClient = new ApiClient();
