import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import { DataSourceSelection } from '../../../../../app/data-source/dataSource'
import { DataSourceProvider } from '../../../../../app/data-source/DataSourceProvider'
import { useDataSource } from '../../../../../app/data-source/dataSourceContext'
import { AppRoutes } from '../../../../../app/routing/AppRoutes'
import { WorkOrderServiceProvider } from '../../../../../app/work-orders/providers/WorkOrderServiceProvider'
import { useWorkOrderServices } from '../../../../../app/work-orders/providers/workOrderServiceContext'

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

function Controls() {
  const { mockControls, selectMockScenario } = useWorkOrderServices()
  const { select } = useDataSource()
  return <><button onClick={() => mockControls?.clear()}>Limpar mocks</button><button onClick={() => selectMockScenario('error')}>Simular erro</button><button onClick={() => select('api')}>Selecionar API</button></>
}

function showPage(configuredSource: 'mock' | 'api' = 'mock') {
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><DataSourceProvider selection={new DataSourceSelection({ configuredSource, allowRuntimeSelection: true })}><WorkOrderServiceProvider><MemoryRouter initialEntries={['/ordens-servico/nova']}><Controls /><AppRoutes /></MemoryRouter></WorkOrderServiceProvider></DataSourceProvider></QueryClientProvider>)
}

async function fillForm() {
  await screen.findByRole('option', { name: 'Vale Sereno, Lda.' })
  fireEvent.change(screen.getByRole('textbox', { name: 'Referência' }), { target: { value: 'OS-TESTE-123' } })
  fireEvent.change(screen.getByRole('combobox', { name: 'Cliente' }), { target: { value: 'CLI-1002' } })
  fireEvent.change(screen.getByRole('combobox', { name: 'Local de intervenção' }), { target: { value: 'LOC-1002' } })
  fireEvent.change(screen.getByRole('textbox', { name: 'Tipo de serviço' }), { target: { value: 'Manutenção' } })
  fireEvent.change(screen.getByRole('textbox', { name: 'Descrição do serviço' }), { target: { value: 'Verificar equipamento.' } })
}

describe('criação de ordem', () => {
  it('edita uma ordem criada e apresenta as alterações no detalhe e na lista', async () => {
    showPage()
    await fillForm()
    fireEvent.click(screen.getByRole('button', { name: 'Criar ordem de serviço' }))
    await screen.findByRole('heading', { name: 'OS-TESTE-123' })
    fireEvent.click(screen.getByRole('button', { name: 'Editar ordem' }))
    const type = await screen.findByRole('textbox', { name: 'Tipo de serviço' })
    expect(type).toHaveValue('Manutenção')
    fireEvent.change(type, { target: { value: 'Reparação' } })
    fireEvent.change(screen.getByRole('textbox', { name: 'Descrição do serviço' }), { target: { value: 'Substituir equipamento.' } })
    fireEvent.change(screen.getByRole('combobox', { name: 'Prioridade' }), { target: { value: 'ALTA' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar alterações' }))
    await screen.findByRole('heading', { name: 'OS-TESTE-123' })
    expect(await screen.findByText('Substituir equipamento.')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Resumo da ordem' })).toHaveTextContent('Alta')
    fireEvent.click(screen.getByRole('link', { name: 'Voltar à lista de ordens' }))
    const filter = await screen.findByRole('combobox', { name: 'Prioridade' })
    await within(filter).findByRole('option', { name: 'Alta' })
    fireEvent.change(filter, { target: { value: 'ALTA' } })
    expect(await screen.findByText('OS-TESTE-123')).toBeInTheDocument()
    expect(screen.getByText('Reparação')).toBeInTheDocument()
  })
  it('cria uma ordem mock mesmo após limpar a lista e apresenta o detalhe', async () => {
    showPage()
    fireEvent.click(screen.getByRole('button', { name: 'Limpar mocks' }))
    await fillForm()
    expect(screen.getByRole('combobox', { name: 'Prioridade' })).toHaveValue('NORMAL')
    fireEvent.click(screen.getByRole('button', { name: 'Criar ordem de serviço' }))
    expect(await screen.findByRole('heading', { name: 'OS-TESTE-123' })).toBeInTheDocument()
    expect(screen.getByText('Verificar equipamento.')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Resumo da ordem' })).toHaveTextContent('Normal')
  })

  it.each([['BAIXA', 'Baixa'], ['ALTA', 'Alta']])('guarda e apresenta a prioridade %s', async (value, label) => {
    showPage()
    await fillForm()
    fireEvent.change(screen.getByRole('combobox', { name: 'Prioridade' }), { target: { value } })
    fireEvent.click(screen.getByRole('button', { name: 'Criar ordem de serviço' }))
    expect(await screen.findByRole('heading', { name: 'OS-TESTE-123' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Resumo da ordem' })).toHaveTextContent(label)
    fireEvent.click(screen.getByRole('link', { name: 'Voltar à lista de ordens' }))
    const filter = await screen.findByRole('combobox', { name: 'Prioridade' })
    expect(await within(filter).findByRole('option', { name: label })).toHaveValue(value)
    fireEvent.change(filter, { target: { value } })
    expect(await screen.findByText('OS-TESTE-123')).toBeInTheDocument()
    expect(screen.queryByText('OS-EXEMPLO-001')).not.toBeInTheDocument()
  })

  it('mostra uma falha sem abandonar o formulário e não disponibiliza mocks na API', async () => {
    showPage()
    fireEvent.click(screen.getByRole('button', { name: 'Simular erro' }))
    await fillForm()
    fireEvent.click(screen.getByRole('button', { name: 'Criar ordem de serviço' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível criar a ordem')
    expect(screen.getByRole('textbox', { name: 'Referência' })).toHaveValue('OS-TESTE-123')
    fireEvent.click(screen.getByRole('button', { name: 'Selecionar API' }))
    expect(screen.getByRole('heading', { name: 'Iniciar sessão' })).toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Cliente' })).not.toBeInTheDocument()
  })
})

describe('criação com API', () => {
  it('pesquisa no servidor, pagina, limpa o local ao trocar de cliente e cria e atribui a ordem', async () => {
    const first = { id: 'a', name: 'Cliente Alfa', taxNumber: '501000001' }
    const second = { id: 'b', name: 'Cliente Beta', taxNumber: '502000002' }
    const siteA = { id: 'site-a', name: 'Sede Alfa' }
    const siteB = { id: 'site-b', name: 'Sede Beta' }
    const technician = { id: 't', name: 'Técnico de teste' }
    let order = { id: 'os-129', code: 'OS-TESTE-129', client: second, site: siteB, status: 'NOVA', priority: 'NORMAL', serviceType: 'INSTALACAO', description: 'Verificar equipamento.', scheduledDate: null, assignedTechnician: null as typeof technician | null }
    let payload: unknown
    let assignment: unknown
    let recover = false
    const requests: string[] = []
    const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
    vi.stubGlobal('fetch', vi.fn(async (input: string, init?: RequestInit) => {
      const url = new URL(input)
      const path = url.pathname.replace('/api/v1', '')
      const method = init?.method ?? 'GET'
      requests.push(`${method} ${path}${url.search}`)
      if (path === '/auth/login') return json({ accessToken: 'token-teste' })
      if (path === '/clients/search') {
        const term = url.searchParams.get('search')
        const page = Number(url.searchParams.get('page'))
        if (term === 'Sem cliente') return json({ items: [], totalItems: 0 })
        if (term === second.taxNumber && !recover) { recover = true; return json({ title: 'Indisponível' }, 503) }
        return json({ items: [term === second.taxNumber || page === 1 ? second : first], totalItems: term ? 1 : 21 })
      }
      if (path === '/clients/a/sites') return json([siteA])
      if (path === '/clients/b/sites') return json([siteB])
      if (path === '/work-orders' && method === 'POST') { payload = JSON.parse(String(init?.body)); return json(order, 201) }
      if (path === '/work-orders/os-129') return json(order)
      if (path === '/technicians') return json([technician])
      if (path === '/work-orders/os-129/assignments') {
        assignment = JSON.parse(String(init?.body))
        order = { ...order, status: 'ATRIBUIDA', assignedTechnician: technician }
        return json(order, 201)
      }
      throw new Error(`Pedido inesperado: ${method} ${path}`)
    }))

    showPage('api')
    fireEvent.change(screen.getByLabelText(/Email/), { target: { value: 'gestao@example.test' } })
    fireEvent.change(screen.getByLabelText(/Palavra-passe/), { target: { value: 'teste' } })
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    const client = await screen.findByRole('combobox', { name: 'Cliente' })
    await within(client).findByRole('option', { name: /Cliente Alfa/ })
    fireEvent.change(client, { target: { value: 'a' } })
    const site = screen.getByRole('combobox', { name: 'Local de intervenção' })
    await within(site).findByRole('option', { name: 'Sede Alfa' })
    fireEvent.change(site, { target: { value: 'site-a' } })
    fireEvent.click(screen.getByRole('button', { name: 'Seguinte' }))
    await within(client).findByRole('option', { name: /Cliente Beta/ })
    expect(client).toHaveValue('a')
    expect(site).toHaveValue('site-a')

    const search = screen.getByRole('searchbox', { name: 'Pesquisar clientes' })
    fireEvent.change(search, { target: { value: 'Sem cliente' } })
    expect(await screen.findByText('Nenhum cliente encontrado')).toBeInTheDocument()
    fireEvent.change(search, { target: { value: second.taxNumber } })
    expect(await screen.findByText('Não foi possível pesquisar clientes.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    await within(client).findByRole('option', { name: /Cliente Beta/ })
    fireEvent.change(client, { target: { value: 'b' } })
    await within(site).findByRole('option', { name: 'Sede Beta' })
    expect(site).toHaveValue('')
    expect(within(site).queryByRole('option', { name: 'Sede Alfa' })).not.toBeInTheDocument()
    fireEvent.change(site, { target: { value: 'site-b' } })
    fireEvent.change(screen.getByRole('combobox', { name: 'Tipo de serviço' }), { target: { value: 'INSTALACAO' } })
    fireEvent.change(screen.getByRole('textbox', { name: 'Descrição do serviço' }), { target: { value: order.description } })
    fireEvent.click(screen.getByRole('button', { name: 'Criar ordem de serviço' }))
    await screen.findByRole('heading', { name: order.code })
    expect(payload).toMatchObject({ clientId: 'b', siteId: 'site-b', priority: 'NORMAL' })
    expect(requests).toContain('GET /clients/search?page=0&size=20&search=502000002')
    expect(requests).not.toContain('GET /clients')

    fireEvent.click(screen.getByRole('button', { name: 'Gerir atribuição' }))
    const technicianSelect = await screen.findByRole('combobox', { name: 'Técnico' })
    await within(technicianSelect).findByRole('option', { name: technician.name })
    fireEvent.change(technicianSelect, { target: { value: 't' } })
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar atribuição' }))
    expect(await screen.findByText('Técnico atribuído com sucesso.')).toBeInTheDocument()
    expect(assignment).toEqual({ technicianId: 't' })
    expect(screen.getByRole('region', { name: 'Resumo da ordem' })).toHaveTextContent(technician.name)
  })
})
