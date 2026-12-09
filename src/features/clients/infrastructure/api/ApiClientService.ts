import type { ClientService } from '../../application/clientService'
import type { Client, ClientContact, ClientContactInput, ClientDetails, ClientInput } from '../../domain/client'
import { ApiError } from '../../../../shared/http/ApiError'
import { apiBaseUrl } from '../../../../shared/http/apiBaseUrl'
import { AuthenticatedApiClient } from '../../../../shared/http/AuthenticatedApiClient'

type ClientResponse = {
  id: string
  name: string
  taxNumber?: string | null
  email?: string | null
  phone?: string | null
  billingAddress?: string | null
}

type ClientContactResponse = {
  id: string
  name: string
  kind: ClientContact['kind']
  email?: string | null
  phone?: string | null
}

type ClientSiteResponse = { id: string; name: string; address?: string | null }
type ClientDetailResponse = ClientResponse & {
  contacts?: ClientContactResponse[]
  sites?: ClientSiteResponse[]
}

function optionalText(value: string | null | undefined): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined
}

function clientRequestBody(input: ClientInput): Record<string, string> {
  return {
    name: input.name,
    ...(optionalText(input.taxNumber) === undefined ? {} : { taxNumber: input.taxNumber }),
    ...(optionalText(input.email) === undefined ? {} : { email: input.email }),
    ...(optionalText(input.phone) === undefined ? {} : { phone: input.phone }),
    ...(optionalText(input.billingAddress) === undefined ? {} : { billingAddress: input.billingAddress }),
  }
}

function contactRequestBody(input: ClientContactInput): Record<string, string> {
  return {
    name: input.name,
    kind: input.kind,
    ...(optionalText(input.email) === undefined ? {} : { email: input.email }),
    ...(optionalText(input.phone) === undefined ? {} : { phone: input.phone }),
  }
}

function toClient(response: ClientResponse): Client {
  if (!response.id || !response.name) throw new Error('Resposta de cliente inválida.')
  return {
    id: response.id,
    name: response.name,
    taxNumber: optionalText(response.taxNumber),
    email: optionalText(response.email),
    phone: optionalText(response.phone),
    billingAddress: optionalText(response.billingAddress),
  }
}

function toContact(response: ClientContactResponse): ClientContact {
  if (!response.id || !response.name || !['TECNICO', 'ADMINISTRATIVO'].includes(response.kind)) {
    throw new Error('Resposta de contacto inválida.')
  }
  return { id: response.id, name: response.name, kind: response.kind, email: optionalText(response.email), phone: optionalText(response.phone) }
}

function toDetails(response: ClientDetailResponse): ClientDetails {
  return {
    ...toClient(response),
    contacts: (response.contacts ?? []).map(toContact),
    sites: (response.sites ?? []).map(site => ({ id: site.id, name: site.name, address: optionalText(site.address) })),
  }
}

export class ApiClientService implements ClientService {
  private readonly client: AuthenticatedApiClient

  constructor(token: string, onUnauthorized: () => void) {
    this.client = new AuthenticatedApiClient(apiBaseUrl, token, onUnauthorized)
  }

  async list(): Promise<Client[]> {
    const result = await this.client.request<ClientResponse[]>('/clients', '/clients')
    if (!Array.isArray(result)) throw new Error('Resposta de clientes inválida.')
    return result.map(toClient)
  }

  async search(search: string, page: number, size: number, signal?: AbortSignal): Promise<{ items: Client[]; totalItems: number }> {
    const params = new URLSearchParams({ page: String(page), size: String(size) })
    if (search.trim()) params.set('search', search.trim())
    const result = await this.client.request<{ items: ClientResponse[]; totalItems: number }>(
      '/clients/search', `/clients/search?${params}`, { signal },
    )
    if (!Array.isArray(result?.items) || !Number.isSafeInteger(result.totalItems) || result.totalItems < 0) {
      throw new Error('Resposta de pesquisa de clientes inválida.')
    }
    return { items: result.items.map(toClient), totalItems: result.totalItems }
  }

  deactivate(id: string): Promise<void> {
    return this.client.request('/clients/{id}', `/clients/${encodeURIComponent(id)}`, { method: 'DELETE' })
  }

  async getById(id: string): Promise<ClientDetails | null> {
    try {
      const result = await this.client.request<ClientDetailResponse>('/clients/{id}', `/clients/${encodeURIComponent(id)}`)
      return toDetails(result)
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null
      throw error
    }
  }

  async create(input: ClientInput): Promise<Client> {
    const result = await this.client.request<ClientResponse>('/clients', '/clients', { method: 'POST', body: JSON.stringify(clientRequestBody(input)) })
    return toClient(result)
  }

  async update(id: string, input: ClientInput): Promise<Client | null> {
    try {
      const result = await this.client.request<ClientResponse>('/clients/{id}', `/clients/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(clientRequestBody(input)) })
      return toClient(result)
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null
      throw error
    }
  }

  async createContact(clientId: string, input: ClientContactInput): Promise<ClientContact> {
    const clientIdPath = encodeURIComponent(clientId)
    const result = await this.client.request<ClientContactResponse>('/clients/{id}/contacts', `/clients/${clientIdPath}/contacts`, { method: 'POST', body: JSON.stringify(contactRequestBody(input)) })
    return toContact(result)
  }

  async updateContact(clientId: string, contactId: string, input: ClientContactInput): Promise<ClientContact | null> {
    const clientIdPath = encodeURIComponent(clientId)
    const contactIdPath = encodeURIComponent(contactId)
    try {
      const result = await this.client.request<ClientContactResponse>('/clients/{id}/contacts/{contact-id}', `/clients/${clientIdPath}/contacts/${contactIdPath}`, { method: 'PUT', body: JSON.stringify(contactRequestBody(input)) })
      return toContact(result)
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null
      throw error
    }
  }
}
