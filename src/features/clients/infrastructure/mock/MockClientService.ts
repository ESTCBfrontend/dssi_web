import type { ClientService } from '../../application/clientService'
import type { ClientContact, ClientContactInput, ClientDetails, ClientInput } from '../../domain/client'

function copyClient(client: ClientDetails): ClientDetails {
  return { ...client, contacts: client.contacts.map(contact => ({ ...contact })), sites: client.sites.map(site => ({ ...site })) }
}

function validateClient(input: ClientInput): void {
  if (!input.name.trim()) throw new Error('A designação do cliente é obrigatória.')
  if (input.name.length > 200 || input.taxNumber.length > 20 || input.email.length > 255 || input.phone.length > 30 || input.billingAddress.length > 500) {
    throw new Error('Um dos campos excede o limite permitido pelo Backend.')
  }
  if (input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) throw new Error('Indica um endereço de email válido.')
}

function validateContact(input: ClientContactInput): void {
  if (!input.name.trim()) throw new Error('O nome do contacto é obrigatório.')
  if (input.name.length > 200 || input.email.length > 255 || input.phone.length > 30) {
    throw new Error('Um dos campos do contacto excede o limite permitido pelo Backend.')
  }
  if (input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) throw new Error('Indica um endereço de email válido.')
}

/** Dados locais temporários; não sincroniza nem simula persistência no Backend. */
export class MockClientService implements ClientService {
  private readonly initialClients: () => readonly ClientDetails[]
  private clients?: Map<string, ClientDetails>
  private nextClientId = 1
  private nextContactId = 1

  constructor(initialClients: () => readonly ClientDetails[]) {
    this.initialClients = initialClients
  }

  private getClients(): Map<string, ClientDetails> {
    if (!this.clients) {
      const initial = this.initialClients().map(copyClient)
      this.clients = new Map(initial.map(client => [client.id, client]))
      if (this.clients.size !== initial.length) throw new Error('Os clientes fictícios devem ter identificadores únicos.')
    }
    return this.clients
  }

  async list() {
    return Array.from(this.getClients().values(), copyClient).map(({ contacts: _contacts, sites: _sites, ...client }) => client)
  }

  async getById(id: string): Promise<ClientDetails | null> {
    const client = this.getClients().get(id)
    return client ? copyClient(client) : null
  }

  async create(input: ClientInput) {
    validateClient(input)
    const clients = this.getClients()
    let id: string
    do { id = `mock-client-${this.nextClientId++}` } while (clients.has(id))
    const client: ClientDetails = { id, ...input, contacts: [], sites: [] }
    clients.set(id, client)
    return { id: client.id, name: client.name, taxNumber: client.taxNumber, email: client.email, phone: client.phone, billingAddress: client.billingAddress }
  }

  async update(id: string, input: ClientInput) {
    validateClient(input)
    const existing = this.getClients().get(id)
    if (!existing) return null
    const updated: ClientDetails = { ...existing, ...input }
    this.getClients().set(id, updated)
    return { id: updated.id, name: updated.name, taxNumber: updated.taxNumber, email: updated.email, phone: updated.phone, billingAddress: updated.billingAddress }
  }

  async createContact(clientId: string, input: ClientContactInput): Promise<ClientContact> {
    validateContact(input)
    const client = this.getClients().get(clientId)
    if (!client) throw new Error('Cliente fictício não encontrado.')
    const contact: ClientContact = { id: `mock-contact-${this.nextContactId++}`, ...input }
    client.contacts.push(contact)
    return { ...contact }
  }

  async updateContact(clientId: string, contactId: string, input: ClientContactInput): Promise<ClientContact | null> {
    validateContact(input)
    const client = this.getClients().get(clientId)
    const existing = client?.contacts.find(contact => contact.id === contactId)
    if (!client || !existing) return null
    const updated = { ...existing, ...input }
    client.contacts = client.contacts.map(contact => contact.id === contactId ? updated : contact)
    return { ...updated }
  }
}
