/**
 * Utility functions to convert object keys between snake_case and camelCase
 */

export function isObject(item: unknown): item is Record<string, unknown> {
  return (
    item !== null &&
    typeof item === 'object' &&
    !Array.isArray(item) &&
    !(item instanceof Date) &&
    !(item instanceof File)
  );
}

export function snakeToCamel(str: string): string {
  return str.replace(/([-_][a-z])/gi, ($1) =>
    $1.toUpperCase().replace('-', '').replace('_', '')
  );
}

export function camelToSnake(str: string): string {
  return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

export function toCamelCase<T>(obj: unknown): T {
  if (Array.isArray(obj)) {
    return obj.map((v) => toCamelCase<unknown>(v)) as T;
  }
  if (isObject(obj)) {
    const n: Record<string, unknown> = {};
    Object.keys(obj).forEach((k) => {
      n[snakeToCamel(k)] = toCamelCase(obj[k]);
    });
    return n as T;
  }
  return obj as T;
}

export function toSnakeCase<T>(obj: unknown): T {
  if (Array.isArray(obj)) {
    return obj.map((v) => toSnakeCase<unknown>(v)) as T;
  }
  if (isObject(obj)) {
    const n: Record<string, unknown> = {};
    Object.keys(obj).forEach((k) => {
      n[camelToSnake(k)] = toSnakeCase(obj[k]);
    });
    return n as T;
  }
  return obj as T;
}

// ─────────────────────────────────────────────────────────────────────────────
// HTTP Client Wrapper
// ─────────────────────────────────────────────────────────────────────────────

export interface ApiResponseEnvelope<T> {
  success: boolean;
  data?: T;
  meta?: {
    currentPage: number;
    lastPage: number;
    perPage: number;
    total: number;
  };
  message?: string;
  errors?: Record<string, string[]>;
}

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(message: string, status: number, errors?: Record<string, string[]>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

const BASE_URL = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/v1/admin`;

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResponseEnvelope<T>> {
  const isServer = typeof window === 'undefined';
  const headers = new Headers(options.headers);

  // Set default content type and accept headers
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }

  // Attach token from localStorage if client side
  if (!isServer) {
    const token = localStorage.getItem('admin_token');
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  // Convert payload body to snake_case
  let requestBody = options.body;
  if (
    requestBody &&
    typeof requestBody === 'string' &&
    headers.get('Content-Type') === 'application/json'
  ) {
    try {
      const parsed = JSON.parse(requestBody);
      requestBody = JSON.stringify(toSnakeCase(parsed));
    } catch {
      // ignore parsing errors and send original
    }
  }

  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const response = await fetch(`${BASE_URL}${cleanPath}`, {
    ...options,
    headers,
    body: requestBody,
  });

  // Handle No Content
  if (response.status === 204) {
    return { success: true };
  }

  let json: Record<string, unknown> = {};
  const text = await response.text();

  // Only try to parse JSON if response looks like JSON
  if (text && text.trimStart().startsWith('{')) {
    try {
      json = JSON.parse(text);
    } catch {
      // Non-JSON body on a failed response — use generic message
      if (!response.ok) {
        throw new ApiError(
          `خطأ في الخادم (${response.status}). يُرجى المحاولة لاحقاً.`,
          response.status
        );
      }
    }
  } else if (!response.ok && text) {
    // HTML or plain-text error body (e.g. Laravel 500 page)
    throw new ApiError(
      `خطأ في الخادم (${response.status}). يُرجى المحاولة لاحقاً.`,
      response.status
    );
  }

  // Convert response keys to camelCase
  const converted = toCamelCase<ApiResponseEnvelope<T>>(json);

  if (!response.ok) {
    // 401 Unauthorized — clear auth state
    if (response.status === 401 && !isServer) {
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_user');
      window.dispatchEvent(new Event('auth-unauthorized'));
    }

    // 5xx server errors — use a clear message
    const message =
      response.status >= 500
        ? `خطأ في الخادم (${response.status}). يُرجى المحاولة لاحقاً.`
        : converted.message || 'حدث خطأ أثناء الاتصال بالخادم.';

    throw new ApiError(message, response.status, converted.errors);
  }

  return converted;
}
