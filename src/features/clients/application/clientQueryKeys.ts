export type ClientDataSource = 'api' | 'mock'

export const clientQueryKeys = {
  list: (source: ClientDataSource, mockVersion: number) => ['clients', source, source === 'mock' ? mockVersion : null] as const,
  detail: (source: ClientDataSource, mockVersion: number, id: string) => ['clients', source, source === 'mock' ? mockVersion : null, 'detail', id] as const,
}
