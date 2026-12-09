import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { WorkOrderServices } from '../../../../../app/work-orders/providers/workOrderServiceContext'
import { clientQueryKeys } from '../../../../clients/application/clientQueryKeys'
import type { Client } from '../../../../clients/domain/client'
import { FormField } from '../../../../../shared/ui/FormField'
import { Pagination } from '../../../../../shared/ui/Pagination'
import { Select } from '../../../../../shared/ui/Select'
import { TextField } from '../../../../../shared/ui/TextField'
import styles from './CreateWorkOrderPage.module.css'

const PAGE_SIZE = 20

export function ApiClientLookup({ service, value, disabled, onChange }: {
  service: NonNullable<WorkOrderServices['apiClientService']>
  value: Client | null
  disabled: boolean
  onChange: (client: Client | null) => void
}) {
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const term = query.trim()
  const waiting = search !== term
  useEffect(() => {
    const timer = setTimeout(() => setSearch(term), 250)
    return () => clearTimeout(timer)
  }, [term])
  const result = useQuery({
    queryKey: clientQueryKeys.search(search, page, PAGE_SIZE),
    queryFn: ({ signal }) => service.search(search, page, PAGE_SIZE, signal),
    enabled: !waiting,
    retry: false,
  })
  const data = waiting ? undefined : result.data
  const items = data?.items ?? []
  const loading = waiting || result.isFetching
  return <div className={styles.clientLookup}>
    <FormField label="Pesquisar clientes">
      {props => <TextField {...props} type="search" value={query} disabled={disabled} placeholder="Nome ou NIF"
        onChange={event => {
          if (event.target.value.trim() !== term) setPage(0)
          setQuery(event.target.value)
        }} />}
    </FormField>
    <FormField label="Cliente" required>
      {props => <Select {...props} value={value?.id ?? null} selectedLabel={value?.name} clearable
        onChange={id => onChange(items.find(client => client.id === id) ?? null)}
        options={items.map(client => ({ value: client.id, label: client.name, description: client.taxNumber }))}
        disabled={disabled} loading={loading} loadingLabel="A pesquisar clientes"
        placeholder="Selecionar cliente" emptyLabel="Nenhum cliente encontrado"
        loadError={!waiting && result.isError ? 'Não foi possível pesquisar clientes.' : undefined}
        onRetry={() => { void result.refetch() }} />}
    </FormField>
    {data && (data.totalItems > PAGE_SIZE || page > 0) &&
      <Pagination aria-label="Paginação de clientes" page={Math.min(page + 1, Math.max(1, Math.ceil(data.totalItems / PAGE_SIZE)))}
        pageSize={PAGE_SIZE} total={data.totalItems} disabled={disabled || loading}
        onPageChange={next => setPage(next - 1)} />}
  </div>
}
