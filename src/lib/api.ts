export const API_URL = (import.meta.env.VITE_API_BASE_URL || "/api/v1").replace(
  /\/$/,
  ""
)
const tokenKey = "tameez-admin-token"
export const getToken = () => sessionStorage.getItem(tokenKey)
export const setToken = (value: string) => sessionStorage.setItem(tokenKey, value)
export const clearToken = () => sessionStorage.removeItem(tokenKey)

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
        ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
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
    if (response.status === 401 && !url.endsWith("/auth/login")) {
      clearToken()
      window.dispatchEvent(new Event("tameez-auth-expired"))
    }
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
