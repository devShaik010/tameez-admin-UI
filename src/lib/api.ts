export const API_URL = (import.meta.env.VITE_API_BASE_URL || "/api/v1").replace(
  /\/$/,
  ""
)

export class ApiError extends Error {
  statusCode: number
  constructor(statusCode: number, message: string) {
    super(message)
    this.statusCode = statusCode
  }
}

export async function request<T>(
  url: string,
  init: RequestInit = {}
): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...init.headers,
      },
    })
  } catch {
    throw new ApiError(
      0,
      "Cannot reach the API. Start the backend and try again."
    )
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => null)
    throw new ApiError(
      response.status,
      typeof payload?.detail === "string"
        ? payload.detail
        : "The request could not be completed."
    )
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}
