import { useState, type FormEvent } from 'react'
import axios from 'axios'
import { Navigate, useNavigate } from 'react-router-dom'
import { api } from '../api/axios'
import { isAccessTokenExpired, useAuthStore } from '../store/authStore'

interface LoginResponse {
  accessToken: string
}

export function LoginPage() {
  // Уже сохранённая сессия отправляет пользователя на защищённую страницу.
  const navigate = useNavigate()
  const accessToken = useAuthStore((state) => state.accessToken)
  const setAccessToken = useAuthStore((state) => state.setAccessToken)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  if (accessToken && !isAccessTokenExpired(accessToken)) {
    return <Navigate to="/" replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Отменяем обычную отправку формы и показываем состояние загрузки.
    event.preventDefault()
    setErrorMessage('')
    setIsLoading(true)

    try {
      // Сервер возвращает access-токен, а refresh-токен устанавливает cookie.
      const { data } = await api.post<LoginResponse>('/auth/login', { email, password })
      if (!data.accessToken) {
        setErrorMessage('Сервер не вернул access-токен.')
        return
      }
      // Access-токен сохраняется в Zustand, refresh-токен защищён cookie.
      setAccessToken(data.accessToken)
      navigate('/', { replace: true })
    } catch (error) {
      // Показываем сообщение сервера или понятный текст при сетевой ошибке.
      setErrorMessage(
        axios.isAxiosError(error)
          ? error.response?.data?.error || error.response?.data?.message || 'Не удалось войти в систему. Проверьте свои данные и попробуйте снова.'
          : error instanceof Error
            ? error.message
            : 'Could not sign in. Please try again.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main>
      <section aria-labelledby="login-title">
        <h1 id="login-title">Здравствуйте</h1>
        <p>Войдите, чтобы продолжить работу с вашей учетной записью.</p>
        <form onSubmit={handleSubmit}>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="username"
            placeholder="name@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <label htmlFor="password">Пароль</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          {errorMessage && <p role="alert">{errorMessage}</p>}
          <button type="submit" disabled={isLoading}>
            {isLoading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </section>
    </main>
  )
}
