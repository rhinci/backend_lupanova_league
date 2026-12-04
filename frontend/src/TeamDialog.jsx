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

function TeamDialog({ open, onClose, onSave }) {
  const [name, setName] = useState('')
  const [city, setCity] = useState('')
  const [maxPlayers, setMaxPlayers] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await onSave({
        name,
        city,
        maxPlayers: maxPlayers === '' ? null : Number(maxPlayers),
      })
      setName('')
      setCity('')
      setMaxPlayers('')
      onClose()
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleSubmit}>
        <DialogTitle>Новая команда</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {error && <Alert severity="error">{error.message}</Alert>}
            <TextField
              label="Название"
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={error?.field === 'name'}
              autoFocus
              fullWidth
            />
            <TextField
              label="Город"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              error={error?.field === 'city'}
              fullWidth
            />
            <TextField
              label="Максимум игроков"
              type="number"
              value={maxPlayers}
              onChange={(e) => setMaxPlayers(e.target.value)}
              error={error?.field === 'maxPlayers'}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button type="button" onClick={onClose} disabled={busy}>
            Отмена
          </Button>
          <Button type="submit" variant="contained" disabled={busy}>
            Создать
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

export default TeamDialog