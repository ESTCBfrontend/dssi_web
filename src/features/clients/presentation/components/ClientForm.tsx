import { useState } from 'react'
import type { FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ApiError } from '../../../../shared/http/ApiError'
import { Form } from '../../../../shared/ui/Form'
import { FormField } from '../../../../shared/ui/FormField'
import { TextField } from '../../../../shared/ui/TextField'
import { Textarea } from '../../../../shared/ui/Textarea'
import { clientQueryKeys, type ClientDataSource } from '../../application/clientQueryKeys'
import type { ClientService } from '../../application/clientService'
import type { Client, ClientDetails, ClientInput } from '../../domain/client'
import styles from './ClientForm.module.css'

export function ClientForm({
  mode,
  client,
  clientService,
  source,
  mockVersion,
  onSaved,
}: {
  mode: 'create' | 'edit'
  client?: ClientDetails
  clientService: ClientService
  source: ClientDataSource
  mockVersion: number
  onSaved: (client: Client) => void
}) {
  const queryClient = useQueryClient()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string>()

  async function submit(event: FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget)
    const value = (name: string) => String(formData.get(name) ?? '').trim()
    const input: ClientInput = {
      name: value('name'),
      taxNumber: value('taxNumber'),
      email: value('email'),
      phone: value('phone'),
      billingAddress: value('billingAddress'),
    }
    if (!input.name) {
      setError('A designação do cliente é obrigatória.')
      return
    }

    setPending(true)
    setError(undefined)
    try {
      const saved = mode === 'create'
        ? await clientService.create(input)
        : await clientService.update(client!.id, input)
      if (!saved) { setError('O cliente já não está disponível.'); return }
      await queryClient.invalidateQueries({ queryKey: clientQueryKeys.list(source, mockVersion) })
      onSaved(saved)
    } catch (caught) {
      if (caught instanceof ApiError) setError(caught.message)
      else if (source === 'mock' && caught instanceof Error) setError(caught.message)
      else setError(mode === 'create' ? 'Não foi possível criar o cliente. Verifica a ligação e tenta novamente.' : 'Não foi possível guardar as alterações. Verifica a ligação e tenta novamente.')
    } finally {
      setPending(false)
    }
  }

  return <Form
    embedded
    title={mode === 'create' ? 'Novo cliente' : 'Editar cliente'}
    submitLabel={mode === 'create' ? 'Criar cliente' : 'Guardar alterações'}
    loadingLabel={mode === 'create' ? 'A criar cliente...' : 'A guardar alterações...'}
    pending={pending}
    error={error}
    onSubmit={submit}
    layout="wide"
  >
    <div className={styles.fields}>
      <FormField label="Designação" required disabled={pending}>{field => <TextField {...field} name="name" maxLength={200} defaultValue={client?.name ?? ''} />}</FormField>
      <FormField label="NIF" disabled={pending}>{field => <TextField {...field} name="taxNumber" maxLength={20} defaultValue={client?.taxNumber ?? ''} />}</FormField>
      <FormField label="Email" disabled={pending}>{field => <TextField {...field} name="email" type="email" maxLength={255} defaultValue={client?.email ?? ''} />}</FormField>
      <FormField label="Telefone" disabled={pending}>{field => <TextField {...field} name="phone" type="tel" maxLength={30} defaultValue={client?.phone ?? ''} />}</FormField>
      <FormField className={styles.fullWidth} label="Morada de faturação" disabled={pending}>{field => <Textarea {...field} name="billingAddress" maxLength={500} showCounter defaultValue={client?.billingAddress ?? ''} />}</FormField>
    </div>
  </Form>
}
