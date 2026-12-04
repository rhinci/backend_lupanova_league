import { useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { createPlayer, getPlayers, getTeam } from './api'

function formatDate(value) {
  if (!value) return ''
  const [year, month, day] = value.split('-')
  return `${day}.${month}.${year}`
}

function PlayerForm({ onSubmit }) {
  const [fullName, setFullName] = useState('')
  const [number, setNumber] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [horseName, setHorseName] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await onSubmit({
        fullName,
        number: number === '' ? null : Number(number),
        birthDate: birthDate === '' ? null : birthDate,
        horseName: horseName.trim() === '' ? null : horseName,
      })
      setFullName('')
      setNumber('')
      setBirthDate('')
      setHorseName('')
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Paper sx={{ p: 2, mt: 3 }}>
      <Typography variant="h6" gutterBottom>
        Добавить игрока
      </Typography>
      <Box component="form" onSubmit={handleSubmit}>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error.message}</Alert>}
          <TextField
            label="ФИО"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            error={error?.field === 'fullName'}
            fullWidth
          />
          <TextField
            label="Номер"
            type="number"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            error={error?.field === 'number'}
            fullWidth
          />
          <TextField
            label="Дата рождения"
            type="date"
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
            error={error?.field === 'birthDate'}
            slotProps={{ inputLabel: { shrink: true } }}
            fullWidth
          />
          <TextField
            label="Кличка лошади (необязательно)"
            value={horseName}
            onChange={(e) => setHorseName(e.target.value)}
            error={error?.field === 'horseName'}
            fullWidth
          />
          <Box>
            <Button type="submit" variant="contained" disabled={busy}>
              Добавить
            </Button>
          </Box>
        </Stack>
      </Box>
    </Paper>
  )
}

function TeamPage({ session }) {
  const { id } = useParams()
  const { token, user, notify, handleAuthError } = session

  const [team, setTeam] = useState(null)
  const [players, setPlayers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let cancelled = false

    Promise.all([getTeam(id), getPlayers(id)])
      .then(([teamData, playersData]) => {
        if (!cancelled) {
          setTeam(teamData)
          setPlayers(playersData)
          setError(null)
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [id, refresh])

  async function handleAddPlayer(values) {
    try {
      await createPlayer(id, values, token)
      notify({ text: 'Игрок добавлен', severity: 'success' })
      setRefresh((n) => n + 1)
    } catch (err) {
      handleAuthError(err)
      if (err.status === 404) {
        setRefresh((n) => n + 1)
      }
      throw err
    }
  }

  const canModify = user && team && (user.role === 'admin' || team.ownerId === user.id)

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Button component={RouterLink} to="/" sx={{ mb: 2 }}>
        ← К списку команд
      </Button>

      {loading && <CircularProgress />}

      {error && <Alert severity="error">{error}</Alert>}

      {team && (
        <>
          <Typography variant="h4" component="h1">
            {team.name}
          </Typography>
          <Typography color="text.secondary" gutterBottom>
            {`${team.city}. Игроков: ${players.length} из ${team.maxPlayers}`}
          </Typography>

          {players.length === 0 ? (
            <Alert severity="info">В команде пока нет игроков</Alert>
          ) : (
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Номер</TableCell>
                    <TableCell>ФИО</TableCell>
                    <TableCell>Дата рождения</TableCell>
                    <TableCell>Лошадь</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {players.map((player) => (
                    <TableRow key={player.id}>
                      <TableCell>{player.number}</TableCell>
                      <TableCell>{player.fullName}</TableCell>
                      <TableCell>{formatDate(player.birthDate)}</TableCell>
                      <TableCell>{player.horseName ?? '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          {canModify && <PlayerForm onSubmit={handleAddPlayer} />}
        </>
      )}
    </Container>
  )
}

export default TeamPage