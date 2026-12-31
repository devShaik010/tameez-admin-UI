import { API_URL, clearToken, getToken, request, setToken } from "@/lib/api"

export const hasSession = () => Boolean(getToken())

export async function authenticate(email: string, password: string) {
  const result = await request<{ access_token: string }>(`${API_URL}/auth/login`, {
    method: "POST", body: JSON.stringify({ email, password }),
  })
  setToken(result.access_token)
}

export function signOut() {
  clearToken()
}
