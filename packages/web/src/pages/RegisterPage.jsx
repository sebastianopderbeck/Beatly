import { useState } from 'react'
import { Box, TextField, Button, Typography, Alert } from '@mui/material'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'

const RegisterPage = () => {
  const [form, setForm] = useState({
    email: '',
    password: '',
    display_name: '',
    contact_email: '',
    whatsapp_number: '',
  })
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { registerBeatmaker } = useAuth()

  const handleChange = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      await registerBeatmaker({
        ...form,
        contact_email: form.contact_email || form.email,
        whatsapp_number: form.whatsapp_number || undefined,
      })
      navigate('/dashboard')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box sx={{ maxWidth: 400, mx: 'auto', mt: 8 }}>
      <Typography variant="h4" gutterBottom>
        Registrarme como beatmaker
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <form onSubmit={handleSubmit}>
        <TextField
          label="Nombre artístico"
          fullWidth
          required
          value={form.display_name}
          onChange={handleChange('display_name')}
          sx={{ mb: 2 }}
        />
        <TextField
          label="Email"
          type="email"
          fullWidth
          required
          value={form.email}
          onChange={handleChange('email')}
          sx={{ mb: 2 }}
        />
        <TextField
          label="Contraseña"
          type="password"
          fullWidth
          required
          inputProps={{ minLength: 8 }}
          value={form.password}
          onChange={handleChange('password')}
          helperText="Mínimo 8 caracteres"
          sx={{ mb: 2 }}
        />
        <TextField
          label="Email de contacto (donde recibís reservas)"
          type="email"
          fullWidth
          value={form.contact_email}
          onChange={handleChange('contact_email')}
          helperText="Si lo dejás vacío, se usa tu email de login"
          sx={{ mb: 2 }}
        />
        <TextField
          label="WhatsApp (opcional, ej: +5491122334455)"
          fullWidth
          value={form.whatsapp_number}
          onChange={handleChange('whatsapp_number')}
          sx={{ mb: 3 }}
        />
        <Button type="submit" variant="contained" fullWidth disabled={loading} size="large">
          {loading ? 'Creando cuenta...' : 'Crear mi cuenta'}
        </Button>
      </form>

      <Button fullWidth sx={{ mt: 2 }} onClick={() => navigate('/login')}>
        Ya tengo cuenta — Ingresar
      </Button>
    </Box>
  )
}

export default RegisterPage
