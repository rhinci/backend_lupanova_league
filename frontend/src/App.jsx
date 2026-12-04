import { useEffect, useState } from 'react'
import {
  Alert,
  AppBar,
  Box,
  Button,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Paper,
  Snackbar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Toolbar,
  Typography,
} from '@mui/material'
import { createTeam, deleteTeam, getMe, getTeams } from './api'
import LoginDialog from './LoginDialog'
import TeamDialog from './TeamDialog'

function App() {
  const [teams, setTeams] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [refresh, setRefresh] = useState(0)

  const [token, setToken] = useState(null)
  const [user, setUser] = useState(null)
  const [loginOpen, setLoginOpen] = useState(false)
  const [teamDialogOpen, setTeamDialogOpen] = useState(false)
  const [teamToDelete, setTeamToDelete] = useState(null)
  const [message, setMessage] = useState(null)

  useEffect(() => {
    let cancelled = false

    getTeams()
      .then((data) => {
        if (!cancelled) {
          setTeams(data)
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
  }, [refresh])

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

  async function handleCreateTeam(values) {
    const created = await createTeam(values, token)
    setMessage({ text: `Команда создана, id ${created.id}`, severity: 'success' })
    setRefresh((n) => n + 1)
  }

  async function handleConfirmDelete() {
    const team = teamToDelete
    setTeamToDelete(null)
    try {
      await deleteTeam(team.id, token)
      setMessage({ text: `Команда «${team.name}» удалена`, severity: 'success' })
    } catch (err) {
      if (!handleAuthError(err)) {
        setMessage({ text: err.message, severity: 'error' })
      }
    }
    setRefresh((n) => n + 1)
  }

  function canDelete(team) {
    return user && (user.role === 'admin' || team.ownerId === user.id)
  }

  return (
    <>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component="h1" sx={{ flexGrow: 1 }}>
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

      <Container maxWidth="md" sx={{ py: 4 }}>
        {user && (
          <Box sx={{ mb: 2 }}>
            <Button variant="contained" onClick={() => setTeamDialogOpen(true)}>
              Добавить команду
            </Button>
          </Box>
        )}

        {loading && <CircularProgress />}

        {error && <Alert severity="error">{error}</Alert>}

        {!loading && !error && teams.length === 0 && (
          <Alert severity="info">Команд пока нет</Alert>
        )}

        {teams.length > 0 && (
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>ID</TableCell>
                  <TableCell>Название</TableCell>
                  <TableCell>Город</TableCell>
                  <TableCell align="right">Макс. игроков</TableCell>
                  {user && <TableCell align="right">Действия</TableCell>}
                </TableRow>
              </TableHead>
              <TableBody>
                {teams.map((team) => (
                  <TableRow key={team.id}>
                    <TableCell>{team.id}</TableCell>
                    <TableCell>{team.name}</TableCell>
                    <TableCell>{team.city}</TableCell>
                    <TableCell align="right">{team.maxPlayers}</TableCell>
                    {user && (
                      <TableCell align="right">
                        {canDelete(team) && (
                          <Button
                            size="small"
                            color="error"
                            onClick={() => setTeamToDelete(team)}
                          >
                            Удалить
                          </Button>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Container>

      <LoginDialog
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onLoggedIn={handleLoggedIn}
      />

      <TeamDialog
        open={teamDialogOpen}
        onClose={() => setTeamDialogOpen(false)}
        onSave={handleCreateTeam}
      />

      <Dialog open={teamToDelete !== null} onClose={() => setTeamToDelete(null)}>
        <DialogTitle>Удалить команду?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Команда «{teamToDelete?.name}» и все её игроки будут удалены без возможности
            восстановления.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTeamToDelete(null)}>Отмена</Button>
          <Button color="error" variant="contained" onClick={handleConfirmDelete}>
            Удалить
          </Button>
        </DialogActions>
      </Dialog>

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