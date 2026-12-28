import type {
  ApiErrorPayload,
  OptimizeRequestPayload,
  OptimizeResponse,
  PublicConfigResponse,
  ReadinessResponse,
} from '@/types/prompt';

const DEFAULT_TIMEOUT_MS = 45_000;

export class ApiError extends Error {
  readonly status: number;
  readonly errorCode: string;
  readonly detail: string | null;
  readonly requestId: string | null;
  readonly retryable: boolean;

  constructor(
    status: number,
    message: string,
    opts?: {
      errorCode?: string;
      detail?: string | null;
      requestId?: string | null;
      retryable?: boolean;
    },
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errorCode = opts?.errorCode ?? `http_${status}`;
    this.detail = opts?.detail ?? null;
    this.requestId = opts?.requestId ?? null;
    this.retryable = opts?.retryable ?? status >= 500;
  }
}

function getApiBase(): string {
  const configured = (import.meta.env.VITE_API_URL as string | undefined)?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  return '';
}

function buildUrl(path: string): string {
  return `${getApiBase()}${path}`;
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  let payload: Partial<ApiErrorPayload> | null = null;
  try {
    const json = await response.json();
    if (json && typeof json === 'object') {
      payload = json as Partial<ApiErrorPayload>;
    }
  } catch {
    // Non-JSON error body
  }

  return new ApiError(
    response.status,
    payload?.message || `Request failed with status ${response.status}.`,
    {
      errorCode: payload?.error_code,
      detail: payload?.detail ?? null,
      requestId: payload?.request_id ?? response.headers.get('X-Request-ID'),
      retryable: payload?.retryable,
    },
  );
}

function isValidOptimizeResponse(value: unknown): value is OptimizeResponse {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.optimized_prompt === 'string' &&
    obj.optimized_prompt.trim().length > 0 &&
    typeof obj.original_prompt === 'string' &&
    Array.isArray(obj.strategy_used) &&
    obj.evaluation !== null &&
    typeof obj.evaluation === 'object' &&
    obj.metrics !== null &&
    typeof obj.metrics === 'object'
  );
}

export async function fetchReadiness(signal?: AbortSignal): Promise<ReadinessResponse> {
  const response = await fetch(buildUrl('/ready'), {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  try {
    const data = (await response.json()) as ReadinessResponse;
    if (data && typeof data.llm_configured === 'boolean') {
      return data;
    }
  } catch {
    // fall through
  }

  throw await parseErrorResponse(response);
}

export async function fetchPublicConfig(signal?: AbortSignal): Promise<PublicConfigResponse> {
  const response = await fetch(buildUrl('/api/config'), {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return (await response.json()) as PublicConfigResponse;
}

export async function optimizePromptRequest(
  payload: OptimizeRequestPayload,
  opts?: { signal?: AbortSignal; timeoutMs?: number },
): Promise<OptimizeResponse> {
  const controller = new AbortController();
  const timeoutMs = opts?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  if (opts?.signal) {
    if (opts.signal.aborted) {
      controller.abort();
    } else {
      opts.signal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timer = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(buildUrl('/api/optimize'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw await parseErrorResponse(response);
    }

    let data: unknown;
    try {
      data = await response.json();
    } catch {
      throw new ApiError(502, 'The server returned malformed JSON instead of an optimized prompt.', {
        errorCode: 'malformed_response',
        retryable: true,
      });
    }

    if (!isValidOptimizeResponse(data)) {
      throw new ApiError(502, 'The server returned an incomplete optimization response.', {
        errorCode: 'invalid_response_schema',
        retryable: true,
      });
    }

    return data;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      if (timedOut) {
        throw new ApiError(504, `Request timed out after ${Math.round(timeoutMs / 1000)} seconds.`, {
          errorCode: 'client_timeout',
          retryable: true,
        });
      }
      throw new ApiError(0, 'Optimization request was canceled.', {
        errorCode: 'request_canceled',
        retryable: false,
      });
    }
    throw new ApiError(
      0,
      'Unable to reach the optimization API. Confirm the FastAPI backend is running and accessible.',
      {
        errorCode: 'network_error',
        retryable: true,
      },
    );
  } finally {
    window.clearTimeout(timer);
    opts?.signal?.removeEventListener('abort', onExternalAbort);
  }
}
