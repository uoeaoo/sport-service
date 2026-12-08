export type QueryParams = Record<string, string | number | boolean | null | undefined>

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'

export interface RequestOptions {
  method?: HttpMethod
  body?: unknown
  formData?: FormData
  query?: QueryParams
  signal?: AbortSignal
  /** По умолчанию true: добавляет заголовок Authorization. */
  auth?: boolean
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly body?: unknown,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

const BASE_URL = (import.meta.env.VITE_API_URL ?? '/api/v1').replace(/\/$/, '')

function buildQuery(query?: QueryParams): string {
  if (!query) return ''
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue
    params.set(key, String(value))
  }
  const serialized = params.toString()
  return serialized ? `?${serialized}` : ''
}

function extractMessage(payload: unknown, fallback: string): string {
  if (typeof payload === 'string' && payload.trim()) return payload
  if (payload && typeof payload === 'object' && 'message' in payload) {
    const message = (payload as { message?: unknown }).message
    if (Array.isArray(message)) return message.join('; ')
    if (typeof message === 'string') return message
  }
  return fallback
}

/**
 * Тонкий клиент над fetch: JSON, query-параметры, bearer-токен и единый ApiError.
 * Сервисы (auth, products, orders...) строятся поверх него.
 */
class ApiClient {
  private accessToken: string | null = null
  private unauthorizedHandler: (() => Promise<boolean>) | null = null

  setAccessToken(token: string | null): void {
    this.accessToken = token
  }

  /** Обработчик 401: пробует обновить сессию. Возвращает true, если запрос можно повторить. */
  setUnauthorizedHandler(handler: (() => Promise<boolean>) | null): void {
    this.unauthorizedHandler = handler
  }

  get<T>(path: string, options: Omit<RequestOptions, 'method' | 'body'> = {}): Promise<T> {
    return this.request<T>(path, { ...options, method: 'GET' })
  }

  post<T>(path: string, body?: unknown, options: Omit<RequestOptions, 'method' | 'body'> = {}): Promise<T> {
    return this.request<T>(path, { ...options, method: 'POST', body })
  }

  patch<T>(path: string, body?: unknown, options: Omit<RequestOptions, 'method' | 'body'> = {}): Promise<T> {
    return this.request<T>(path, { ...options, method: 'PATCH', body })
  }

  put<T>(path: string, body?: unknown, options: Omit<RequestOptions, 'method' | 'body'> = {}): Promise<T> {
    return this.request<T>(path, { ...options, method: 'PUT', body })
  }

  delete<T>(path: string, options: Omit<RequestOptions, 'method' | 'body'> = {}): Promise<T> {
    return this.request<T>(path, { ...options, method: 'DELETE' })
  }

  async request<T>(
    path: string,
    options: RequestOptions = {},
    retried = false,
  ): Promise<T> {
    const { method = 'GET', body, formData, query, signal, auth = true } = options
    const headers: Record<string, string> = { Accept: 'application/json' }

    let payload: BodyInit | undefined
    if (formData) {
      payload = formData
    } else if (body !== undefined) {
      headers['Content-Type'] = 'application/json'
      payload = JSON.stringify(body)
    }

    if (auth && this.accessToken) {
      headers.Authorization = `Bearer ${this.accessToken}`
    }

    const response = await fetch(`${BASE_URL}${path}${buildQuery(query)}`, {
      method,
      headers,
      body: payload,
      signal,
    })

    if (response.status === 204) return undefined as T

    // 401 — пробуем обновить токен один раз и повторяем запрос.
    if (
      response.status === 401 &&
      !retried &&
      this.unauthorizedHandler &&
      !path.startsWith('/auth/')
    ) {
      const refreshed = await this.unauthorizedHandler()
      if (refreshed) return this.request<T>(path, options, true)
    }

    const text = await response.text()
    let data: unknown = null
    if (text) {
      try {
        data = JSON.parse(text)
      } catch {
        data = text
      }
    }

    if (!response.ok) {
      throw new ApiError(
        response.status,
        extractMessage(data, `Ошибка запроса (${response.status})`),
        data,
      )
    }

    return data as T
  }
}

export const api = new ApiClient()
export { BASE_URL }
