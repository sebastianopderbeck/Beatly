import { useState, useCallback, useRef, useEffect } from 'react'
import {
  Box,
  Typography,
  Button,
  Stepper,
  Step,
  StepLabel,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Card,
  CardContent,
  IconButton,
  Slider,
  Switch,
  FormControlLabel,
  Alert,
  Stack,
  Chip,
  LinearProgress,
} from '@mui/material'
import {
  CloudUpload,
  Delete,
  Add,
  PlayArrow,
  Pause,
} from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { publicApi, beatmakerApi } from '../services/api.js'
import { LICENSE_TYPES, CURRENCIES } from '@groovealo/shared'

const STEPS = ['Archivos', 'Metadatos', 'Licencias']

const EMPTY_LICENSE = { type: 'basic', price_amount: '', price_currency: 'ARS', description: '' }

// === Step 1: Files ===
const FilesStep = ({ audioFile, setAudioFile, coverFile, setCoverFile, parsedFilename, setParsedFilename, uploading }) => {
  const handleAudioDrop = useCallback(
    (e) => {
      e.preventDefault()
      const file = e.dataTransfer?.files?.[0] || e.target?.files?.[0]
      if (file && (file.type === 'audio/mpeg' || file.type === 'audio/wav' || file.name.match(/\.(mp3|wav)$/i))) {
        setAudioFile(file)
        // Simulate parsed filename (in real impl this comes from POST /me/beats/uploads/audio)
        const name = file.name.replace(/\.\w+$/, '')
        const parts = name.split('-')
        if (parts.length >= 3) {
          setParsedFilename({
            title: parts.slice(1, -1).join(' ').replace(/_/g, ' '),
            category_slug: parts[0].toLowerCase(),
            bpm: parseInt(parts[parts.length - 1], 10) || null,
          })
        } else {
          setParsedFilename({ title: name, category_slug: null, bpm: null })
        }
      }
    },
    [setAudioFile, setParsedFilename],
  )

  const handleCoverDrop = useCallback(
    (e) => {
      e.preventDefault()
      const file = e.dataTransfer?.files?.[0] || e.target?.files?.[0]
      if (file && file.type.startsWith('image/')) {
        setCoverFile(file)
      }
    },
    [setCoverFile],
  )

  return (
    <Stack spacing={3}>
      {/* Audio drop zone */}
      <Box
        onDrop={handleAudioDrop}
        onDragOver={(e) => e.preventDefault()}
        sx={{
          border: '2px dashed',
          borderColor: audioFile ? 'success.main' : 'divider',
          borderRadius: 3,
          p: 4,
          textAlign: 'center',
          cursor: 'pointer',
          transition: 'border-color 0.3s',
          '&:hover': { borderColor: 'primary.main' },
        }}
        onClick={() => document.getElementById('audio-input').click()}
      >
        <input
          id="audio-input"
          type="file"
          accept=".mp3,.wav"
          hidden
          onChange={handleAudioDrop}
        />
        <CloudUpload sx={{ fontSize: 48, color: audioFile ? 'success.main' : 'text.secondary', mb: 1 }} />
        {audioFile ? (
          <Box>
            <Typography fontWeight={600}>{audioFile.name}</Typography>
            <Typography variant="body2" color="text.secondary">
              {(audioFile.size / 1024 / 1024).toFixed(1)} MB
            </Typography>
            {parsedFilename?.title && (
              <Chip
                label={`Parseado: "${parsedFilename.title}" ${parsedFilename.category_slug ? `(${parsedFilename.category_slug})` : ''} ${parsedFilename.bpm ? `${parsedFilename.bpm}bpm` : ''}`}
                color="primary"
                size="small"
                sx={{ mt: 1 }}
              />
            )}
          </Box>
        ) : (
          <Box>
            <Typography fontWeight={600}>Arrastrá tu beat acá</Typography>
            <Typography variant="body2" color="text.secondary">
              o hacé click para buscarlo (MP3 o WAV, máx 50MB)
            </Typography>
          </Box>
        )}
      </Box>

      {uploading && <LinearProgress />}

      {/* Cover drop zone */}
      <Box
        onDrop={handleCoverDrop}
        onDragOver={(e) => e.preventDefault()}
        sx={{
          border: '2px dashed',
          borderColor: coverFile ? 'success.main' : 'divider',
          borderRadius: 3,
          p: 3,
          textAlign: 'center',
          cursor: 'pointer',
          '&:hover': { borderColor: 'primary.main' },
        }}
        onClick={() => document.getElementById('cover-input').click()}
      >
        <input
          id="cover-input"
          type="file"
          accept="image/*"
          hidden
          onChange={handleCoverDrop}
        />
        {coverFile ? (
          <Stack direction="row" spacing={2} alignItems="center" justifyContent="center">
            <Box
              component="img"
              src={URL.createObjectURL(coverFile)}
              sx={{ width: 80, height: 80, borderRadius: 2, objectFit: 'cover' }}
            />
            <Box>
              <Typography fontWeight={600}>{coverFile.name}</Typography>
              <Typography variant="body2" color="text.secondary">
                Tapa cargada
              </Typography>
            </Box>
          </Stack>
        ) : (
          <Typography color="text.secondary">
            Subí la tapa del beat (JPG, PNG, cuadrada recomendado)
          </Typography>
        )}
      </Box>
    </Stack>
  )
}

// === Step 2: Metadata ===
const MIN_PREVIEW = 5
const MAX_PREVIEW = 15

const MetadataStep = ({ metadata, setMetadata, categories, audioFile }) => {
  const audioRef = useRef(null)
  const [audioDuration, setAudioDuration] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)

  useEffect(() => {
    if (!audioFile) return

    const url = URL.createObjectURL(audioFile)
    const audio = new Audio(url)
    audioRef.current = audio

    const onLoaded = () => {
      const dur = Math.floor(audio.duration)
      setAudioDuration(dur)
      setMetadata((prev) => {
        const clampedStart = Math.min(prev.preview_start_seconds, dur - MIN_PREVIEW)
        const clampedFinish = Math.min(prev.preview_finish_seconds, dur)
        return {
          ...prev,
          preview_start_seconds: Math.max(0, clampedStart),
          preview_finish_seconds: Math.max(clampedStart + MIN_PREVIEW, clampedFinish),
        }
      })
    }
    const onTimeUpdate = () => setCurrentTime(audio.currentTime)
    const onEnded = () => setIsPlaying(false)

    audio.addEventListener('loadedmetadata', onLoaded)
    audio.addEventListener('timeupdate', onTimeUpdate)
    audio.addEventListener('ended', onEnded)

    return () => {
      audio.pause()
      audio.removeEventListener('loadedmetadata', onLoaded)
      audio.removeEventListener('timeupdate', onTimeUpdate)
      audio.removeEventListener('ended', onEnded)
      URL.revokeObjectURL(url)
      audioRef.current = null
    }
  }, [audioFile, setMetadata])

  // Stop playback when reaching the end of the preview window
  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !isPlaying) return

    if (currentTime >= metadata.preview_finish_seconds) {
      audio.pause()
      setIsPlaying(false)
    }
  }, [currentTime, metadata.preview_finish_seconds, isPlaying])

  const handleSliderChange = (_, value) => {
    const [rawStart, rawFinish] = value
    const prev = [metadata.preview_start_seconds, metadata.preview_finish_seconds]
    const movedStart = rawStart !== prev[0]

    let start = rawStart
    let finish = rawFinish

    if (movedStart) {
      // User dragged the start thumb — keep gap, shift finish
      const gap = Math.min(MAX_PREVIEW, Math.max(MIN_PREVIEW, prev[1] - prev[0]))
      start = Math.min(rawStart, audioDuration - MIN_PREVIEW)
      finish = Math.min(start + gap, audioDuration)
      if (finish - start < MIN_PREVIEW) start = finish - MIN_PREVIEW
    } else {
      // User dragged the finish thumb — clamp the gap
      finish = Math.min(rawFinish, audioDuration)
      if (finish - start > MAX_PREVIEW) finish = start + MAX_PREVIEW
      if (finish - start < MIN_PREVIEW) finish = start + MIN_PREVIEW
    }

    setMetadata((prev) => ({
      ...prev,
      preview_start_seconds: Math.max(0, start),
      preview_finish_seconds: Math.min(finish, audioDuration),
    }))
  }

  const togglePlayback = () => {
    const audio = audioRef.current
    if (!audio) return

    if (isPlaying) {
      audio.pause()
      setIsPlaying(false)
    } else {
      audio.currentTime = metadata.preview_start_seconds
      audio.play().catch(() => {})
      setIsPlaying(true)
    }
  }

  const handleChange = (field) => (e) =>
    setMetadata((prev) => ({ ...prev, [field]: e.target.value }))

  const previewDuration = metadata.preview_finish_seconds - metadata.preview_start_seconds
  const previewProgress =
    isPlaying && previewDuration > 0
      ? ((currentTime - metadata.preview_start_seconds) / previewDuration) * 100
      : 0

  return (
    <Stack spacing={3}>
      <TextField
        label="Título"
        fullWidth
        required
        value={metadata.title}
        onChange={handleChange('title')}
      />
      <FormControl fullWidth required>
        <InputLabel>Categoría</InputLabel>
        <Select value={metadata.category_id} onChange={handleChange('category_id')} label="Categoría">
          {categories.map((cat) => (
            <MenuItem key={cat.id} value={cat.id}>
              {cat.label}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <TextField
        label="BPM (opcional)"
        type="number"
        inputProps={{ min: 40, max: 220 }}
        value={metadata.bpm}
        onChange={handleChange('bpm')}
      />

      {/* Preview selector */}
      <Card variant="outlined" sx={{ p: 2 }}>
        <Stack spacing={2}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="subtitle2">
              Seleccioná el fragmento de preview ({MIN_PREVIEW}s — {MAX_PREVIEW}s)
            </Typography>
            {audioFile && (
              <IconButton onClick={togglePlayback} size="small" color="primary">
                {isPlaying ? <Pause /> : <PlayArrow />}
              </IconButton>
            )}
          </Stack>

          {audioDuration > 0 ? (
            <>
              <Slider
                value={[metadata.preview_start_seconds, metadata.preview_finish_seconds]}
                onChange={handleSliderChange}
                min={0}
                max={audioDuration}
                valueLabelDisplay="auto"
                valueLabelFormat={(v) => `${v}s`}
                disableSwap
                marks={[
                  { value: 0, label: '0s' },
                  ...(audioDuration >= 30 ? [{ value: 30, label: '30s' }] : []),
                  ...(audioDuration >= 60 ? [{ value: 60, label: '60s' }] : []),
                  ...(audioDuration >= 120 ? [{ value: 120, label: '120s' }] : []),
                  { value: audioDuration, label: `${audioDuration}s` },
                ]}
              />

              {/* Mini progress bar for the current preview playback */}
              {isPlaying && (
                <Box sx={{ width: '100%', height: 4, bgcolor: 'action.hover', borderRadius: 2 }}>
                  <Box
                    sx={{
                      width: `${Math.min(100, Math.max(0, previewProgress))}%`,
                      height: '100%',
                      bgcolor: 'primary.main',
                      borderRadius: 2,
                      transition: 'width 0.3s linear',
                    }}
                  />
                </Box>
              )}

              <Typography variant="caption" color="text.secondary">
                Preview: {metadata.preview_start_seconds}s — {metadata.preview_finish_seconds}s
                {' '}({previewDuration}s) · Duración total: {audioDuration}s.
                Mové los puntos para ajustar y escuchar en vivo.
              </Typography>
            </>
          ) : (
            <Typography variant="caption" color="text.secondary">
              Cargando audio...
            </Typography>
          )}
        </Stack>
      </Card>
    </Stack>
  )
}

// === Step 3: Licenses ===
const LicensesStep = ({ licenses, setLicenses }) => {
  const addLicense = () => setLicenses((prev) => [...prev, { ...EMPTY_LICENSE }])

  const removeLicense = (index) => setLicenses((prev) => prev.filter((_, i) => i !== index))

  const updateLicense = (index, field, value) =>
    setLicenses((prev) => prev.map((l, i) => (i === index ? { ...l, [field]: value } : l)))

  const usedTypes = licenses.map((l) => l.type)

  return (
    <Stack spacing={2}>
      {licenses.map((license, index) => (
        <Card key={index} variant="outlined">
          <CardContent>
            <Stack direction="row" spacing={2} alignItems="flex-start">
              <FormControl sx={{ minWidth: 140 }}>
                <InputLabel>Tipo</InputLabel>
                <Select
                  value={license.type}
                  onChange={(e) => updateLicense(index, 'type', e.target.value)}
                  label="Tipo"
                  size="small"
                >
                  <MenuItem value="basic" disabled={usedTypes.includes('basic') && license.type !== 'basic'}>
                    Básica
                  </MenuItem>
                  <MenuItem value="premium" disabled={usedTypes.includes('premium') && license.type !== 'premium'}>
                    Premium
                  </MenuItem>
                  <MenuItem value="exclusive" disabled={usedTypes.includes('exclusive') && license.type !== 'exclusive'}>
                    Exclusiva
                  </MenuItem>
                </Select>
              </FormControl>

              <TextField
                label="Precio"
                type="number"
                size="small"
                required
                value={license.price_amount}
                onChange={(e) => updateLicense(index, 'price_amount', e.target.value)}
                sx={{ width: 140 }}
              />

              <FormControl sx={{ minWidth: 100 }}>
                <InputLabel>Moneda</InputLabel>
                <Select
                  value={license.price_currency}
                  onChange={(e) => updateLicense(index, 'price_currency', e.target.value)}
                  label="Moneda"
                  size="small"
                >
                  <MenuItem value="ARS">ARS</MenuItem>
                  <MenuItem value="USD">USD</MenuItem>
                </Select>
              </FormControl>

              <TextField
                label="Descripción"
                size="small"
                value={license.description}
                onChange={(e) => updateLicense(index, 'description', e.target.value)}
                sx={{ flex: 1 }}
              />

              <IconButton color="error" onClick={() => removeLicense(index)}>
                <Delete />
              </IconButton>
            </Stack>

            {license.type === 'exclusive' && (
              <Typography variant="caption" color="warning.main" sx={{ mt: 1, display: 'block' }}>
                Saca el beat del catálogo al venderse.
              </Typography>
            )}
          </CardContent>
        </Card>
      ))}

      {licenses.length < 3 && (
        <Button variant="outlined" startIcon={<Add />} onClick={addLicense}>
          Agregar licencia
        </Button>
      )}
    </Stack>
  )
}

// === Main Page ===
const UploadBeatPage = () => {
  const navigate = useNavigate()
  const [activeStep, setActiveStep] = useState(0)
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [uploading, setUploading] = useState(false)

  // Step 1 state
  const [audioFile, setAudioFile] = useState(null)
  const [coverFile, setCoverFile] = useState(null)
  const [parsedFilename, setParsedFilename] = useState(null)

  // Step 2 state
  const [categories, setCategories] = useState([])
  const [metadata, setMetadata] = useState({
    title: '',
    category_id: '',
    bpm: '',
    preview_start_seconds: 30,
    preview_finish_seconds: 45,
  })

  // Step 3 state
  const [licenses, setLicenses] = useState([{ type: 'basic', price_amount: '', price_currency: 'ARS', description: '' }])

  // Load categories on first mount
  useState(() => {
    publicApi.getCategories().then((cats) => {
      setCategories(cats)
      // Auto-fill from parsed filename
      if (parsedFilename?.category_slug) {
        const match = cats.find((c) => c.slug === parsedFilename.category_slug)
        if (match) {
          setMetadata((prev) => ({ ...prev, category_id: match.id }))
        }
      }
    })
  }, [])

  // Auto-fill metadata from parsed filename when moving to step 2
  const handleNext = () => {
    if (activeStep === 0 && parsedFilename) {
      setMetadata((prev) => ({
        ...prev,
        title: prev.title || parsedFilename.title || '',
        bpm: prev.bpm || parsedFilename.bpm || '',
      }))
      if (parsedFilename.category_slug && !metadata.category_id) {
        const match = categories.find((c) => c.slug === parsedFilename.category_slug)
        if (match) setMetadata((prev) => ({ ...prev, category_id: match.id }))
      }
    }
    setActiveStep((prev) => prev + 1)
  }

  const handleBack = () => setActiveStep((prev) => prev - 1)

  const canAdvance = () => {
    if (activeStep === 0) return audioFile && coverFile
    if (activeStep === 1) return metadata.title && metadata.category_id
    if (activeStep === 2) return licenses.length > 0 && licenses.every((l) => l.price_amount > 0)
    return false
  }

  const handleSubmit = async (publish) => {
    setError(null)
    setSubmitting(true)

    try {
      const [audioResult, coverResult] = await Promise.all([
        beatmakerApi.uploadAudio(audioFile),
        beatmakerApi.uploadCover(coverFile),
      ])

      const beat = await beatmakerApi.createBeat({
        title: metadata.title,
        category_id: metadata.category_id,
        bpm: metadata.bpm ? parseInt(metadata.bpm, 10) : undefined,
        cover_upload_id: coverResult.upload_id,
        master_upload_id: audioResult.upload_id,
        preview_start_seconds: metadata.preview_start_seconds,
        preview_finish_seconds: metadata.preview_finish_seconds,
        licenses: licenses.map((l) => ({
          type: l.type,
          price_amount: parseFloat(l.price_amount),
          price_currency: l.price_currency,
          description: l.description || undefined,
        })),
      })

      if (publish) {
        await beatmakerApi.publishBeat(beat.id)
      }

      navigate('/dashboard')
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto' }}>
      <Typography variant="h4" sx={{ mb: 3 }}>
        Subir beat
      </Typography>

      <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
        {STEPS.map((label) => (
          <Step key={label}>
            <StepLabel>{label}</StepLabel>
          </Step>
        ))}
      </Stepper>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Step content */}
      {activeStep === 0 && (
        <FilesStep
          audioFile={audioFile}
          setAudioFile={setAudioFile}
          coverFile={coverFile}
          setCoverFile={setCoverFile}
          parsedFilename={parsedFilename}
          setParsedFilename={setParsedFilename}
          uploading={uploading}
        />
      )}
      {activeStep === 1 && (
        <MetadataStep
          metadata={metadata}
          setMetadata={setMetadata}
          categories={categories}
          audioFile={audioFile}
        />
      )}
      {activeStep === 2 && <LicensesStep licenses={licenses} setLicenses={setLicenses} />}

      {/* Navigation */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
        <Button disabled={activeStep === 0} onClick={handleBack}>
          Anterior
        </Button>

        <Stack direction="row" spacing={2}>
          {activeStep < 2 ? (
            <Button variant="contained" onClick={handleNext} disabled={!canAdvance()}>
              Siguiente
            </Button>
          ) : (
            <>
              <Button
                variant="outlined"
                onClick={() => handleSubmit(false)}
                disabled={submitting || !canAdvance()}
              >
                Guardar como borrador
              </Button>
              <Button
                variant="contained"
                onClick={() => handleSubmit(true)}
                disabled={submitting || !canAdvance()}
              >
                {submitting ? 'Publicando...' : 'Publicar'}
              </Button>
            </>
          )}
        </Stack>
      </Box>
    </Box>
  )
}

export default UploadBeatPage
