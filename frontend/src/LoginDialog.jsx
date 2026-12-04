import { useState } from 'react'
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
} from '@mui/material'
import { login, register } from './api'

function LoginDialog({ open, onClose, onLoggedIn }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  async function submit(mode) {
    setBusy(true)
    setError(null)
    try {
      if (mode === 'register') {
        await register(username, password)
      }
      const token = await login(username, password)
      await onLoggedIn(token)
      setPassword('')
      onClose()
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    submit('login')
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleSubmit}>
        <DialogTitle>Вход</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {error && <Alert severity="error">{error.message}</Alert>}
            <TextField
              label="Логин"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              error={error?.field === 'username'}
              autoFocus
              fullWidth
            />
            <TextField
              label="Пароль"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={error?.field === 'password'}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button type="button" onClick={() => submit('register')} disabled={busy}>
            Зарегистрироваться
          </Button>
          <Button type="submit" variant="contained" disabled={busy}>
            Войти
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

export default LoginDialog