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

function TeamDialog({ open, onClose, onSave, team }) {
  const editing = team !== null && team !== undefined

  const [name, setName] = useState(team?.name ?? '')
  const [city, setCity] = useState(team?.city ?? '')
  const [maxPlayers, setMaxPlayers] = useState(
    team?.maxPlayers !== undefined ? String(team.maxPlayers) : '',
  )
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
        <DialogTitle>{editing ? 'Редактирование команды' : 'Новая команда'}</DialogTitle>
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
            {editing ? 'Сохранить' : 'Создать'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

export default TeamDialog