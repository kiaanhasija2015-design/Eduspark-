/**
 * EduSpark API Client
 * Connects to Django backend with automated token management and offline fallbacks.
 */

/** In dev, Vite proxies /api → Django so LAN IPs (192.168.x.x:8443) still work. */
const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ||
  (import.meta.env.DEV ? '/api' : 'http://127.0.0.1:8000/api')

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem('eduspark_access_token')
  } catch {
    return null
  }
}

export function setAuthToken(token: string) {
  try {
    localStorage.setItem('eduspark_access_token', token)
  } catch {
    // ignore
  }
}

export function clearAuthToken() {
  try {
    localStorage.removeItem('eduspark_access_token')
  } catch {
    // ignore
  }
}

export class ApiError extends Error {
  status: number
  fields: Record<string, string>

  constructor(message: string, status: number, fields: Record<string, string> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fields = fields
  }
}

function readError(data: unknown): { message: string; fields: Record<string, string> } {
  if (!data || typeof data !== 'object') {
    return { message: 'Something went wrong. Please try again.', fields: {} }
  }
  const record = data as Record<string, unknown>
  if (typeof record.detail === 'string') {
    return { message: record.detail, fields: {} }
  }
  if (typeof record.error === 'string') {
    return { message: record.error, fields: { _form: record.error } }
  }
  const fields: Record<string, string> = {}
  for (const [key, value] of Object.entries(record)) {
    const text = Array.isArray(value) ? String(value[0] ?? '') : typeof value === 'string' ? value : ''
    if (!text) continue
    fields[key === 'non_field_errors' ? '_form' : key] = text
  }
  return {
    message: fields._form || Object.values(fields)[0] || 'Please check the form and try again.',
    fields,
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`

  const response = await fetch(url, {
    ...options,
    headers,
  })

  if (!response.ok) {
    let message = `Request failed (${response.status}).`
    let fields: Record<string, string> = {}
    try {
      const parsed = readError(await response.json())
      message = parsed.message
      fields = parsed.fields
    } catch {
      // The server did not return JSON.
    }
    throw new ApiError(message, response.status, fields)
  }

  return response.json()
}

export const api = {
  get: <T>(endpoint: string) => request<T>(endpoint, { method: 'GET' }),
  post: <T>(endpoint: string, body?: any) =>
    request<T>(endpoint, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    }),
  put: <T>(endpoint: string, body?: any) =>
    request<T>(endpoint, {
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
    }),
  delete: <T>(endpoint: string) => request<T>(endpoint, { method: 'DELETE' }),
}
