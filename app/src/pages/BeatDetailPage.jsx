import { useState, useEffect } from 'react'
import {
  Box,
  Typography,
  Chip,
  Button,
  Card,
  CardContent,
  Grid,
  IconButton,
  LinearProgress,
  Skeleton,
  Stack,
} from '@mui/material'
import { PlayArrow, Pause, Star, ShoppingCart } from '@mui/icons-material'
import { useParams, useNavigate } from 'react-router-dom'
import { publicApi } from '../services/api.js'
import { usePreviewPlayer } from '../contexts/PreviewPlayerContext.jsx'
import ReservationModal from '../components/ReservationModal/index.jsx'

const BeatDetailPage = () => {
  const { beatmakerSlug, beatSlug } = useParams()
  const navigate = useNavigate()
  const [beat, setBeat] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reservationOpen, setReservationOpen] = useState(false)
  const [selectedLicense, setSelectedLicense] = useState(null)

  const { currentBeatId, status, progress, play, pause } = usePreviewPlayer()
  const isPlaying = currentBeatId === beat?.id && status === 'playing'
  const isPaused = currentBeatId === beat?.id && status === 'paused'
  const isLoading = currentBeatId === beat?.id && status === 'loading'

  useEffect(() => {
    const fetchBeat = async () => {
      try {
        const data = await publicApi.getBeatDetail(beatmakerSlug, beatSlug)
        setBeat(data)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    fetchBeat()
  }, [beatmakerSlug, beatSlug])

  const handlePlayPause = () => {
    if (isPlaying) {
      pause()
    } else {
      play(beat.id, beat.preview_url)
    }
  }

  const handleReserve = (license) => {
    setSelectedLicense(license)
    setReservationOpen(true)
  }

  if (loading) {
    return (
      <Grid container spacing={4} sx={{ mt: 2 }}>
        <Grid item xs={12} md={5}>
          <Skeleton variant="rectangular" sx={{ aspectRatio: '1', borderRadius: 3 }} />
        </Grid>
        <Grid item xs={12} md={7}>
          <Skeleton width="60%" height={48} />
          <Skeleton width="40%" height={32} sx={{ mt: 1 }} />
          <Skeleton width="80%" height={24} sx={{ mt: 2 }} />
        </Grid>
      </Grid>
    )
  }

  if (error || !beat) {
    return (
      <Box sx={{ textAlign: 'center', py: 8 }}>
        <Typography variant="h5" color="text.secondary" gutterBottom>
          Beat no encontrado
        </Typography>
        <Button variant="outlined" onClick={() => navigate('/')}>
          Volver al catálogo
        </Button>
      </Box>
    )
  }

  return (
    <>
      <Grid container spacing={4} sx={{ mt: 0 }}>
        {/* Cover + Player */}
        <Grid item xs={12} md={5}>
          <Box sx={{ position: 'relative', borderRadius: 3, overflow: 'hidden' }}>
            <Box
              component="img"
              src={beat.cover_url || '/placeholder-cover.png'}
              alt={beat.title}
              sx={{
                width: '100%',
                aspectRatio: '1',
                objectFit: 'cover',
                display: 'block',
                filter: isPlaying ? 'brightness(0.6)' : 'none',
                transition: 'filter 0.3s',
              }}
            />
            <IconButton
              onClick={handlePlayPause}
              aria-label={isPlaying ? `Pausar preview de ${beat.title}` : `Reproducir preview de ${beat.title}`}
              sx={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                bgcolor: 'rgba(0,0,0,0.6)',
                color: 'primary.main',
                '&:hover': { bgcolor: 'rgba(0,0,0,0.8)' },
                width: 80,
                height: 80,
              }}
            >
              {isLoading ? (
                <Box
                  sx={{
                    width: 32,
                    height: 32,
                    border: '3px solid',
                    borderColor: 'primary.main',
                    borderTopColor: 'transparent',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite',
                    '@keyframes spin': { to: { transform: 'rotate(360deg)' } },
                  }}
                />
              ) : isPlaying ? (
                <Pause sx={{ fontSize: 48 }} />
              ) : (
                <PlayArrow sx={{ fontSize: 48 }} />
              )}
            </IconButton>

            {(isPlaying || isPaused) && (
              <LinearProgress
                variant="determinate"
                value={progress * 100}
                sx={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 4 }}
              />
            )}
          </Box>
        </Grid>

        {/* Info */}
        <Grid item xs={12} md={7}>
          <Typography variant="h3" fontWeight={700}>
            {beat.title}
          </Typography>

          <Typography
            variant="h6"
            color="primary.main"
            sx={{ cursor: 'pointer', mt: 1, '&:hover': { textDecoration: 'underline' } }}
            onClick={() => navigate(`/store/${beat.beatmaker_slug || beatmakerSlug}`)}
          >
            {beat.beatmaker_display_name || beatmakerSlug}
          </Typography>

          <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
            <Chip label={beat.category_label || beat.category?.label} variant="outlined" />
            {beat.bpm && <Chip label={`${beat.bpm} BPM`} variant="outlined" size="small" />}
          </Stack>

          {/* Licenses */}
          <Typography variant="h6" sx={{ mt: 4, mb: 2 }}>
            Elegí tu licencia
          </Typography>

          <Stack spacing={2}>
            {beat.licenses?.map((license) => (
              <Card
                key={license.id}
                variant="outlined"
                sx={{
                  cursor: 'pointer',
                  transition: 'border-color 0.2s',
                  '&:hover': { borderColor: 'primary.main' },
                }}
                onClick={() => handleReserve(license)}
              >
                <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 2, '&:last-child': { pb: 2 } }}>
                  {license.type === 'exclusive' && <Star color="warning" />}
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="subtitle1" fontWeight={600} sx={{ textTransform: 'capitalize' }}>
                      {license.type === 'basic' ? 'Básica' : license.type === 'premium' ? 'Premium' : 'Exclusiva'}
                    </Typography>
                    {license.description && (
                      <Typography variant="body2" color="text.secondary">
                        {license.description}
                      </Typography>
                    )}
                    {license.type === 'exclusive' && !license.description && (
                      <Typography variant="body2" color="warning.main">
                        Saca el beat del catálogo al confirmarse
                      </Typography>
                    )}
                  </Box>
                  <Typography variant="h6" fontWeight={700}>
                    ${license.price_amount?.toLocaleString('es-AR')} {license.price_currency}
                  </Typography>
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<ShoppingCart />}
                    onClick={(e) => {
                      e.stopPropagation()
                      handleReserve(license)
                    }}
                  >
                    Reservar
                  </Button>
                </CardContent>
              </Card>
            ))}
          </Stack>
        </Grid>
      </Grid>

      <ReservationModal
        open={reservationOpen}
        onClose={() => setReservationOpen(false)}
        beat={beat}
        license={selectedLicense}
        beatmakerSlug={beatmakerSlug}
      />
    </>
  )
}

export default BeatDetailPage
