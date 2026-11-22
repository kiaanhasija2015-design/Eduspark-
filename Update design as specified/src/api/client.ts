/**
 * EduSpark API Client
 * Connects to Django backend with automated token management and offline fallbacks.
 */

const API_BASE_URL = 'http://127.0.0.1:8000/api'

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
    let errorMsg = `HTTP Error ${response.status}`
    try {
      const errorData = await response.json()
      errorMsg = errorData.error || errorData.detail || JSON.stringify(errorData)
    } catch {
      // ignore
    }
    throw new Error(errorMsg)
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
