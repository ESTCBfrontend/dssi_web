export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message?: string) {
    super(message || `Pedido falhou (HTTP ${status}).`)
    this.name = 'ApiError'
    this.status = status
  }

  static async fromResponse(response: Response): Promise<ApiError> {
    let message: string | undefined
    try {
      const body: unknown = await response.clone().json()
      if (body && typeof body === 'object' && !Array.isArray(body)) {
        const problem = body as Record<string, unknown>
        if (typeof problem.detail === 'string' && problem.detail.trim()) message = problem.detail.trim()
        else if (typeof problem.title === 'string' && problem.title.trim()) message = problem.title.trim()
      }
    } catch {
      // Respostas sem Problem Details mantêm a mensagem HTTP genérica.
    }
    return new ApiError(response.status, message)
  }
}
