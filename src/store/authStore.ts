import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface AuthState {
  accessToken: string | null
  setAccessToken: (accessToken: string) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      setAccessToken: (accessToken) => set({ accessToken }),
      logout: () => set({ accessToken: null }),
    }),
    {
      // Zustand сохраняет состояние сессии в localStorage под этим ключом.
      name: 'cp5-session',
    },
  ),
)

export function isAccessTokenExpired(token: string): boolean {
  try {
    // JWT состоит из трёх частей, полезная нагрузка находится во второй.
    const encodedPayload = token.split('.')[1]
    if (!encodedPayload) return false
    const base64 = encodedPayload.replace(/-/g, '+').replace(/_/g, '/')
    const payload = JSON.parse(atob(base64)) as { exp?: number }
    // Если exp отсутствует, срок токена нельзя проверить на клиенте.
    return typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now()
  } catch {
    // Opaque tokens are checked by the server when a protected request is made.
    return false
  }
}