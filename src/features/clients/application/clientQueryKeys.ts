export type ClientDataSource = 'api' | 'mock'

export const clientQueryKeys = {
  search: (search: string, page: number, size: number) => ['clients', 'api', 'search', search, page, size] as const,
  list: (source: ClientDataSource, mockVersion: number) => ['clients', source, source === 'mock' ? mockVersion : null] as const,
  detail: (source: ClientDataSource, mockVersion: number, id: string) => ['clients', source, source === 'mock' ? mockVersion : null, 'detail', id] as const,
}
