import axios, { type InternalAxiosRequestConfig } from 'axios'
import { useAuthStore } from '../store/authStore'

declare module 'axios' {
  // Флаг не даёт повторно обновлять токен для одного и того же запроса.
  export interface InternalAxiosRequestConfig {
    _retry?: boolean
  }
}

export const api = axios.create({
  // Адрес сервера можно менять через .env без правок исходного кода.
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
  // Refresh-токен хранится в httpOnly cookie на backend.
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  // Берём актуальный токен прямо из Zustand перед каждым запросом.
  const accessToken = useAuthStore.getState().accessToken

  // Заголовок нужен для запросов, требующих авторизации.
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`
  return config
})

let refreshRequest: Promise<string> | null = null

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error)) return Promise.reject(error)

    const originalRequest = error.config
    // Ошибка неверных данных входа не должна запускать обновление сессии.
    const isLoginRequest = originalRequest?.url?.includes('/auth/login')
    if (error.response?.status !== 401 || !originalRequest || isLoginRequest) {
      return Promise.reject(error)
    }

    if (originalRequest._retry) {
      useAuthStore.getState().logout()
      window.location.assign('/login')
      return Promise.reject(error)
    }

    originalRequest._retry = true

    try {
      // Несколько одновременных 401 используют один запрос обновления.
      if (!refreshRequest) {
        // Используем axios напрямую, чтобы refresh не перехватил сам себя.
        refreshRequest = axios
          .post<{ accessToken: string }>(`${api.defaults.baseURL}/auth/refresh`, {}, { withCredentials: true })
          .then(({ data }) => {
            if (!data.accessToken) throw new Error('Access token is missing')
            // Браузер сам сохраняет обновлённую httpOnly cookie из ответа.
            useAuthStore.getState().setAccessToken(data.accessToken)
            return data.accessToken
          })
          .finally(() => { refreshRequest = null })
      }

      const accessToken = await refreshRequest
      // Повторяем исходный запрос уже с новым access-токеном.
      originalRequest.headers.Authorization = `Bearer ${accessToken}`
      return api(originalRequest)
    } catch (refreshError) {
      // При недействительном refresh-токене завершаем сессию и возвращаемся ко входу.
      useAuthStore.getState().logout()
      window.location.assign('/login')
      return Promise.reject(refreshError)
    }
  }
)