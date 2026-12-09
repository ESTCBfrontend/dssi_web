import { useCallback, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { WorkOrderMockScenario } from '../../../features/work-orders/infrastructure/mock/scenarios/workOrderScenarios'
import { useDataSource } from '../../data-source/dataSourceContext'
import { WorkOrderServiceContext } from './workOrderServiceContext'
import type { WorkOrderServices } from './workOrderServiceContext'
import { createLazyMockWorkOrderService } from '../services/createLazyMockWorkOrderService'
import { apiLogin, ApiWorkOrderService } from '../../../features/work-orders/infrastructure/api/ApiWorkOrderService'
import { ApiClientService } from '../../../features/clients/infrastructure/api/ApiClientService'
import { MockClientService } from '../../../features/clients/infrastructure/mock/MockClientService'
import { loadClientExamples } from '../../../features/clients/infrastructure/mock/loadClientExamples'
import type { ClientDetails } from '../../../features/clients/domain/client'
import type { ClientService } from '../../../features/clients/application/clientService'
import type { WorkOrder } from '../../../features/work-orders/domain/workOrder'

type MockServices = {
  instance: ReturnType<typeof createLazyMockWorkOrderService>
  clientService: MockClientService
}

function clientSeedsFromOrders(orders: readonly WorkOrder[]): ClientDetails[] {
  const clients = new Map(loadClientExamples().map(client => [client.id, client]))
  for (const order of orders) {
    const client = clients.get(order.client.id) ?? { ...order.client, internalCode: order.client.id, active: true, contacts: [], sites: [] }
    if (!client.sites.some(site => site.id === order.site.id)) client.sites.push({ ...order.site })
    clients.set(client.id, client)
  }
  return Array.from(clients.values())
}

function createMockServices(scenario: WorkOrderMockScenario): MockServices {
  const instance = createLazyMockWorkOrderService(scenario)
  const clientService = new MockClientService(() => clientSeedsFromOrders(instance.controls.listExamples()))
  return { instance, clientService }
}

export function WorkOrderServiceProvider({ children }: { children: ReactNode }) {
  const { source, canSelect } = useDataSource()
  const [token, setToken] = useState<string | null>(null)
  const logout = useCallback(() => setToken(null), [])
  const login = useCallback(async (email: string, password: string) => { setToken(await apiLogin(email, password)) }, [])
  const clearUnauthorizedSession = useCallback((requestToken: string) => {
    setToken(current => current === requestToken ? null : current)
  }, [])
  const loginWithPreviewAccount = useCallback(async (id: string) => {
    if (source !== 'api' || !canSelect) throw new Error('Contas de teste indisponíveis.')
    const response = await fetch('/api/debug-test-accounts', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }), cache: 'no-store',
    })
    if (!response.ok) throw new Error('Não foi possível iniciar sessão.')
    const result: { accessToken?: unknown } = await response.json()
    if (typeof result.accessToken !== 'string' || result.accessToken.length === 0) throw new Error('Resposta de autenticação inválida.')
    setToken(result.accessToken)
  }, [source, canSelect])
  const apiService = useMemo(() => token ? new ApiWorkOrderService(token, () => clearUnauthorizedSession(token)) : null, [token, clearUnauthorizedSession])
  const apiClientService = useMemo(() => token ? new ApiClientService(token, () => clearUnauthorizedSession(token)) : null, [token, clearUnauthorizedSession])
  const [mock, setMock] = useState<{ scenario: WorkOrderMockScenario; version: number } & MockServices>(() => ({
    scenario: 'normal',
    version: 0,
    ...createMockServices('normal'),
  }))

  const service = source === 'mock' ? mock.instance.service : apiService
  const clientService: ClientService | null = source === 'mock' ? mock.clientService : apiClientService
  const mockExamples = source === 'mock' ? mock.instance.controls.listExamples : null
  const mockControls = source === 'mock' && canSelect ? mock.instance.controls : null
  const interventionControls = source === 'mock' && canSelect ? mock.instance.interventions : null
  const interventionService = source === 'mock' ? mock.instance.interventionService : null
  const subscribeToInterventions = source === 'mock' ? mock.instance.subscribeToInterventions : null
  const subscribeToWorkOrders = source === 'mock' ? mock.instance.subscribe : null
  const activityService = source === 'mock' ? mock.instance.activityService : null
  const subscribeToActivity = source === 'mock' ? mock.instance.subscribeToActivity : null
  const status: WorkOrderServices['status'] = service ? 'ready' : 'unavailable'

  const selectMockScenario = useCallback((scenario: WorkOrderMockScenario) => {
    if (source !== 'mock' || !canSelect) {
      throw new Error('A seleção de cenários mock não está disponível.')
    }
    setMock(current => current.scenario === scenario ? current : {
      scenario,
      version: current.version + 1,
      ...createMockServices(scenario),
    })
  }, [source, canSelect])

  const value = useMemo(
    () => ({ service, apiService: source === 'api' ? apiService : null, clientService, apiClientService: source === 'api' ? apiClientService : null, login, loginWithPreviewAccount, logout, mockExamples, status, mockScenario: mock.scenario, mockVersion: mock.version, mockControls, interventionControls, interventionService, subscribeToInterventions, subscribeToWorkOrders, activityService, subscribeToActivity, selectMockScenario }),
    [source, apiService, clientService, apiClientService, login, loginWithPreviewAccount, logout, service, mockExamples, status, mock.scenario, mock.version, mockControls, interventionControls, interventionService, subscribeToInterventions, subscribeToWorkOrders, activityService, subscribeToActivity, selectMockScenario],
  )

  return <WorkOrderServiceContext.Provider value={value}>{children}</WorkOrderServiceContext.Provider>
}
