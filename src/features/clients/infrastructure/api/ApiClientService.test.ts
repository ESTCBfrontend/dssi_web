import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiClientService } from './ApiClientService'

const json = (value: unknown, status = 200, contentType = 'application/json') => new Response(JSON.stringify(value), { status, headers: { 'Content-Type': contentType } })
const client = { id: 'client-1', name: 'Cliente de teste', taxNumber: '501234567', email: 'gestao@example.test', phone: '210000000', billingAddress: 'Rua A' }
const input = { name: 'Cliente atualizado', taxNumber: 'NIF opcional', email: 'gestao@example.test', phone: '210000001', billingAddress: 'Rua B' }

afterEach(() => vi.unstubAllGlobals())

describe('serviço de clientes da API', () => {
  it('consulta a lista e o detalhe usando o contrato da API', async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(json([client]))
      .mockResolvedValueOnce(json({ ...client, contacts: [{ id: 'contact-1', name: 'Ana', kind: 'TECNICO' }], sites: [{ id: 'site-1', name: 'Local A', address: 'Rua A' }] }))
    vi.stubGlobal('fetch', fetcher)
    const service = new ApiClientService('token-teste', vi.fn())

    expect(await service.list()).toEqual([{ id: client.id, name: client.name, taxNumber: client.taxNumber, email: client.email, phone: client.phone, billingAddress: client.billingAddress }])
    const detail = await service.getById('client-1')
    expect(detail?.contacts[0]).toEqual({ id: 'contact-1', name: 'Ana', kind: 'TECNICO', email: undefined, phone: undefined })
    expect(detail?.sites[0]).toEqual({ id: 'site-1', name: 'Local A', address: 'Rua A' })
    expect(String(fetcher.mock.calls[0][0])).toMatch(/\/api\/v1\/clients$/)
    expect(String(fetcher.mock.calls[1][0])).toMatch(/\/api\/v1\/clients\/client-1$/)
    expect(new Headers(fetcher.mock.calls[0][1]?.headers).get('Authorization')).toBe('Bearer token-teste')
  })

  it('envia pesquisa e paginação à API e rejeita uma resposta inválida', async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(json({ items: [client], totalItems: 21 }))
      .mockResolvedValueOnce(json({ items: [], totalItems: -1 }))
    vi.stubGlobal('fetch', fetcher)
    const service = new ApiClientService('token-teste', vi.fn())
    const signal = new AbortController().signal

    await expect(service.search('  A & B  ', 1, 20, signal)).resolves.toMatchObject({ items: [{ id: client.id }], totalItems: 21 })
    const [url, options] = fetcher.mock.calls[0]
    const parsed = new URL(String(url))
    expect(parsed.pathname).toBe('/api/v1/clients/search')
    expect(Object.fromEntries(parsed.searchParams)).toEqual({ page: '1', size: '20', search: 'A & B' })
    expect(options?.signal).toBe(signal)
    await expect(service.search('', 0, 20)).rejects.toThrow('Resposta de pesquisa de clientes inválida.')
    expect(new URL(String(fetcher.mock.calls[1][0])).searchParams.has('search')).toBe(false)
  })

  it('cria, atualiza e gere contactos com POST e PUT previstos no contrato', async () => {
    const contact = { id: 'contact-2', name: 'Bruno', kind: 'ADMINISTRATIVO' }
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(json(client, 201))
      .mockResolvedValueOnce(json({ ...client, ...input }))
      .mockResolvedValueOnce(json(contact, 201))
      .mockResolvedValueOnce(json({ ...contact, name: 'Bruno Silva' }))
      .mockResolvedValueOnce(json({ ...client, name: 'Cliente sem opcionais' }, 201))
    vi.stubGlobal('fetch', fetcher)
    const service = new ApiClientService('token-teste', vi.fn())

    await service.create(input)
    await service.update('client-1', input)
    await service.createContact('client-1', { name: 'Bruno', kind: 'ADMINISTRATIVO', email: '', phone: '' })
    await service.updateContact('client-1', 'contact-2', { name: 'Bruno Silva', kind: 'ADMINISTRATIVO', email: '', phone: '' })
    await service.create({ name: 'Cliente sem opcionais', taxNumber: '', email: '', phone: '', billingAddress: '' })

    expect(fetcher.mock.calls.map(([url, init]) => [String(url), init?.method ?? 'GET'])).toEqual([
      [expect.stringMatching(/\/api\/v1\/clients$/), 'POST'],
      [expect.stringMatching(/\/api\/v1\/clients\/client-1$/), 'PUT'],
      [expect.stringMatching(/\/api\/v1\/clients\/client-1\/contacts$/), 'POST'],
      [expect.stringMatching(/\/api\/v1\/clients\/client-1\/contacts\/contact-2$/), 'PUT'],
      [expect.stringMatching(/\/api\/v1\/clients$/), 'POST'],
    ])
    expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body))).toEqual(input)
    expect(JSON.parse(String(fetcher.mock.calls[2][1]?.body))).toEqual({ name: 'Bruno', kind: 'ADMINISTRATIVO' })
    expect(JSON.parse(String(fetcher.mock.calls[4][1]?.body))).toEqual({ name: 'Cliente sem opcionais' })
  })

  it('desativa apenas o cliente escolhido e propaga uma recusa do Backend', async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(json({ detail: 'Sem permissão.' }, 403))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetcher)
    const service = new ApiClientService('token-teste', vi.fn())
    await expect(service.deactivate('client-1')).rejects.toMatchObject({ status: 403, message: 'Sem permissão.' })
    await service.deactivate('client-1')
    expect(fetcher.mock.calls[1][0]).toMatch(/\/clients\/client-1$/)
    expect(fetcher.mock.calls[1][1]?.method).toBe('DELETE')
    expect(fetcher.mock.calls[1][1]?.body).toBeUndefined()
  })

  it('trata detalhe inexistente, erros de validação do servidor e falhas de rede', async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(json({ title: 'Não encontrado' }, 404))
      .mockResolvedValueOnce(json({ title: 'Pedido inválido', detail: 'O email já está associado a outro cliente.' }, 400, 'application/problem+json'))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    vi.stubGlobal('fetch', fetcher)
    const service = new ApiClientService('token-teste', vi.fn())

    expect(await service.getById('ausente')).toBeNull()
    await expect(service.create(input)).rejects.toMatchObject({ name: 'ApiError', status: 400, message: 'O email já está associado a outro cliente.' })
    await expect(service.list()).rejects.toBeInstanceOf(TypeError)
  })
})
