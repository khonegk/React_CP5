# CP5 — Session Management

A small React app that demonstrates login, saved tokens, access token refresh, protected content, and logout.

## Project structure

```text
src/
  api/axios.ts                  Axios client and token interceptors
  components/ProtectedRoute.tsx Protects the home page
  pages/
    LoginPage.tsx               Login form and /auth/login request
    HomePage.tsx                Example page after login
  store/authStore.ts            Zustand session state saved in localStorage
  App.tsx                       Login and protected routes
  main.tsx                      React entry point
```

## Run the project

1. Install packages with `npm install`.
2. Copy `.env.example` to `.env` and set `VITE_API_URL` to the backend URL.
3. Start the app with `npm run dev`.

The app is configured for the `jwt` backend and expects these endpoints:

- `POST /auth/login` accepts `{ "email": "...", "password": "..." }`, returns an `accessToken`, and sets the refresh token in an httpOnly cookie.
- `POST /auth/refresh` reads the refresh token from that cookie and returns a new `accessToken`.
- `POST /auth/logout` clears the refresh-token cookie.

The browser sends cookies with requests, so the backend must allow credentialed CORS from the Vite origin. Protected API requests receive `Authorization: Bearer <accessToken>`. When one returns `401`, the app refreshes the access token and retries that request once. If refresh fails, the saved access token is removed and the app opens `/login`.
