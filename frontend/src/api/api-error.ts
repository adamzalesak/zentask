/** Problem types the API can answer with (ADR 0013), plus the client-side `network`. */
export const ProblemType = {
  network: 'network',
  malformedRequest: '/problems/malformed-request',
  methodNotAllowed: '/problems/method-not-allowed',
  unsupportedMediaType: '/problems/unsupported-media-type',
  validationFailed: '/problems/validation-failed',
  unauthenticated: '/problems/unauthenticated',
  invalidCredentials: '/problems/invalid-credentials',
  csrfTokenInvalid: '/problems/csrf-token-invalid',
  notFound: '/problems/not-found',
  usernameTaken: '/problems/username-taken',
  tooManyLoginAttempts: '/problems/too-many-login-attempts',
  internalError: '/problems/internal-error',
} as const;

export type Violation = {field: string; message: string};

type ApiErrorInit = {
  status: number;
  type: string;
  title: string;
  detail?: string;
  violations?: Violation[];
};

/**
 * Every failed API call rejects with this: a non-2xx response (RFC 9457 problem
 * document) or a network failure (`status 0`).
 */
export class ApiError extends Error {
  readonly status: number;
  readonly type: string;
  readonly title: string;
  readonly detail?: string;
  readonly violations: Violation[];

  constructor({status, type, title, detail, violations = []}: ApiErrorInit) {
    super(detail || title || `HTTP ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.type = type;
    this.title = title;
    this.detail = detail;
    this.violations = violations;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toViolations(value: unknown): Violation[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter(
    (v): v is Violation =>
      isRecord(v) && typeof v.field === 'string' && typeof v.message === 'string'
  );
}

/** Reads a non-2xx response into an ApiError (problem JSON or anything else). */
export async function responseToApiError(response: Response): Promise<ApiError> {
  const contentType = response.headers.get('Content-Type') ?? '';
  if (contentType.includes('json')) {
    try {
      const body: unknown = await response.json();
      if (isRecord(body)) {
        return new ApiError({
          status: response.status,
          type: typeof body.type === 'string' ? body.type : 'about:blank',
          title: typeof body.title === 'string' ? body.title : response.statusText,
          detail: typeof body.detail === 'string' ? body.detail : undefined,
          violations: toViolations(body.violations),
        });
      }
    } catch {
      // Not parseable: fall through to a generic error.
    }
  }

  return new ApiError({status: response.status, type: 'about:blank', title: response.statusText});
}

export function networkError(cause: unknown): ApiError {
  const error = new ApiError({status: 0, type: ProblemType.network, title: 'Network error'});
  (error as {cause?: unknown}).cause = cause;
  return error;
}

export function isAbortError(error: unknown): boolean {
  return isRecord(error) && error.name === 'AbortError';
}
