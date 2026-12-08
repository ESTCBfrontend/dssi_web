import { describe, expect, it } from 'vitest'
import { loadClientExamples } from './loadClientExamples'

describe('exemplos fictícios de clientes', () => {
  it('inclui fichas com contactos e clientes com dados opcionais em falta', () => {
    const clients = loadClientExamples()
    expect(clients.find(client => client.internalCode === 'HA-001')?.contacts).toHaveLength(2)
    expect(clients.find(client => client.internalCode === 'ML-003')).toMatchObject({ active: false, contacts: [] })
  })

  it('rejeita estados e contactos inválidos, IDs e códigos repetidos entre ficheiros', () => {
    const [valid] = loadClientExamples()
    for (const invalid of [{ ...valid, active: 'false' }, { ...valid, contacts: [{}] }]) {
      expect(() => loadClientExamples({ a: JSON.stringify(invalid) })).toThrow()
    }
    for (const duplicate of [{ ...valid, internalCode: 'OUTRO' }, { ...valid, id: 'outro' }]) {
      expect(() => loadClientExamples({ a: JSON.stringify(valid), b: JSON.stringify(duplicate) })).toThrow(/duplicado/)
    }
  })
})
