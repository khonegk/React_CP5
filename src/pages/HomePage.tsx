import { useNavigate } from 'react-router-dom'
import { api } from '../api/axios'
import { useAuthStore } from '../store/authStore'

export function HomePage() {
  const navigate = useNavigate()
  const logout = useAuthStore((state) => state.logout)

  function handleLogout() {
    // Завершаем серверную сессию, чтобы backend удалил refresh-cookie.
    void api.post('/auth/logout').catch(() => undefined)
    // Сразу очищаем access-токен и возвращаемся на страницу входа.
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <main>
      <section>
        <p>Активная сессия</p>
        <h1>Вы вошли в систему</h1>
        <p>Ваша защищенная страница доступна, пока ваш сеанс активен.</p>
        <button type="button" onClick={handleLogout}>Выйти</button>
      </section>
    </main>
  )
}