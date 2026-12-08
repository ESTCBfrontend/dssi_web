import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../../../shared/http/ApiError'
import type { ClientService } from '../../application/clientService'
import { ClientForm } from './ClientForm'

afterEach(cleanup)

describe('formulário de cliente', () => {
  it('mostra o erro de validação devolvido pelo Backend e mantém o formulário', async () => {
    const clientService = {
      list: vi.fn(), deactivate: vi.fn(), getById: vi.fn(), create: vi.fn().mockRejectedValue(new ApiError(400, 'O email já está associado a outro cliente.')),
      update: vi.fn(), createContact: vi.fn(), updateContact: vi.fn(),
    } satisfies ClientService
    render(<QueryClientProvider client={new QueryClient()}><ClientForm mode="create" clientService={clientService} source="api" mockVersion={0} onSaved={vi.fn()} /></QueryClientProvider>)

    fireEvent.change(screen.getByRole('textbox', { name: 'Designação' }), { target: { value: 'Cliente novo' } })
    fireEvent.change(screen.getByRole('textbox', { name: 'Email' }), { target: { value: 'gestao@example.test' } })
    fireEvent.click(screen.getByRole('button', { name: 'Criar cliente' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('O email já está associado a outro cliente.')
    expect(screen.getByRole('textbox', { name: 'Designação' })).toHaveValue('Cliente novo')
  })

  it('apresenta feedback quando a API fica indisponível', async () => {
    const clientService = {
      list: vi.fn(), deactivate: vi.fn(), getById: vi.fn(), create: vi.fn().mockRejectedValue(new TypeError('Failed to fetch')),
      update: vi.fn(), createContact: vi.fn(), updateContact: vi.fn(),
    } satisfies ClientService
    render(<QueryClientProvider client={new QueryClient()}><ClientForm mode="create" clientService={clientService} source="api" mockVersion={0} onSaved={vi.fn()} /></QueryClientProvider>)

    fireEvent.change(screen.getByRole('textbox', { name: 'Designação' }), { target: { value: 'Cliente novo' } })
    fireEvent.click(screen.getByRole('button', { name: 'Criar cliente' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível criar o cliente.')
    expect(screen.getByRole('textbox', { name: 'Designação' })).toHaveValue('Cliente novo')
  })
})
