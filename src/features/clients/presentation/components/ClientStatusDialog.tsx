import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ApiError } from '../../../../shared/http/ApiError'
import { Dialog } from '../../../../shared/ui/Dialog'
import { Button } from '../../../../shared/ui/Button'
import type { Client } from '../../domain/client'
import type { ClientService } from '../../application/clientService'
import type { ClientDataSource } from '../../application/clientQueryKeys'

type Props = {
  client: Client
  service: ClientService
  source: ClientDataSource
  onClose: () => void
  onSaved: () => void
}

export function ClientStatusDialog({ client, service, source, onClose, onSaved }: Props) {
  const reactivating = client.active === false
  const verb = reactivating ? 'Reativar' : 'Desativar'
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const queries = useQueryClient()

  async function save() {
    setPending(true)
    setError('')
    try {
      if (reactivating) {
        if (!service.reactivate) throw new Error('Reativação indisponível.')
        await service.reactivate(client.id)
      } else {
        await service.deactivate(client.id)
      }
      await queries.invalidateQueries({ queryKey: ['clients', source] })
      onSaved()
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Não foi possível alterar o estado. Tenta novamente.')
    } finally { setPending(false) }
  }

  return <Dialog open title={verb + ' cliente'} onCloseRequest={onClose} dismissible={!pending}
    message={reactivating
      ? `«${client.name}» voltará a estar disponível para novas ordens de serviço.`
      : `«${client.name}» deixará de estar disponível para novas ordens de serviço.`}
    actions={<>
      <Button disabled={pending} variant="secondary" onClick={onClose}>Cancelar</Button>
      <Button loading={pending} variant={reactivating ? 'primary' : 'danger'} onClick={save}>{verb}</Button>
    </>}>
    {error && <p role="alert">{error}</p>}
  </Dialog>
}
