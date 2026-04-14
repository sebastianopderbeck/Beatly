import { useState, useEffect } from 'react'
import {
  Box,
  Typography,
  Avatar,
  Grid,
  IconButton,
  Tooltip,
  Skeleton,
  Button,
  Chip,
  Stack,
} from '@mui/material'
import {
  Instagram,
  YouTube,
  MusicNote,
  Link as LinkIcon,
} from '@mui/icons-material'
import XIcon from '@mui/icons-material/X'
import { useParams, useNavigate } from 'react-router-dom'
import { publicApi } from '../services/api.js'
import BeatCard from '../components/BeatCard/index.jsx'

const SOCIAL_ICONS = {
  instagram: Instagram,
  youtube: YouTube,
  tiktok: MusicNote,
  spotify: MusicNote,
  twitter: XIcon,
  other: LinkIcon,
}

const StorePage = () => {
  const { slug } = useParams()
  const navigate = useNavigate()
  const [store, setStore] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const fetchStore = async () => {
      try {
        const data = await publicApi.getStore(slug)
        setStore(data)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    fetchStore()
  }, [slug])

  if (loading) {
    return (
      <Box sx={{ textAlign: 'center', py: 4 }}>
        <Skeleton variant="circular" width={120} height={120} sx={{ mx: 'auto', mb: 2 }} />
        <Skeleton width="40%" sx={{ mx: 'auto' }} height={40} />
        <Skeleton width="60%" sx={{ mx: 'auto', mt: 1 }} height={24} />
      </Box>
    )
  }

  if (error || !store) {
    return (
      <Box sx={{ textAlign: 'center', py: 8 }}>
        <Typography variant="h5" color="text.secondary" gutterBottom>
          Tienda no encontrada
        </Typography>
        <Button variant="outlined" onClick={() => navigate('/')}>
          Volver al catálogo
        </Button>
      </Box>
    )
  }

  const { beatmaker, beats } = store
  const socialLinks = beatmaker.social_links || []

  return (
    <Box>
      {/* Profile header */}
      <Box sx={{ textAlign: 'center', py: 4 }}>
        <Avatar
          src={beatmaker.avatar_url}
          alt={beatmaker.display_name}
          sx={{ width: 120, height: 120, mx: 'auto', mb: 2, fontSize: 48 }}
        >
          {beatmaker.display_name?.[0]?.toUpperCase()}
        </Avatar>

        <Typography variant="h4" fontWeight={700}>
          {beatmaker.display_name}
        </Typography>

        {beatmaker.bio && (
          <Typography color="text.secondary" sx={{ mt: 1, maxWidth: 500, mx: 'auto' }}>
            {beatmaker.bio}
          </Typography>
        )}

        {/* Social links */}
        {socialLinks.length > 0 && (
          <Stack direction="row" spacing={1} justifyContent="center" sx={{ mt: 2 }}>
            {socialLinks.map((link, i) => {
              const Icon = SOCIAL_ICONS[link.platform] || LinkIcon
              return (
                <Tooltip key={i} title={link.label || link.platform}>
                  <IconButton
                    component="a"
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    color="primary"
                  >
                    <Icon />
                  </IconButton>
                </Tooltip>
              )
            })}
          </Stack>
        )}

        <Chip
          label={`${beats?.length || 0} beat${beats?.length !== 1 ? 's' : ''}`}
          variant="outlined"
          sx={{ mt: 2 }}
        />
      </Box>

      {/* Beats grid */}
      {beats?.length > 0 ? (
        <Grid container spacing={2}>
          {beats.map((beat) => (
            <Grid item xs={6} sm={4} md={3} key={beat.id}>
              <BeatCard beat={{ ...beat, beatmaker: { slug, display_name: beatmaker.display_name } }} />
            </Grid>
          ))}
        </Grid>
      ) : (
        <Box sx={{ textAlign: 'center', py: 6 }}>
          <Typography color="text.secondary">
            Este beatmaker aún no publicó beats.
          </Typography>
        </Box>
      )}
    </Box>
  )
}

export default StorePage
