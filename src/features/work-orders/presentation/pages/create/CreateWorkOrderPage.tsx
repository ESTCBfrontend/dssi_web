import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router'
import { useDataSource } from '../../../../../app/data-source/dataSourceContext'
import { useWorkOrderServices } from '../../../../../app/work-orders/providers/workOrderServiceContext'
import { clientQueryKeys } from '../../../../clients/application/clientQueryKeys'
import type { Client } from '../../../../clients/domain/client'
import { ApiClientLookup } from './ApiClientLookup'
import { Alert } from '../../../../../shared/ui/Alert'
import { ContentPanel } from '../../../../../shared/ui/ContentPanel'
import { Form } from '../../../../../shared/ui/Form'
import { FormField } from '../../../../../shared/ui/FormField'
import { PageLayout } from '../../../../../shared/ui/PageLayout'
import { Select } from '../../../../../shared/ui/Select'
import { Textarea } from '../../../../../shared/ui/Textarea'
import { TextField } from '../../../../../shared/ui/TextField'
import motion from '../../../../../shared/ui/motion/DirectionalLink.module.css'
import { WorkOrdersShell } from '../../components/WorkOrdersShell'
import { priorityOptions } from '../../formatters/workOrderDisplay'
import styles from './CreateWorkOrderPage.module.css'

export function CreateWorkOrderPage() {
  const { source } = useDataSource()
  const { mockVersion } = useWorkOrderServices()
  return <CreateWorkOrderContent key={`${source}-${mockVersion}`} />
}

function CreateWorkOrderContent() {
  const { source } = useDataSource()
  const { service, apiService, clientService, apiClientService, mockExamples, mockVersion } = useWorkOrderServices()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [clientId, setClientId] = useState<string | null>(null)
  const [apiClient, setApiClient] = useState<Client | null>(null)
  const [siteId, setSiteId] = useState<string | null>(null)
  const [priority, setPriority] = useState('NORMAL')
  const [serviceType, setServiceType] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string>()
  const active = useRef(true)
  useLayoutEffect(() => {
    const mounted = active
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  const examples = useQuery({
    queryKey: ['work-orders', 'creation-examples', mockVersion],
    queryFn: () => mockExamples!(),
    enabled: mockExamples !== null,
    retry: false,
    networkMode: 'always',
  })
  const clientsQuery = useQuery({ queryKey: clientQueryKeys.list(source, mockVersion), queryFn: () => clientService!.list(), enabled: source === 'mock' && !!clientService, retry: false })
  const apiSites = useQuery({ queryKey: ['work-orders', 'sites', source, clientId], queryFn: () => apiService!.listSites(clientId!), enabled: source === 'api' && !!apiService && !!clientId, retry: false })
  const mockSites = useMemo(() => [...new Map((examples.data ?? []).filter(order => order.client.id === clientId).map(order => [order.site.id, order.site])).values()], [examples.data, clientId])
  const clients = (clientsQuery.data ?? []).filter(client => client.active !== false)
  const sites = source === 'api' ? apiSites.data ?? [] : mockSites

  async function submit(event: FormEvent<HTMLFormElement>) {
    if (!service || pending) return
    const client = source === 'api' ? apiClient : clients.find(item => item.id === clientId)
    const site = sites.find(item => item.id === siteId)
    if (!client || !site) { setError('Seleciona um cliente e um local disponíveis.'); return }
    const data = new FormData(event.currentTarget)
    const value = (name: string) => String(data.get(name) ?? '').trim()
    const selectedServiceType = source === 'api' ? serviceType : value('serviceType')
    if ((source === 'mock' && !value('code')) || !selectedServiceType || !value('description')) {
      setError('Preenche os campos obrigatórios.'); return
    }
    setPending(true)
    setError(undefined)
    try {
      const order = await service.create({ code: value('code'), client: { id: client.id, name: client.name }, site, serviceType: selectedServiceType, description: value('description'), priority, scheduledDate: value('scheduledDate') || null, instructions: value('instructions') || null })
      if (source === 'api') await queryClient.invalidateQueries({ queryKey: ['work-orders', 'list', 'api'] })
      if (active.current) navigate(`/ordens-servico/${encodeURIComponent(order.id)}`)
    } catch {
      if (active.current) setError('Não foi possível criar a ordem. Tenta novamente.')
    } finally { if (active.current) setPending(false) }
  }

  return <WorkOrdersShell search={<TextField type="search" aria-label="Pesquisa global indisponível" placeholder="Pesquisar ordens, clientes e equipamentos..." disabled />}>
    <PageLayout className={styles.page} title="Nova ordem de serviço" description="Registe o serviço e defina o planeamento quando necessário." breadcrumbs={<Link className={`${styles.back} ${motion.directional}`} data-motion-direction="back" to="/ordens-servico"><span className={motion.arrow} aria-hidden="true">←</span><span>Voltar à lista de ordens</span></Link>}>
      {!service ? <Alert tone="warning" layout="detailed" title="Criação indisponível" message="A criação nesta origem de dados ainda não está disponível." /> :
        <Form title="Criar ordem" description={source === 'mock' ? 'Os clientes são fictícios e ficam apenas em memória; os locais disponíveis derivam dos exemplos.' : 'Selecione o cliente e o local do serviço.'} submitLabel="Criar ordem de serviço" loadingLabel="A criar ordem..." pending={pending} error={error} onSubmit={submit} layout="wide">
          {examples.isError && <Alert tone="danger" layout="detailed" title="Dados indisponíveis" message="Não foi possível carregar os exemplos de clientes e locais." action={{ label: 'Tentar novamente', onClick: () => { void examples.refetch() } }} />}
          {source === 'mock' && clientsQuery.isError && <Alert tone="danger" layout="detailed" title="Clientes indisponíveis" message="Não foi possível carregar os clientes." action={{ label: 'Tentar novamente', onClick: () => { void clientsQuery.refetch() } }} />}
          {source === 'api' && apiSites.isError && <Alert tone="danger" layout="detailed" title="Locais indisponíveis" message="Não foi possível carregar os locais." action={{ label: 'Tentar novamente', onClick: () => { void apiSites.refetch() } }} />}
          <div className={styles.columns}>
            <ContentPanel title="Dados da ordem" description="Informação essencial para identificar o serviço e o local da intervenção." className={styles.panel}>
              <div className={styles.fields}>
                {source === 'mock' && <FormField label="Referência" required>{props => <TextField {...props} name="code" disabled={pending} />}</FormField>}
                {source === 'api' && apiClientService ? <ApiClientLookup service={apiClientService} value={apiClient} disabled={pending} onChange={client => {
                  setApiClient(client)
                  setClientId(client?.id ?? null)
                  setSiteId(null)
                }} /> : <FormField label="Cliente" required>{props => <Select {...props} disabled={pending || clientsQuery.isPending || clientsQuery.isError} value={clientId} onChange={value => { setClientId(value); setSiteId(null) }} placeholder="Selecionar cliente" options={clients.map(client => ({ value: client.id, label: client.name }))} emptyLabel="Nenhum cliente disponível" />}</FormField>}
                <FormField label="Local de intervenção" required>{props => <Select {...props} disabled={pending || !clientId || (source === 'api' && (apiSites.isFetching || apiSites.isError))} value={siteId} onChange={setSiteId} placeholder="Selecionar local" options={sites.map(site => ({ value: site.id, label: site.name }))} />}</FormField>
                <FormField label="Tipo de serviço" required>{props => source === 'api' ? <Select {...props} disabled={pending} value={serviceType} onChange={setServiceType} placeholder="Selecionar tipo" options={[{ value: 'INSTALACAO', label: 'Instalação' }, { value: 'ASSISTENCIA_TECNICA', label: 'Assistência técnica' }, { value: 'MANUTENCAO', label: 'Manutenção' }, { value: 'OUTRO', label: 'Outro' }]} /> : <TextField {...props} name="serviceType" disabled={pending} />}</FormField>
                <FormField label="Prioridade" required>{props => <Select {...props} disabled={pending} value={priority} onChange={value => setPriority(value ?? 'NORMAL')} options={priorityOptions} />}</FormField>
                <div className={styles.full}><FormField label="Descrição do serviço" required>{props => <Textarea {...props} name="description" disabled={pending} />}</FormField></div>
                <div className={styles.full}><FormField label="Instruções" helperText="Opcional">{props => <Textarea {...props} name="instructions" disabled={pending} />}</FormField></div>
              </div>
              {clientId && ((source === 'api' && apiSites.isSuccess) || (source === 'mock' && examples.isSuccess)) && sites.length === 0 && <p role="status" className={styles.note}>Este cliente ainda não tem locais de intervenção disponíveis. Associa um local antes de criar a ordem.</p>}
              <p className={styles.initial}>A ordem será criada com o estado <strong>Nova</strong>.</p>
            </ContentPanel>
            <ContentPanel title="Planeamento e atribuição" description="Pode preencher estes dados agora ou mais tarde." className={styles.panel}>
              <FormField label="Data prevista" helperText="Opcional">{props => <TextField {...props} name="scheduledDate" type="date" disabled={pending} />}</FormField>
              <p className={styles.note}>Depois de criar a ordem, podes atribuir um técnico no detalhe.</p>
            </ContentPanel>
          </div>
        </Form>}
    </PageLayout>
  </WorkOrdersShell>
}
