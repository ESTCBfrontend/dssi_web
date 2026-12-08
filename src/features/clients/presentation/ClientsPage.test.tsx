import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import { DataSourceSelection } from '../../../app/data-source/dataSource'
import { DataSourceProvider } from '../../../app/data-source/DataSourceProvider'
import { AppRoutes } from '../../../app/routing/AppRoutes'
import { WorkOrderServiceProvider } from '../../../app/work-orders/providers/WorkOrderServiceProvider'

afterEach(cleanup)
afterEach(() => vi.unstubAllGlobals())

const originalShowModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal')
const originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close')
beforeEach(() => {
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { this.open = true } })
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement) { this.open = false } })
})
afterEach(() => {
  if (originalShowModal) Object.defineProperty(HTMLDialogElement.prototype, 'showModal', originalShowModal)
  else Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
  if (originalClose) Object.defineProperty(HTMLDialogElement.prototype, 'close', originalClose)
  else Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
})

describe('clientes e locais', () => {
  it('volta a consultar a API após criar, editar e desativar um cliente', async () => {
    const id = '1f904c04-04c6-40fb-a17b-6538953de93f'
    let stored: { id: string; name: string } | null = null
    const fetcher = vi.fn<typeof fetch>(async (url, options) => {
      const path = String(url).split('/api/v1')[1]
      const method = options?.method ?? 'GET'
      if (path === '/auth/login') return Response.json({ accessToken: 'sessao-de-teste' })
      if ((path === '/clients' && method === 'POST') || (path === '/clients/' + id && method === 'PUT')) {
        const { name } = JSON.parse(String(options?.body))
        stored = { id, name }
        return Response.json(stored, { status: method === 'POST' ? 201 : 200 })
      }
      if (path === '/clients/' + id && method === 'DELETE') {
        stored = null
        return new Response(null, { status: 204 })
      }
      if (method === 'GET' && path === '/clients') return Response.json(stored ? [stored] : [])
      if (method === 'GET' && path === '/clients/' + id && stored) {
        return Response.json({ ...stored, billingAddress: 'Morada confirmada pela API', contacts: [], sites: [] })
      }
      return Response.json({}, { status: 404 })
    })
    vi.stubGlobal('fetch', fetcher)
    render(<QueryClientProvider client={new QueryClient()}><DataSourceProvider selection={new DataSourceSelection({ configuredSource: 'api', allowRuntimeSelection: false })}><WorkOrderServiceProvider><MemoryRouter initialEntries={['/clientes']}><AppRoutes /></MemoryRouter></WorkOrderServiceProvider></DataSourceProvider></QueryClientProvider>)
    fireEvent.change(screen.getByRole('textbox', { name: 'Email' }), { target: { value: 'teste@example.test' } })
    fireEvent.change(screen.getByLabelText(/Palavra-passe/), { target: { value: 'teste-local' } })
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Novo cliente' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Designação' }), { target: { value: 'Empresa W01' } })
    fireEvent.click(screen.getByRole('button', { name: 'Criar cliente' }))
    expect(await screen.findByText('Morada confirmada pela API')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Editar cliente' }))
    const name = screen.getByRole('textbox', { name: 'Designação' })
    expect(name).toHaveValue('Empresa W01')
    fireEvent.change(name, { target: { value: 'Empresa W01 atualizada' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar alterações' }))
    expect(await screen.findByRole('heading', { name: 'Empresa W01 atualizada' })).toBeInTheDocument()
    const search = screen.getByRole('searchbox', { name: 'Pesquisar clientes' })
    fireEvent.change(search, { target: { value: id } })
    expect(screen.getByRole('rowheader', { name: 'Empresa W01 atualizada' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Desativar cliente' }))
    fireEvent.click(screen.getByRole('button', { name: 'Desativar' }))
    expect(await screen.findByText('Nenhum cliente encontrado')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reativar cliente' })).not.toBeInTheDocument()
  })

  it('abre a página, filtra clientes e mostra os locais associados', async () => {
    render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><DataSourceProvider selection={new DataSourceSelection({ configuredSource: 'mock', allowRuntimeSelection: true })}><WorkOrderServiceProvider><MemoryRouter initialEntries={['/ordens-servico']}><AppRoutes /></MemoryRouter></WorkOrderServiceProvider></DataSourceProvider></QueryClientProvider>)
    fireEvent.click(screen.getByRole('link', { name: /Clientes e locais/ }))
    expect(await screen.findByRole('heading', { name: 'Clientes e locais' })).toBeInTheDocument()
    const search = screen.getByRole('searchbox', { name: 'Pesquisar clientes' })
    fireEvent.change(search, { target: { value: 'Vale Sereno' } })
    const table = await screen.findByRole('region', { name: 'Tabela: Clientes' })
    for (const term of ['Vale Sereno', 'vs-002', '501000002']) {
      fireEvent.change(search, { target: { value: term } })
      expect(await within(table).findByText('Vale Sereno, Lda.')).toBeInTheDocument()
      expect(within(table).queryByText('Horizonte Azul, Lda.')).not.toBeInTheDocument()
    }
    fireEvent.click(within(table).getByRole('button', { name: 'Consultar detalhes e locais de Vale Sereno, Lda.' }))
    expect(await screen.findByRole('heading', { name: 'Locais de Vale Sereno, Lda.' })).toBeInTheDocument()
    expect(await within(screen.getByRole('region', { name: 'Tabela: Locais de Vale Sereno, Lda.' })).findByText('Edifício Administrativo')).toBeInTheDocument()
    fireEvent.change(search, { target: { value: 'cliente inexistente' } })
    expect(screen.getByText('Nenhum cliente encontrado')).toBeInTheDocument()
  })

  it('confirma mudanças de estado e só disponibiliza os clientes ativos na nova OS', async () => {
    render(<QueryClientProvider client={new QueryClient()}><DataSourceProvider selection={new DataSourceSelection({ configuredSource: 'mock', allowRuntimeSelection: true })}><WorkOrderServiceProvider><MemoryRouter initialEntries={['/clientes']}><AppRoutes /></MemoryRouter></WorkOrderServiceProvider></DataSourceProvider></QueryClientProvider>)
    fireEvent.click(await screen.findByRole('button', { name: /Consultar detalhes e locais de Oficina/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'Reativar cliente' }))
    fireEvent.click(screen.getByRole('button', { name: 'Reativar' }))
    await screen.findByRole('button', { name: 'Desativar cliente' })
    fireEvent.click(screen.getByRole('button', { name: /Consultar detalhes e locais de Vale Sereno/ }))
    await screen.findByRole('heading', { name: 'Vale Sereno, Lda.' })
    fireEvent.click(screen.getByRole('button', { name: 'Desativar cliente' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Desativar cliente' }))
    fireEvent.click(screen.getByRole('button', { name: 'Desativar' }))
    expect(await screen.findByText('Inativo')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('link', { name: 'Ordens de serviço' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Nova ordem' }))
    expect(await screen.findByRole('option', { name: 'Oficina Maré Lenta' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Vale Sereno, Lda.' })).not.toBeInTheDocument()
  })

  it('cria e edita um cliente Mock e torna-o disponível no formulário de ordem', async () => {
    render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><DataSourceProvider selection={new DataSourceSelection({ configuredSource: 'mock', allowRuntimeSelection: true })}><WorkOrderServiceProvider><MemoryRouter initialEntries={['/ordens-servico']}><AppRoutes /></MemoryRouter></WorkOrderServiceProvider></DataSourceProvider></QueryClientProvider>)
    fireEvent.click(screen.getByRole('link', { name: /Clientes e locais/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'Novo cliente' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Designação' }), { target: { value: 'Cliente SCRUM-110' } })
    fireEvent.change(screen.getByRole('textbox', { name: 'NIF' }), { target: { value: '501234567' } })
    fireEvent.click(screen.getByRole('button', { name: 'Criar cliente' }))
    expect(await screen.findAllByText('Cliente fictício criado apenas em memória.')).not.toHaveLength(0)

    expect(await screen.findByRole('heading', { name: 'Cliente SCRUM-110' })).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'Adicionar contacto' })[0])
    fireEvent.change(screen.getByRole('textbox', { name: 'Nome' }), { target: { value: 'Contacto SCRUM-110' } })
    fireEvent.change(screen.getByRole('combobox', { name: 'Tipo' }), { target: { value: 'TECNICO' } })
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Adicionar contacto' })).getByRole('button', { name: 'Adicionar contacto' }))
    expect(await screen.findByText('Contacto SCRUM-110')).toBeInTheDocument()

    const table = screen.getByRole('region', { name: 'Tabela: Clientes' })
    const row = within(table).getByRole('row', { name: /Cliente SCRUM-110/ })
    fireEvent.click(within(row).getByRole('button', { name: 'Editar Cliente SCRUM-110' }))
    const designation = await screen.findByRole('textbox', { name: 'Designação' })
    expect(within(screen.getByRole('dialog', { name: 'Editar cliente' })).getAllByRole('heading')).toHaveLength(1)
    expect(designation).toHaveValue('Cliente SCRUM-110')
    fireEvent.change(designation, { target: { value: 'Cliente SCRUM-110 atualizado' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar alterações' }))
    expect(await within(table).findByText('Cliente SCRUM-110 atualizado')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('link', { name: 'Ordens de serviço' }))
    expect(await screen.findByRole('heading', { name: 'Ordens de serviço' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Nova ordem' }))
    const clientSelector = await screen.findByRole('combobox', { name: 'Cliente' })
    expect(within(clientSelector).getByRole('option', { name: 'Cliente SCRUM-110 atualizado' })).toBeInTheDocument()
    fireEvent.change(clientSelector, { target: { value: 'mock-client-1' } })
    expect(await screen.findByText('Este cliente ainda não tem locais de intervenção disponíveis. Associa um local antes de criar a ordem.')).toBeInTheDocument()
  })
})
