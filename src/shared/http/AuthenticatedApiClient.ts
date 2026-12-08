import { ApiError } from './ApiError'
import { loggedFetch } from './loggedFetch'

export class AuthenticatedApiClient {
  private readonly baseUrl: string
  private readonly token: string
  private readonly onUnauthorized: () => void

  constructor(baseUrl: string, token: string, onUnauthorized: () => void) {
    this.baseUrl = baseUrl.replace(/\/$/, '')
    this.token = token
    this.onUnauthorized = onUnauthorized
  }

  async request<T>(route: string, path: string, init: RequestInit = {}): Promise<T> {
    const headers = new Headers(init.headers)
    headers.set('Authorization', `Bearer ${this.token}`)
    if (init.body != null && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
    const response = await loggedFetch(route, `${this.baseUrl}${path}`, { ...init, headers })
    if (response.status === 401) this.onUnauthorized()
    if (!response.ok) throw await ApiError.fromResponse(response)
    if (response.status === 204) return undefined as T
    return response.json() as Promise<T>
  }
}
