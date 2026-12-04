import { useState } from 'react'
import { Alert, AppBar, Button, Container, Snackbar, Toolbar, Typography } from '@mui/material'
import { Link as RouterLink, Route, Routes } from 'react-router-dom'
import { getMe } from './api'
import LoginDialog from './LoginDialog'
import TeamsPage from './TeamsPage'
import TeamPage from './TeamPage'

function App() {
  const [token, setToken] = useState(null)
  const [user, setUser] = useState(null)
  const [loginOpen, setLoginOpen] = useState(false)
  const [message, setMessage] = useState(null)

  async function handleLoggedIn(newToken) {
    const me = await getMe(newToken)
    setToken(newToken)
    setUser(me)
  }

  function handleLogout() {
    setToken(null)
    setUser(null)
  }

  function handleAuthError(err) {
    if (err.status !== 401 || !token) return false
    handleLogout()
    setMessage({ text: 'Сессия истекла, войдите снова', severity: 'warning' })
    setLoginOpen(true)
    return true
  }

  const session = { token, user, notify: setMessage, handleAuthError }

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
            Спортивная лига
          </Typography>
          {user ? (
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
          )}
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