export type Client = {
  id: string
  name: string
  internalCode?: string
  active?: boolean
  taxNumber?: string
  email?: string
  phone?: string
  billingAddress?: string
}

export type ClientContactKind = 'TECNICO' | 'ADMINISTRATIVO'

export type ClientContact = {
  id: string
  name: string
  kind: ClientContactKind
  email?: string
  phone?: string
}

export type ClientSite = {
  id: string
  name: string
  address?: string
}

export type ClientDetails = Client & {
  contacts: ClientContact[]
  sites: ClientSite[]
}

export type ClientInput = {
  name: string
  taxNumber: string
  email: string
  phone: string
  billingAddress: string
}

export type ClientContactInput = {
  name: string
  kind: ClientContactKind
  email: string
  phone: string
}
