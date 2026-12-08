import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import { DataSourceSelection } from '../../../app/data-source/dataSource'
import { DataSourceProvider } from '../../../app/data-source/DataSourceProvider'
import { AppRoutes } from '../../../app/routing/AppRoutes'
import { WorkOrderServiceProvider } from '../../../app/work-orders/providers/WorkOrderServiceProvider'

afterEach(cleanup)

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
  it('abre a página, filtra clientes e mostra os locais associados', async () => {
    render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><DataSourceProvider selection={new DataSourceSelection({ configuredSource: 'mock', allowRuntimeSelection: true })}><WorkOrderServiceProvider><MemoryRouter initialEntries={['/ordens-servico']}><AppRoutes /></MemoryRouter></WorkOrderServiceProvider></DataSourceProvider></QueryClientProvider>)
    fireEvent.click(screen.getByRole('link', { name: /Clientes e locais/ }))
    expect(await screen.findByRole('heading', { name: 'Clientes e locais' })).toBeInTheDocument()
    const search = screen.getByRole('searchbox', { name: 'Pesquisar clientes' })
    fireEvent.change(search, { target: { value: 'Vale Sereno' } })
    const table = await screen.findByRole('region', { name: 'Tabela: Clientes' })
    expect(await within(table).findByText('Vale Sereno, Lda.')).toBeInTheDocument()
    fireEvent.click(within(table).getByRole('button', { name: 'Consultar detalhes e locais de Vale Sereno, Lda.' }))
    expect(await screen.findByRole('heading', { name: 'Locais de Vale Sereno, Lda.' })).toBeInTheDocument()
    expect(await within(screen.getByRole('region', { name: 'Tabela: Locais de Vale Sereno, Lda.' })).findByText('Edifício Administrativo')).toBeInTheDocument()
    fireEvent.change(search, { target: { value: 'cliente inexistente' } })
    expect(screen.getByText('Nenhum cliente encontrado')).toBeInTheDocument()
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
