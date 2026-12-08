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
import type { ClientContact, ClientSite } from '../domain/client'
import { clientQueryKeys } from '../application/clientQueryKeys'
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

const contactKindLabels: Record<ClientContact['kind'], string> = {
  TECNICO: 'Técnico',
  ADMINISTRATIVO: 'Administrativo',
}

export function ClientsPage() {
  return <ToastProvider><ClientsPageContent /></ToastProvider>
}

function ClientsPageContent() {
  const { source } = useDataSource()
  const { clientService, mockVersion } = useWorkOrderServices()
  const { show } = useToast()
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [editor, setEditor] = useState<Editor | null>(null)
  const clientsQuery = useQuery({
    queryKey: clientQueryKeys.list(source, mockVersion),
    queryFn: () => clientService!.list(),
    enabled: !!clientService,
    retry: false,
  })
  const clients = useMemo(() => clientsQuery.data ?? [], [clientsQuery.data])
  const searchValue = search.trim().toLocaleLowerCase('pt-PT')
  const filtered = useMemo(() => clients.filter(client => [client.name, client.id, client.taxNumber, client.email, client.phone]
    .some(value => value?.toLocaleLowerCase('pt-PT').includes(searchValue))), [clients, searchValue])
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
    { id: 'id', label: 'Identificador', render: client => <span className={styles.identifier}>{client.id}</span> },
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

  return <WorkOrdersShell search={<TextField type="search" aria-label="Pesquisar clientes" placeholder="Pesquisar clientes..." value={search} onChange={event => setSearch(event.target.value)} />}>
    <PageLayout className={styles.page} title="Clientes e locais" description="Consulte, crie e atualize clientes e consulte os locais de intervenção associados." breadcrumbs={<span>OPERAÇÕES / CLIENTES E LOCAIS</span>} actions={<Button onClick={() => setEditor({ kind: 'client', mode: 'create' })}>Novo cliente</Button>}>
      <div className={styles.content}>
        {source === 'mock' && <p className={styles.mockNotice}>Os clientes e contactos Mock são fictícios e ficam apenas em memória. A gestão de locais é apresentada para consulta.</p>}
        <DataTable
          className={styles.table}
          title="Clientes"
          description={source === 'mock' ? 'Clientes fictícios dos exemplos de ordens e clientes adicionados nesta sessão.' : 'Clientes devolvidos pelo Backend.'}
          columns={clientColumns}
          rows={filtered}
          getRowId={client => client.id}
          isLoading={clientsQuery.isPending}
          error={clientsQuery.isError ? clientsQuery.error instanceof ApiError ? clientsQuery.error.message : 'Não foi possível carregar os clientes.' : undefined}
          onRetry={() => { void clientsQuery.refetch() }}
          labels={{ emptyTitle: 'Nenhum cliente encontrado', emptyDescription: 'Não existem clientes para apresentar com esta pesquisa.' }}
        />
        {selectedId ? <>
          {details && <Card
            className={styles.details}
            title={details.name}
            subtitle={`Identificador: ${details.id}`}
            actions={<div className={styles.detailActions}>
              <Button size="small" variant="outline" onClick={() => setEditor({ kind: 'client', mode: 'edit', clientId: details.id })}>Editar cliente</Button>
              <Button size="small" variant="secondary" onClick={() => setEditor({ kind: 'contact', mode: 'create', clientId: details.id })}>Adicionar contacto</Button>
            </div>}
          >
            <dl className={styles.detailsGrid}>
              <div><dt>NIF</dt><dd>{details.taxNumber || 'Não indicado'}</dd></div>
              <div><dt>Email</dt><dd>{details.email || 'Não indicado'}</dd></div>
              <div><dt>Telefone</dt><dd>{details.phone || 'Não indicado'}</dd></div>
              <div><dt>Morada de faturação</dt><dd>{details.billingAddress || 'Não indicada'}</dd></div>
            </dl>
            <section className={styles.contacts} aria-labelledby="client-contacts-heading">
              <h3 id="client-contacts-heading">Contactos adicionais</h3>
              {details.contacts.length === 0 ? <p>Não existem contactos adicionais registados.</p> : <ul>
                {details.contacts.map(contact => <li key={contact.id}>
                  <div><strong>{contact.name}</strong><span>{contactKindLabels[contact.kind]}</span>{contact.email && <span>{contact.email}</span>}{contact.phone && <span>{contact.phone}</span>}</div>
                  <Button size="small" variant="outline" onClick={() => setEditor({ kind: 'contact', mode: 'edit', clientId: details.id, contact })} aria-label={`Editar contacto ${contact.name}`}>Editar</Button>
                </li>)}
              </ul>}
            </section>
          </Card>}
          {detailsQuery.isPending && <Card><p role="status">A carregar os detalhes do cliente...</p></Card>}
          {detailsQuery.isError && <Alert tone="danger" layout="detailed" title="Detalhes indisponíveis" message={detailsQuery.error instanceof ApiError ? detailsQuery.error.message : 'Não foi possível carregar os detalhes do cliente.'} action={{ label: 'Tentar novamente', onClick: () => { void detailsQuery.refetch() } }} />}
          {!detailsQuery.isPending && !detailsQuery.isError && details === null && <Alert tone="warning" layout="detailed" title="Cliente indisponível" message="O cliente selecionado já não existe ou deixou de estar disponível." />}
          <DataTable
            className={styles.table}
            title={`Locais de ${details?.name ?? selected?.name ?? 'intervenção'}`}
            description={source === 'mock' ? 'Os locais apresentados vêm dos exemplos fictícios de ordens.' : 'Locais associados ao cliente, fornecidos pelo Backend.'}
            columns={siteColumns}
            rows={details?.sites ?? []}
            getRowId={site => site.id}
            isLoading={detailsQuery.isPending}
            error={detailsQuery.isError ? detailsQuery.error instanceof ApiError ? detailsQuery.error.message : 'Não foi possível carregar os locais.' : undefined}
            onRetry={() => { void detailsQuery.refetch() }}
            labels={{ emptyTitle: 'Nenhum local encontrado', emptyDescription: 'Não existem locais associados a este cliente.' }}
          />
        </> : <Card><h2>Detalhes e locais</h2><p>Selecione um cliente para consultar os seus dados e locais de intervenção.</p></Card>}
      </div>
    </PageLayout>

    <Dialog open={editor !== null} title={dialogTitle} onCloseRequest={() => setEditor(null)} size="wide">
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
