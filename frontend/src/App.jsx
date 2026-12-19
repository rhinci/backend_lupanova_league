import { useEffect, useState } from 'react'
import { Alert, AppBar, Button, Container, Snackbar, Toolbar, Typography } from '@mui/material'
import { Link as RouterLink, Route, Routes } from 'react-router-dom'
import { getCsrf, getMe, logout } from './api'
import LoginDialog from './LoginDialog'
import TeamsPage from './TeamsPage'
import TeamPage from './TeamPage'

function App() {
  const [csrf, setCsrf] = useState(null)
  const [user, setUser] = useState(null)
  const [restoring, setRestoring] = useState(true)
  const [loginOpen, setLoginOpen] = useState(false)
  const [message, setMessage] = useState(null)

  // Спрашиваем сервер, кто мы: cookie уходит сама, токена на странице нет
  async function syncSession() {
    try {
      const me = await getMe()
      const data = await getCsrf()
      setUser(me)
      setCsrf(data.csrf_token)
      return true
    } catch {
      return false
    }
  }

  useEffect(() => {
    syncSession().finally(() => setRestoring(false))
  }, [])

  async function handleLoggedIn(newCsrf) {
    const me = await getMe()
    setCsrf(newCsrf)
    setUser(me)
  }

  function forgetSession() {
    setCsrf(null)
    setUser(null)
  }

  async function handleLogout() {
    try {
      await logout()
      forgetSession()
    } catch (err) {
      setMessage({ text: err.message, severity: 'error' })
    }
  }

  function handleAuthError(err) {
    if (err.status === 401 && user) {
      forgetSession()
      setMessage({ text: 'Сессия истекла, войдите снова', severity: 'warning' })
      setLoginOpen(true)
      return true
    }
    if (err.status === 403 && err.message.includes('CSRF')) {
      syncSession()
      setMessage({ text: 'Сессия обновилась, повторите действие', severity: 'warning' })
      return true
    }
    return false
  }

  const session = { csrf, user, notify: setMessage, handleAuthError }

  return (
    <>
      <AppBar position="static">
        <Toolbar>
          <Typography
            variant="h6"
            component={RouterLink}
            to="/"
            sx={{ flexGrow: 1, color: 'inherit', textDecoration: 'none' }}
          >
            Спортивная лига по хоббихорсингу
          </Typography>
          {!restoring &&
            (user ? (
              <>
                <Typography sx={{ mr: 2 }}>
                  {user.username} ({user.role})
                </Typography>
                <Button color="inherit" onClick={handleLogout}>
                  Выйти
                </Button>
              </>
            ) : (
              <Button color="inherit" onClick={() => setLoginOpen(true)}>
                Войти
              </Button>
            ))}
        </Toolbar>
      </AppBar>

      <Routes>
        <Route path="/" element={<TeamsPage session={session} />} />
        <Route path="/teams/:id" element={<TeamPage session={session} />} />
        <Route
          path="*"
          element={
            <Container maxWidth="md" sx={{ py: 4 }}>
              <Alert severity="warning">Страница не найдена</Alert>
            </Container>
          }
        />
      </Routes>

      <LoginDialog
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onLoggedIn={handleLoggedIn}
      />

      <Snackbar
        open={message !== null}
        autoHideDuration={4000}
        onClose={() => setMessage(null)}
      >
        <Alert severity={message?.severity ?? 'success'} onClose={() => setMessage(null)}>
          {message?.text}
        </Alert>
      </Snackbar>
    </>
  )
}

export default App