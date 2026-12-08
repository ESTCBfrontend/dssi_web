import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useDataSource } from '../../../app/data-source/dataSourceContext'
import { useWorkOrderServices } from '../../../app/work-orders/providers/workOrderServiceContext'
import { ApiError } from '../../../shared/http/ApiError'
import { Alert } from '../../../shared/ui/Alert'
import { Button } from '../../../shared/ui/Button'
import { Card } from '../../../shared/ui/Card'
import { DataTable } from '../../../shared/ui/DataTable'
import type { DataColumn } from '../../../shared/ui/DataTable'
import { Dialog } from '../../../shared/ui/Dialog'
import { PageLayout } from '../../../shared/ui/PageLayout'
import { TextField } from '../../../shared/ui/TextField'
import { ToastProvider, useToast } from '../../../shared/ui/ToastSnackbar'
import type { Client, ClientContact, ClientSite } from '../domain/client'
import { clientQueryKeys } from '../application/clientQueryKeys'
import { ClientDetailsCard } from './components/ClientDetailsCard'
import { ClientStatusDialog } from './components/ClientStatusDialog'
import { ClientContactForm } from './components/ClientContactForm'
import { ClientForm } from './components/ClientForm'
import { WorkOrdersShell } from '../../work-orders/presentation/components/WorkOrdersShell'
import styles from './ClientsPage.module.css'

type Editor =
  | { kind: 'client'; mode: 'create' }
  | { kind: 'client'; mode: 'edit'; clientId: string }
  | { kind: 'contact'; mode: 'create'; clientId: string }
  | { kind: 'contact'; mode: 'edit'; clientId: string; contact: ClientContact }

let toastSequence = 0

function searchText(value: string) {
  return value.trim().normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-PT')
}

export function ClientsPage() {
  const { source } = useDataSource()
  const { mockVersion } = useWorkOrderServices()
  return <ToastProvider key={source + mockVersion}><ClientsPageContent /></ToastProvider>
}

function ClientsPageContent() {
  const { source } = useDataSource()
  const { clientService, mockVersion } = useWorkOrderServices()
  const { show } = useToast()
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [statusTarget, setStatusTarget] = useState<Client | null>(null)
  const [editor, setEditor] = useState<Editor | null>(null)
  const clientsQuery = useQuery({
    queryKey: clientQueryKeys.list(source, mockVersion),
    queryFn: () => clientService!.list(),
    enabled: !!clientService,
    retry: false,
  })
  const clients = useMemo(() => clientsQuery.data ?? [], [clientsQuery.data])
  const searchValue = searchText(search)
  const filtered = useMemo(() => clients.filter(client => [client.name, client.id, client.internalCode, client.taxNumber, client.email, client.phone]
    .some(value => value && searchText(value).includes(searchValue))), [clients, searchValue])
  const selected = clients.find(client => client.id === selectedId)
  const detailsQuery = useQuery({
    queryKey: clientQueryKeys.detail(source, mockVersion, selectedId ?? ''),
    queryFn: () => clientService!.getById(selectedId!),
    enabled: !!clientService && !!selectedId,
    retry: false,
  })
  const details = detailsQuery.data

  const clientColumns: DataColumn<(typeof clients)[number]>[] = [
    { id: 'name', label: 'Designação', rowHeader: true, render: client => client.name },
    { id: 'id', label: source === 'mock' ? 'Código interno' : 'Identificador', render: client => <span className={styles.identifier}>{client.internalCode ?? client.id}</span> },
    { id: 'taxNumber', label: 'NIF', render: client => client.taxNumber || '—' },
    { id: 'contact', label: 'Contacto', render: client => client.email || client.phone || '—' },
    { id: 'actions', label: 'Ações', render: client => <div className={styles.rowActions}>
      <Button size="small" variant="secondary" onClick={() => { setSelectedId(client.id); setEditor(null) }} aria-label={`Consultar detalhes e locais de ${client.name}`}>Consultar</Button>
      <Button size="small" variant="outline" onClick={() => { setSelectedId(client.id); setEditor({ kind: 'client', mode: 'edit', clientId: client.id }) }} aria-label={`Editar ${client.name}`}>Editar</Button>
    </div> },
  ]
  const siteColumns: DataColumn<ClientSite>[] = [
    { id: 'name', label: 'Local', rowHeader: true, render: site => site.name },
    { id: 'address', label: 'Morada', render: site => site.address || 'Não disponível' },
  ]
  const dialogTitle = editor?.kind === 'client'
    ? editor.mode === 'create' ? 'Novo cliente' : 'Editar cliente'
    : editor?.mode === 'create' ? 'Adicionar contacto' : 'Editar contacto'

  function clientSaved(client: { id: string }, mode: 'create' | 'edit') {
    setEditor(null)
    setSelectedId(client.id)
    show({ id: `client-saved-${++toastSequence}`, message: source === 'mock'
      ? mode === 'create' ? 'Cliente fictício criado apenas em memória.' : 'Cliente fictício atualizado apenas em memória.'
      : mode === 'create' ? 'Cliente criado.' : 'Alterações do cliente guardadas.', tone: 'success' })
  }

  function contactSaved(clientId: string, mode: 'create' | 'edit') {
    setEditor(null)
    setSelectedId(clientId)
    show({ id: `contact-saved-${++toastSequence}`, message: source === 'mock'
      ? mode === 'create' ? 'Contacto fictício adicionado apenas em memória.' : 'Contacto fictício atualizado apenas em memória.'
      : mode === 'create' ? 'Contacto adicionado.' : 'Contacto atualizado.', tone: 'success' })
  }

  return <WorkOrdersShell search={<TextField type="search" aria-label="Pesquisar clientes" placeholder={source === 'mock' ? 'Código, NIF ou designação' : 'Identificador, NIF ou designação'} value={search} onChange={event => setSearch(event.target.value)} />}>
    <PageLayout className={styles.page} title="Clientes e locais" description="Consulte, crie e atualize clientes e consulte os locais de intervenção associados." breadcrumbs={<span>OPERAÇÕES / CLIENTES E LOCAIS</span>} actions={<Button onClick={() => setEditor({ kind: 'client', mode: 'create' })}>Novo cliente</Button>}>
      <div className={styles.content}>
        {source === 'mock' && <p className={styles.mockNotice}>Modo Mock · As alterações ficam apenas nesta sessão.</p>}
        <DataTable
          className={styles.table}
          title="Clientes"
          columns={clientColumns}
          rows={filtered}
          isRowSelected={client => client.id === selectedId}
          getRowId={client => client.id}
          isLoading={clientsQuery.isPending}
          error={clientsQuery.isError ? clientsQuery.error instanceof ApiError ? clientsQuery.error.message : 'Não foi possível carregar os clientes.' : undefined}
          onRetry={() => { void clientsQuery.refetch() }}
          labels={{ emptyTitle: 'Nenhum cliente encontrado', emptyDescription: 'Não existem clientes para apresentar com esta pesquisa.' }}
        />
        {selectedId && <>
          {details && <ClientDetailsCard
            client={details}
            active={details.active ?? (source === 'api' && selected ? true : undefined)}
            onEdit={() => setEditor({ kind: 'client', mode: 'edit', clientId: details.id })}
            onAddContact={() => setEditor({ kind: 'contact', mode: 'create', clientId: details.id })}
            onEditContact={contact => setEditor({ kind: 'contact', mode: 'edit', clientId: details.id, contact })}
            onChangeStatus={selected && (details.active !== false || clientService?.reactivate)
              ? () => setStatusTarget(details) : undefined}
          />}
          {detailsQuery.isPending && <Card><p role="status">A carregar os detalhes do cliente...</p></Card>}
          {detailsQuery.isError && <Alert tone="danger" layout="detailed" title="Detalhes indisponíveis" message={detailsQuery.error instanceof ApiError ? detailsQuery.error.message : 'Não foi possível carregar os detalhes do cliente.'} action={{ label: 'Tentar novamente', onClick: () => { void detailsQuery.refetch() } }} />}
          {!detailsQuery.isPending && !detailsQuery.isError && details === null && <Alert tone="warning" layout="detailed" title="Cliente indisponível" message="O cliente selecionado já não existe ou deixou de estar disponível." />}
          {details && <DataTable
            className={styles.table}
            title={`Locais de ${details.name}`}
            columns={siteColumns}
            rows={details.sites}
            getRowId={site => site.id}
            labels={{ emptyTitle: 'Nenhum local encontrado', emptyDescription: 'Não existem locais associados a este cliente.' }}
          />}
        </>}
      </div>
    </PageLayout>

    {statusTarget && clientService && <ClientStatusDialog
      client={statusTarget} service={clientService} source={source}
      onClose={() => setStatusTarget(null)}
      onSaved={() => {
        if (source === 'api') setSelectedId(null)
        setStatusTarget(null)
        const state = statusTarget.active === false ? 'reativado' : 'desativado'
        show({ id: `client-status-${++toastSequence}`, tone: 'success',
          message: source === 'mock' ? `Cliente fictício ${state} nesta sessão.` : `Cliente ${state}.` })
      }}
    />}
    <Dialog open={editor !== null} title={dialogTitle} description={source === 'mock' ? 'Modo Mock · As alterações ficam apenas nesta sessão.' : undefined} onCloseRequest={() => setEditor(null)} size="wide">
      {editor?.kind === 'client' && editor.mode === 'create' && clientService && <ClientForm key="client-create" mode="create" clientService={clientService} source={source} mockVersion={mockVersion} onSaved={client => clientSaved(client, 'create')} />}
      {editor?.kind === 'client' && editor.mode === 'edit' && clientService && (detailsQuery.isPending
        ? <p role="status">A carregar os dados atuais do cliente...</p>
        : detailsQuery.isError
          ? <Alert tone="danger" layout="detailed" title="Não foi possível carregar os dados" message={detailsQuery.error instanceof ApiError ? detailsQuery.error.message : 'Não foi possível carregar os dados atuais do cliente.'} action={{ label: 'Tentar novamente', onClick: () => { void detailsQuery.refetch() } }} />
          : detailsQuery.data
            ? <ClientForm key={`client-edit-${detailsQuery.data.id}`} mode="edit" client={detailsQuery.data} clientService={clientService} source={source} mockVersion={mockVersion} onSaved={client => clientSaved(client, 'edit')} />
            : <Alert tone="warning" layout="detailed" title="Cliente indisponível" message="O cliente selecionado já não existe ou deixou de estar disponível." />)}
      {editor?.kind === 'contact' && clientService && <ClientContactForm
        key={editor.mode === 'edit' ? `contact-edit-${editor.contact.id}` : `contact-create-${editor.clientId}`}
        mode={editor.mode}
        clientId={editor.clientId}
        contact={editor.mode === 'edit' ? editor.contact : undefined}
        clientService={clientService}
        source={source}
        mockVersion={mockVersion}
        onSaved={() => contactSaved(editor.clientId, editor.mode)}
      />}
    </Dialog>
  </WorkOrdersShell>
}
