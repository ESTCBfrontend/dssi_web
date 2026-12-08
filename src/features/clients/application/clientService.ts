import type { Client, ClientContact, ClientContactInput, ClientDetails, ClientInput } from '../domain/client'

export interface ClientService {
  list(): Promise<Client[]>
  deactivate(id: string): Promise<void>
  reactivate?(id: string): Promise<void>
  getById(id: string): Promise<ClientDetails | null>
  create(input: ClientInput): Promise<Client>
  update(id: string, input: ClientInput): Promise<Client | null>
  createContact(clientId: string, input: ClientContactInput): Promise<ClientContact>
  updateContact(clientId: string, contactId: string, input: ClientContactInput): Promise<ClientContact | null>
}
