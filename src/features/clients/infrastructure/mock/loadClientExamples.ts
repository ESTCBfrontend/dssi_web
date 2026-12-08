import type { ClientContact, ClientDetails } from '../../domain/client'

const files = import.meta.glob<string>('/src/mocks/clients/*.json', { eager: true, query: '?raw', import: 'default' })

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function text(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function contact(value: unknown): value is ClientContact {
  return record(value) && text(value.id) && text(value.name) &&
    (value.kind === 'TECNICO' || value.kind === 'ADMINISTRATIVO') &&
    [value.email, value.phone].every(field => field === undefined || text(field))
}

type Example = Omit<ClientDetails, 'sites'> & { internalCode: string; active: boolean }

function example(value: unknown): value is Example {
  return record(value) && text(value.id) && text(value.internalCode) && text(value.name) &&
    typeof value.active === 'boolean' &&
    [value.taxNumber, value.email, value.phone, value.billingAddress].every(field => field === undefined || text(field)) &&
    Array.isArray(value.contacts) && value.contacts.every(contact) &&
    new Set(value.contacts.map(item => item.id)).size === value.contacts.length
}

export function loadClientExamples(sources = files): ClientDetails[] {
  const clients: ClientDetails[] = []
  const codes = new Set<string>()
  const ids = new Set<string>()
  for (const [file, raw] of Object.entries(sources)) {
    const data: unknown = JSON.parse(raw)
    for (const item of Array.isArray(data) ? data : [data]) {
      if (!example(item) || ids.has(item.id) || codes.has(item.internalCode.toLowerCase())) {
        throw new Error(`Exemplo de cliente inválido ou duplicado em ${file}.`)
      }
      ids.add(item.id)
      codes.add(item.internalCode.toLowerCase())
      clients.push({ ...item, sites: [] })
    }
  }
  return clients
}
