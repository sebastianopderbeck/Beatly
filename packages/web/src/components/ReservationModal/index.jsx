import { useState } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
  Box,
  Alert,
  Chip,
  Stack,
} from '@mui/material'
import { WhatsApp, Email, CheckCircle } from '@mui/icons-material'
import { publicApi } from '../../services/api.js'

const STEPS = { CONTACT: 'contact', SUCCESS: 'success' }

const ReservationModal = ({ open, onClose, beat, license, beatmakerSlug }) => {
  const [step, setStep] = useState(STEPS.CONTACT)
  const [channel, setChannel] = useState('whatsapp')
  const [form, setForm] = useState({ buyer_name: '', buyer_contact_value: '', buyer_message: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)

  const handleChange = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }))

  const handleSubmit = async () => {
    setError(null)
    setLoading(true)

    try {
      const data = await publicApi.createReservation({
        beat_id: beat.id,
        license_id: license.id,
        buyer_name: form.buyer_name,
        buyer_contact_channel: channel,
        buyer_contact_value: form.buyer_contact_value,
        buyer_message: form.buyer_message || undefined,
      })
      setResult(data)
      setStep(STEPS.SUCCESS)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    setStep(STEPS.CONTACT)
    setForm({ buyer_name: '', buyer_contact_value: '', buyer_message: '' })
    setError(null)
    setResult(null)
    onClose()
  }

  if (!beat || !license) return null

  const licenseLabel =
    license.type === 'basic' ? 'Básica' : license.type === 'premium' ? 'Premium' : 'Exclusiva'

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      {step === STEPS.CONTACT && (
        <>
          <DialogTitle>Reservar beat</DialogTitle>
          <DialogContent>
            {/* Summary */}
            <Box sx={{ bgcolor: 'background.default', borderRadius: 2, p: 2, mb: 3 }}>
              <Typography variant="subtitle2" color="text.secondary">
                Beat
              </Typography>
              <Typography fontWeight={600}>{beat.title}</Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                <Chip label={licenseLabel} size="small" color="primary" />
                <Typography fontWeight={600}>
                  ${license.price_amount?.toLocaleString('es-AR')} {license.price_currency}
                </Typography>
              </Stack>
            </Box>

            {/* Channel selector */}
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              ¿Cómo querés que te contacten?
            </Typography>
            <ToggleButtonGroup
              value={channel}
              exclusive
              onChange={(_, v) => v && setChannel(v)}
              fullWidth
              sx={{ mb: 3 }}
            >
              <ToggleButton value="whatsapp">
                <WhatsApp sx={{ mr: 1 }} /> WhatsApp
              </ToggleButton>
              <ToggleButton value="email">
                <Email sx={{ mr: 1 }} /> Email
              </ToggleButton>
            </ToggleButtonGroup>

            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}

            {/* Form */}
            <TextField
              label="Tu nombre"
              fullWidth
              required
              value={form.buyer_name}
              onChange={handleChange('buyer_name')}
              sx={{ mb: 2 }}
            />
            <TextField
              label={channel === 'whatsapp' ? 'Tu WhatsApp (ej: +5491122334455)' : 'Tu email'}
              type={channel === 'email' ? 'email' : 'tel'}
              fullWidth
              required
              value={form.buyer_contact_value}
              onChange={handleChange('buyer_contact_value')}
              sx={{ mb: 2 }}
            />
            <TextField
              label="Mensaje (opcional)"
              fullWidth
              multiline
              rows={2}
              value={form.buyer_message}
              onChange={handleChange('buyer_message')}
              sx={{ mb: 1 }}
            />
            <Typography variant="caption" color="text.secondary">
              No creamos cuenta. Tus datos solo se comparten con el beatmaker.
            </Typography>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 3 }}>
            <Button onClick={handleClose}>Cancelar</Button>
            <Button
              variant="contained"
              onClick={handleSubmit}
              disabled={loading || !form.buyer_name || !form.buyer_contact_value}
            >
              {loading ? 'Reservando...' : 'Reservar'}
            </Button>
          </DialogActions>
        </>
      )}

      {step === STEPS.SUCCESS && (
        <>
          <DialogContent sx={{ textAlign: 'center', py: 6 }}>
            <CheckCircle color="success" sx={{ fontSize: 64, mb: 2 }} />

            {channel === 'whatsapp' && result?.contact_redirect_url ? (
              <>
                <Typography variant="h5" gutterBottom>
                  ¡Reserva creada!
                </Typography>
                <Typography color="text.secondary" sx={{ mb: 3 }}>
                  Abrí WhatsApp para contactar al beatmaker con el mensaje prellenado.
                </Typography>
                <Button
                  variant="contained"
                  size="large"
                  startIcon={<WhatsApp />}
                  href={result.contact_redirect_url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Abrir WhatsApp
                </Button>
                <Typography variant="caption" display="block" sx={{ mt: 2 }} color="text.secondary">
                  Si no se abrió automáticamente, hacé click en el botón.
                </Typography>
              </>
            ) : (
              <>
                <Typography variant="h5" gutterBottom>
                  ¡Listo!
                </Typography>
                <Typography color="text.secondary">
                  El beatmaker te responderá a{' '}
                  <strong>{form.buyer_contact_value}</strong> pronto.
                </Typography>
              </>
            )}
          </DialogContent>
          <DialogActions sx={{ justifyContent: 'center', pb: 3 }}>
            <Button onClick={handleClose}>Cerrar</Button>
          </DialogActions>
        </>
      )}
    </Dialog>
  )
}

export default ReservationModal
