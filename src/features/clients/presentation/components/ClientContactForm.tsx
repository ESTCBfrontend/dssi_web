import { useState } from 'react'
import type { FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ApiError } from '../../../../shared/http/ApiError'
import { Form } from '../../../../shared/ui/Form'
import { FormField } from '../../../../shared/ui/FormField'
import { FormGroup } from '../../../../shared/ui/FormGroup'
import { Select } from '../../../../shared/ui/Select'
import { TextField } from '../../../../shared/ui/TextField'
import { clientQueryKeys, type ClientDataSource } from '../../application/clientQueryKeys'
import type { ClientService } from '../../application/clientService'
import type { ClientContact, ClientContactInput, ClientContactKind } from '../../domain/client'

const contactKindOptions = [
  { value: 'TECNICO', label: 'Técnico' },
  { value: 'ADMINISTRATIVO', label: 'Administrativo' },
]

export function ClientContactForm({
  mode,
  clientId,
  contact,
  clientService,
  source,
  mockVersion,
  onSaved,
}: {
  mode: 'create' | 'edit'
  clientId: string
  contact?: ClientContact
  clientService: ClientService
  source: ClientDataSource
  mockVersion: number
  onSaved: () => void
}) {
  const queryClient = useQueryClient()
  const [kind, setKind] = useState<ClientContactKind | null>(contact?.kind ?? null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string>()

  async function submit(event: FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget)
    const value = (name: string) => String(formData.get(name) ?? '').trim()
    if (!kind) {
      setError('Seleciona o tipo de contacto.')
      return
    }
    const input: ClientContactInput = { name: value('name'), kind, email: value('email'), phone: value('phone') }
    if (!input.name) {
      setError('O nome do contacto é obrigatório.')
      return
    }

    setPending(true)
    setError(undefined)
    try {
      const saved = mode === 'create'
        ? await clientService.createContact(clientId, input)
        : await clientService.updateContact(clientId, contact!.id, input)
      if (!saved) throw new Error('O contacto já não está disponível.')
      await queryClient.invalidateQueries({ queryKey: clientQueryKeys.detail(source, mockVersion, clientId) })
      onSaved()
    } catch (caught) {
      if (caught instanceof ApiError) setError(caught.message)
      else if (source === 'mock' && caught instanceof Error) setError(caught.message)
      else setError(mode === 'create' ? 'Não foi possível adicionar o contacto. Verifica a ligação e tenta novamente.' : 'Não foi possível guardar o contacto. Verifica a ligação e tenta novamente.')
    } finally {
      setPending(false)
    }
  }

  return <Form
    title={mode === 'create' ? 'Dados do contacto' : 'Editar contacto'}
    description={source === 'mock' ? 'Este contacto é fictício e fica apenas em memória.' : undefined}
    submitLabel={mode === 'create' ? 'Adicionar contacto' : 'Guardar contacto'}
    loadingLabel={mode === 'create' ? 'A adicionar contacto...' : 'A guardar contacto...'}
    pending={pending}
    error={error}
    onSubmit={submit}
    layout="wide"
  >
    <FormGroup title="Contacto" layout="twoColumns">
      <FormField label="Nome" required disabled={pending}>{field => <TextField {...field} name="name" maxLength={200} defaultValue={contact?.name ?? ''} />}</FormField>
      <FormField label="Tipo" required disabled={pending}>{field => <Select {...field} name="kind" options={contactKindOptions} value={kind} onChange={value => setKind(value === 'TECNICO' || value === 'ADMINISTRATIVO' ? value : null)} placeholder="Selecionar tipo" />}</FormField>
      <FormField label="Email" helperText="Opcional." disabled={pending}>{field => <TextField {...field} name="email" type="email" maxLength={255} defaultValue={contact?.email ?? ''} />}</FormField>
      <FormField label="Telefone" helperText="Opcional." disabled={pending}>{field => <TextField {...field} name="phone" type="tel" maxLength={30} defaultValue={contact?.phone ?? ''} />}</FormField>
    </FormGroup>
  </Form>
}
