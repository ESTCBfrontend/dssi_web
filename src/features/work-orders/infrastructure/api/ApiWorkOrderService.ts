import type { WorkOrderService } from '../../application/workOrderService'
import type { CreateWorkOrder, WorkOrder, WorkOrderSite, WorkOrderTechnician } from '../../domain/workOrder'
import { ApiError } from '../../../../shared/http/ApiError'
import { apiBaseUrl } from '../../../../shared/http/apiBaseUrl'
import { AuthenticatedApiClient } from '../../../../shared/http/AuthenticatedApiClient'
import { loggedFetch } from '../../../../shared/http/loggedFetch'

export { ApiError, apiBaseUrl }

export async function apiLogin(email: string, password: string): Promise<string> {
  const response = await loggedFetch('/auth/login', `${apiBaseUrl}/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }),
  })
  if (!response.ok) throw await ApiError.fromResponse(response)
  const result: { accessToken: string } = await response.json()
  if (!result.accessToken) throw new Error('Resposta de autenticação inválida.')
  return result.accessToken
}

export class ApiWorkOrderService implements WorkOrderService {
  private readonly client: AuthenticatedApiClient
  constructor(token: string, onUnauthorized: () => void) { this.client = new AuthenticatedApiClient(apiBaseUrl, token, onUnauthorized) }

  private async request<T>(route: string, path: string, init: RequestInit = {}): Promise<T> {
    return this.client.request<T>(route, path, init)
  }

  async list(): Promise<WorkOrder[]> {
    const orders: WorkOrder[] = []
    let page = 0
    let totalPages: number
    do {
      const result = await this.request<{ items: WorkOrder[]; totalPages: number }>('/work-orders', `/work-orders?page=${page}&size=100`)
      orders.push(...result.items)
      totalPages = result.totalPages
      page++
    } while (page < totalPages)
    return orders
  }

  async getById(id: string): Promise<WorkOrder | null> {
    try { return await this.request('/work-orders/{id}', `/work-orders/${encodeURIComponent(id)}`) }
    catch (error) { if (error instanceof ApiError && error.status === 404) return null; throw error }
  }

  create(input: CreateWorkOrder): Promise<WorkOrder> {
    return this.request('/work-orders', '/work-orders', { method: 'POST', body: JSON.stringify({
      clientId: input.client.id, siteId: input.site.id, serviceType: input.serviceType,
      description: input.description, priority: input.priority, scheduledDate: input.scheduledDate, instructions: input.instructions,
    }) })
  }

  async update(): Promise<never> { throw new Error('A edição ainda não está disponível na API.') }
  listTechnicians(): Promise<WorkOrderTechnician[]> { return this.request('/technicians', '/technicians') }
  listSites(clientId: string): Promise<WorkOrderSite[]> { return this.request('/clients/{id}/sites', `/clients/${encodeURIComponent(clientId)}/sites`) }
  async assignTechnician(id: string, technicianId: string): Promise<WorkOrder> {
    return this.request('/work-orders/{id}/assignments', `/work-orders/${encodeURIComponent(id)}/assignments`, { method: 'POST', body: JSON.stringify({ technicianId }) })
  }
}
