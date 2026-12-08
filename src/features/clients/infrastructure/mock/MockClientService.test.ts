import { describe, expect, it } from 'vitest'
import type { ClientDetails } from '../../domain/client'
import { MockClientService } from './MockClientService'

const seed: ClientDetails[] = [{ id: 'CLI-1', name: 'Cliente inicial', taxNumber: 'ABC-123', email: 'a@example.test', phone: '', billingAddress: '', contacts: [], sites: [{ id: 'LOC-1', name: 'Local inicial' }] }]

describe('serviço de clientes Mock', () => {
  it('mantém criação, edição e contactos na sessão e conserva os locais existentes', async () => {
    const service = new MockClientService(() => seed)
    const created = await service.create({ name: 'Cliente novo', taxNumber: 'NIF-LIVRE', email: '', phone: '', billingAddress: '' })
    expect(created.id).toBe('mock-client-1')
    expect((await service.getById(created.id))?.taxNumber).toBe('NIF-LIVRE')

    await service.update('CLI-1', { name: 'Cliente alterado', taxNumber: '', email: '', phone: '', billingAddress: '' })
    const added = await service.createContact('CLI-1', { name: 'Rita', kind: 'TECNICO', email: 'rita@example.test', phone: '' })
    await service.updateContact('CLI-1', added.id, { name: 'Rita Silva', kind: 'ADMINISTRATIVO', email: '', phone: '210000000' })

    expect(await service.list()).toEqual([
      { id: 'CLI-1', name: 'Cliente alterado', taxNumber: '', email: '', phone: '', billingAddress: '' },
      { id: 'mock-client-1', internalCode: 'mock-client-1', active: true, name: 'Cliente novo', taxNumber: 'NIF-LIVRE', email: '', phone: '', billingAddress: '' },
    ])
    const details = await service.getById('CLI-1')
    expect(details?.sites).toEqual([{ id: 'LOC-1', name: 'Local inicial' }])
    expect(details?.contacts[0]).toMatchObject({ id: added.id, name: 'Rita Silva', kind: 'ADMINISTRATIVO', phone: '210000000' })
    expect(seed[0].name).toBe('Cliente inicial')
    expect((await service.getById('mock-client-1'))?.sites).toEqual([])
  })

  it('valida campos obrigatórios, formatos de email e limites do contrato', async () => {
    const service = new MockClientService(() => seed)
    await expect(service.create({ name: ' ', taxNumber: '', email: '', phone: '', billingAddress: '' })).rejects.toThrow('designação')
    await expect(service.create({ name: 'Cliente', taxNumber: '', email: 'email inválido', phone: '', billingAddress: '' })).rejects.toThrow('email válido')
    await expect(service.create({ name: 'x'.repeat(201), taxNumber: '', email: '', phone: '', billingAddress: '' })).rejects.toThrow('limite')
    await expect(service.createContact('ausente', { name: 'Rita', kind: 'TECNICO', email: '', phone: '' })).rejects.toThrow('não encontrado')
  })
})
