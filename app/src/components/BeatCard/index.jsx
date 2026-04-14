import { Card, CardMedia, CardContent, Typography, Box, IconButton, Chip, LinearProgress } from '@mui/material'
import { PlayArrow, Pause, Error as ErrorIcon } from '@mui/icons-material'
import { usePreviewPlayer } from '../../contexts/PreviewPlayerContext.jsx'
import { useNavigate } from 'react-router-dom'

const BeatCard = ({ beat }) => {
  const { currentBeatId, status, progress, play, pause } = usePreviewPlayer()
  const navigate = useNavigate()

  const isThisBeat = currentBeatId === beat.id
  const isPlaying = isThisBeat && status === 'playing'
  const isLoading = isThisBeat && status === 'loading'
  const isError = isThisBeat && status === 'error'
  const isPaused = isThisBeat && status === 'paused'

  const minPrice = beat.licenses?.length
    ? Math.min(...beat.licenses.map((l) => l.price_amount))
    : null

  const handlePlayPause = (e) => {
    e.stopPropagation()
    if (isPlaying) {
      pause()
    } else {
      play(beat.id, beat.preview_url)
    }
  }

  const handleCardClick = () => {
    navigate(`/beats/${beat.beatmaker.slug}/${beat.slug}`)
  }

  const handleBeatmakerClick = (e) => {
    e.stopPropagation()
    navigate(`/store/${beat.beatmaker.slug}`)
  }

  return (
    <Card
      sx={{
        cursor: 'pointer',
        transition: 'transform 0.2s, box-shadow 0.2s',
        '&:hover': { transform: 'translateY(-4px)', boxShadow: 6 },
      }}
      onClick={handleCardClick}
    >
      <Box sx={{ position: 'relative' }}>
        <CardMedia
          component="img"
          image={beat.cover_url || '/placeholder-cover.png'}
          alt={beat.title}
          sx={{
            aspectRatio: '1',
            objectFit: 'cover',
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
            width: 56,
            height: 56,
          }}
        >
          {isError ? (
            <ErrorIcon fontSize="large" color="error" />
          ) : isLoading ? (
            <Box sx={{ width: 24, height: 24, border: '3px solid', borderColor: 'primary.main', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite', '@keyframes spin': { to: { transform: 'rotate(360deg)' } } }} />
          ) : isPlaying ? (
            <Pause fontSize="large" />
          ) : (
            <PlayArrow fontSize="large" />
          )}
        </IconButton>

        {(isPlaying || isPaused) && (
          <LinearProgress
            variant="determinate"
            value={progress * 100}
            sx={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: 4,
              bgcolor: 'rgba(0,0,0,0.3)',
            }}
          />
        )}
      </Box>

      <CardContent sx={{ pb: 1.5, '&:last-child': { pb: 1.5 } }}>
        <Typography variant="subtitle1" fontWeight={600} noWrap>
          {beat.title}
        </Typography>

        <Typography
          variant="body2"
          color="primary.main"
          onClick={handleBeatmakerClick}
          sx={{ cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
          noWrap
        >
          {beat.beatmaker.display_name}
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
          <Chip label={beat.category.label} size="small" variant="outlined" />
          {beat.bpm && (
            <Typography variant="caption" color="text.secondary">
              {beat.bpm} BPM
            </Typography>
          )}
        </Box>

        {minPrice !== null && (
          <Typography variant="body2" fontWeight={600} sx={{ mt: 1 }}>
            Desde ${minPrice.toLocaleString('es-AR')} {beat.licenses[0]?.price_currency}
          </Typography>
        )}
      </CardContent>
    </Card>
  )
}

export default BeatCard
