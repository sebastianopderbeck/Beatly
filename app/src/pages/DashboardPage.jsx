import { useState, useEffect } from 'react'
import {
  Box,
  Typography,
  Button,
  Tabs,
  Tab,
  Card,
  CardContent,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Menu,
  MenuItem,
  Avatar,
  Stack,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
} from '@mui/material'
import {
  Add,
  MoreVert,
  Visibility,
  VisibilityOff,
  CheckCircle,
  Cancel,
  Phone,
  Email,
  PlayArrow,
  Pause,
  Delete,
} from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import { usePreviewPlayer } from '../contexts/PreviewPlayerContext.jsx'
import { beatmakerApi } from '../services/api.js'

const STATUS_LABELS = {
  draft: { label: 'Borrador', color: 'default' },
  published: { label: 'Publicado', color: 'success' },
  sold_exclusive: { label: 'Vendido (exclusivo)', color: 'warning' },
  unpublished: { label: 'Despublicado', color: 'error' },
}

const RESERVATION_STATUS_LABELS = {
  pending: { label: 'Pendiente', color: 'warning' },
  contacted: { label: 'Contactado', color: 'info' },
  confirmed: { label: 'Confirmada', color: 'success' },
  cancelled: { label: 'Cancelada', color: 'error' },
}

// === Beats Tab ===
const BeatsTab = () => {
  const [beats, setBeats] = useState([])
  const [loading, setLoading] = useState(true)
  const [anchorEl, setAnchorEl] = useState(null)
  const [selectedBeat, setSelectedBeat] = useState(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deleteError, setDeleteError] = useState(null)
  const navigate = useNavigate()
  const { currentBeatId, status, progress, play, pause } = usePreviewPlayer()

  useEffect(() => {
    beatmakerApi
      .getMyBeats({})
      .then(setBeats)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const handleMenuOpen = (event, beat) => {
    setAnchorEl(event.currentTarget)
    setSelectedBeat(beat)
  }

  const handlePublish = async () => {
    try {
      await beatmakerApi.publishBeat(selectedBeat.id)
      setBeats((prev) =>
        prev.map((b) => (b.id === selectedBeat.id ? { ...b, status: 'published' } : b)),
      )
    } catch (err) {
      console.error(err)
    }
    setAnchorEl(null)
  }

  const handleUnpublish = async () => {
    try {
      await beatmakerApi.unpublishBeat(selectedBeat.id)
      setBeats((prev) =>
        prev.map((b) => (b.id === selectedBeat.id ? { ...b, status: 'unpublished' } : b)),
      )
    } catch (err) {
      console.error(err)
    }
    setAnchorEl(null)
  }

  const handleDeleteClick = () => {
    setAnchorEl(null)
    setDeleteError(null)
    setDeleteDialogOpen(true)
  }

  const handleDeleteConfirm = async () => {
    try {
      await beatmakerApi.deleteBeat(selectedBeat.id)
      setBeats((prev) => prev.filter((b) => b.id !== selectedBeat.id))
      setDeleteDialogOpen(false)
    } catch (err) {
      setDeleteError(err.message)
    }
  }

  if (loading) return <Typography color="text.secondary">Cargando beats...</Typography>

  if (!beats.length) {
    return (
      <Box sx={{ textAlign: 'center', py: 6 }}>
        <Typography color="text.secondary" gutterBottom>
          Aún no subiste ningún beat.
        </Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => navigate('/dashboard/upload')}>
          Subir tu primer beat
        </Button>
      </Box>
    )
  }
    console.log(beats)
  return (
    <>
      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Beat</TableCell>
              <TableCell>Categoría</TableCell>
              <TableCell>BPM</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="right">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {beats.map((beat) => {
              const statusInfo = STATUS_LABELS[beat.status] || STATUS_LABELS.draft
              return (
                <TableRow key={beat.id} hover>
                  <TableCell>
                    <Stack direction="row" spacing={2} alignItems="center">
                      <Box sx={{ position: 'relative', width: 48, height: 48, flexShrink: 0 }}>
                        <Box
                          component="img"
                          src={beat.cover_url || '/placeholder-cover.png'}
                          alt={beat.title}
                          sx={{
                            width: 48,
                            height: 48,
                            borderRadius: 1,
                            objectFit: 'cover',
                            filter:
                              currentBeatId === beat.id && status === 'playing'
                                ? 'brightness(0.5)'
                                : 'none',
                            transition: 'filter 0.2s',
                          }}
                        />
                        {beat.preview_url && (
                          <IconButton
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation()
                              currentBeatId === beat.id && status === 'playing'
                                ? pause()
                                : play(beat.id, beat.preview_url)
                            }}
                            sx={{
                              position: 'absolute',
                              top: '50%',
                              left: '50%',
                              transform: 'translate(-50%, -50%)',
                              bgcolor: 'rgba(0,0,0,0.5)',
                              color: 'white',
                              p: 0.5,
                              '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' },
                            }}
                          >
                            {currentBeatId === beat.id && status === 'loading' ? (
                              <Box
                                sx={{
                                  width: 16,
                                  height: 16,
                                  border: '2px solid white',
                                  borderTopColor: 'transparent',
                                  borderRadius: '50%',
                                  animation: 'spin 1s linear infinite',
                                  '@keyframes spin': { to: { transform: 'rotate(360deg)' } },
                                }}
                              />
                            ) : currentBeatId === beat.id && status === 'playing' ? (
                              <Pause fontSize="small" />
                            ) : (
                              <PlayArrow fontSize="small" />
                            )}
                          </IconButton>
                        )}
                        {currentBeatId === beat.id &&
                          (status === 'playing' || status === 'paused') && (
                            <Box
                              sx={{
                                position: 'absolute',
                                bottom: 0,
                                left: 0,
                                width: `${progress * 100}%`,
                                height: 3,
                                bgcolor: 'primary.main',
                                borderRadius: '0 0 4px 4px',
                                transition: 'width 0.3s linear',
                              }}
                            />
                          )}
                      </Box>
                      <Typography fontWeight={600}>{beat.title}</Typography>
                    </Stack>
                  </TableCell>
                  <TableCell>{beat.category_label}</TableCell>
                  <TableCell>{beat.bpm || '—'}</TableCell>
                  <TableCell>
                    <Chip label={statusInfo.label} color={statusInfo.color} size="small" />
                  </TableCell>
                  <TableCell align="right">
                    <IconButton onClick={(e) => handleMenuOpen(e, beat)}>
                      <MoreVert />
                    </IconButton>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </TableContainer>

      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
        {selectedBeat?.status === 'draft' && (
          <MenuItem onClick={handlePublish}>
            <Visibility sx={{ mr: 1 }} fontSize="small" /> Publicar
          </MenuItem>
        )}
        {selectedBeat?.status === 'published' && (
          <MenuItem onClick={handleUnpublish}>
            <VisibilityOff sx={{ mr: 1 }} fontSize="small" /> Despublicar
          </MenuItem>
        )}
        {selectedBeat?.status === 'unpublished' && (
          <MenuItem onClick={handlePublish}>
            <Visibility sx={{ mr: 1 }} fontSize="small" /> Volver a publicar
          </MenuItem>
        )}
        {(selectedBeat?.status === 'draft' || selectedBeat?.status === 'unpublished') && (
          <MenuItem onClick={handleDeleteClick} sx={{ color: 'error.main' }}>
            <Delete sx={{ mr: 1 }} fontSize="small" /> Eliminar
          </MenuItem>
        )}
      </Menu>

      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Eliminar beat</DialogTitle>
        <DialogContent>
          <DialogContentText>
            ¿Estás seguro de que querés eliminar &quot;{selectedBeat?.title}&quot;? Esta acción no
            se puede deshacer.
          </DialogContentText>
          {deleteError && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {deleteError}
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancelar</Button>
          <Button onClick={handleDeleteConfirm} color="error" variant="contained">
            Eliminar
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}

// === Reservations Tab ===
const ReservationsTab = () => {
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusError, setStatusError] = useState(null)

  useEffect(() => {
    beatmakerApi
      .getMyReservations({})
      .then(setReservations)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const handleStatusChange = async (id, newStatus) => {
    setStatusError(null)
    try {
      const updated = await beatmakerApi.updateReservationStatus(id, { status: newStatus })
      setReservations((prev) => prev.map((r) => (r.id === id ? { ...r, ...updated } : r)))
    } catch (err) {
      setStatusError(err.message)
    }
  }

  if (loading) return <Typography color="text.secondary">Cargando reservas...</Typography>

  if (!reservations.length) {
    return (
      <Box sx={{ textAlign: 'center', py: 6 }}>
        <Typography color="text.secondary">
          Aún no recibiste reservas. Publicá beats para empezar a recibir.
        </Typography>
      </Box>
    )
  }

  return (
    <>
      {statusError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {statusError}
        </Alert>
      )}
      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Beat</TableCell>
              <TableCell>Licencia</TableCell>
              <TableCell>Precio</TableCell>
              <TableCell>Buyer</TableCell>
              <TableCell>Canal</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="right">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {reservations.map((res) => {
              const statusInfo =
                RESERVATION_STATUS_LABELS[res.status] || RESERVATION_STATUS_LABELS.pending
              return (
                <TableRow key={res.id} hover>
                  <TableCell>
                    <Stack direction="row" spacing={2} alignItems="center">
                      <Avatar
                        src={res.beat_cover_url}
                        variant="rounded"
                        sx={{ width: 40, height: 40 }}
                      />
                      <Typography fontWeight={500}>{res.beat_title}</Typography>
                    </Stack>
                  </TableCell>
                  <TableCell sx={{ textTransform: 'capitalize' }}>
                    {res.license_type_snapshot}
                  </TableCell>
                  <TableCell>
                    ${parseFloat(res.price_snapshot).toLocaleString('es-AR')}{' '}
                    {res.currency_snapshot}
                  </TableCell>
                  <TableCell>{res.buyer_name}</TableCell>
                  <TableCell>
                    {res.buyer_contact_channel === 'whatsapp' ? (
                      <IconButton
                        size="small"
                        component="a"
                        href={`https://wa.me/${res.buyer_contact_value.replace('+', '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        color="success"
                      >
                        <Phone fontSize="small" />
                      </IconButton>
                    ) : (
                      <IconButton
                        size="small"
                        component="a"
                        href={`mailto:${res.buyer_contact_value}`}
                        color="primary"
                      >
                        <Email fontSize="small" />
                      </IconButton>
                    )}
                  </TableCell>
                  <TableCell>
                    <Chip label={statusInfo.label} color={statusInfo.color} size="small" />
                  </TableCell>
                  <TableCell align="right">
                    {res.status === 'pending' && (
                      <Button
                        size="small"
                        onClick={() => handleStatusChange(res.id, 'contacted')}
                      >
                        Contactado
                      </Button>
                    )}
                    {res.status === 'contacted' && (
                      <Stack direction="row" spacing={1}>
                        <IconButton
                          size="small"
                          color="success"
                          onClick={() => handleStatusChange(res.id, 'confirmed')}
                        >
                          <CheckCircle />
                        </IconButton>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleStatusChange(res.id, 'cancelled')}
                        >
                          <Cancel />
                        </IconButton>
                      </Stack>
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </>
  )
}

// === Main Dashboard ===
const DashboardPage = () => {
  const [tab, setTab] = useState(0)
  const { user } = useAuth()
  const navigate = useNavigate()

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', mb: 3, mt: 3 }}>
          <Tabs value={tab} onChange={(_, v) => setTab(v)}>
              <Tab label="Mis beats" />
              <Tab label="Reservas" />
          </Tabs>
          <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => navigate('/dashboard/upload')}
        >
          Subir beat
        </Button>
      </Box>



      {tab === 0 && <BeatsTab />}
      {tab === 1 && <ReservationsTab />}
    </Box>
  )
}

export default DashboardPage
