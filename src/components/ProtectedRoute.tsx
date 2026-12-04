import { useEffect, useState, type ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { api } from '../api/axios'
import { isAccessTokenExpired, useAuthStore } from '../store/authStore'

interface ProtectedRouteProps {
  children: ReactNode
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const accessToken = useAuthStore((state) => state.accessToken)
  const setAccessToken = useAuthStore((state) => state.setAccessToken)
  const logout = useAuthStore((state) => state.logout)
  const [isRestoring, setIsRestoring] = useState(
    () => Boolean(accessToken && isAccessTokenExpired(accessToken)),
  )

  useEffect(() => {
    if (!accessToken || !isAccessTokenExpired(accessToken)) return

    // После перезагрузки обновляем просроченный токен через cookie сервера.
    api.post<{ accessToken: string }>('/auth/refresh')
      .then(({ data }) => {
        if (!data.accessToken) throw new Error('Access token is missing')
        setAccessToken(data.accessToken)
      })
      .catch(() => logout())
      .finally(() => setIsRestoring(false))
  }, [accessToken, logout, setAccessToken])

  if (!accessToken) return <Navigate to="/login" replace />
  if (isAccessTokenExpired(accessToken)) {
    return isRestoring ? <p>Восстанавливаем сессию…</p> : <Navigate to="/login" replace />
  }
  return children
}