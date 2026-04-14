import { useState } from 'react'
import { Box, TextField, Button, Typography, Alert, ToggleButton, ToggleButtonGroup } from '@mui/material'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'

const LoginPage = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('beatmaker')
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { login } = useAuth()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      await login({ email, password, role })
      navigate(role === 'beatmaker' ? '/dashboard' : '/')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box sx={{ maxWidth: 400, mx: 'auto', mt: 8 }}>
      <Typography variant="h4" gutterBottom>
        Ingresar
      </Typography>

      <ToggleButtonGroup
        value={role}
        exclusive
        onChange={(_, v) => v && setRole(v)}
        fullWidth
        sx={{ mb: 3 }}
      >
        <ToggleButton value="beatmaker">Beatmaker</ToggleButton>
        <ToggleButton value="buyer">Cantante</ToggleButton>
      </ToggleButtonGroup>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <form onSubmit={handleSubmit}>
        <TextField
          label="Email"
          type="email"
          fullWidth
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          sx={{ mb: 2 }}
        />
        <TextField
          label="Contraseña"
          type="password"
          fullWidth
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          sx={{ mb: 3 }}
        />
        <Button type="submit" variant="contained" fullWidth disabled={loading} size="large">
          {loading ? 'Ingresando...' : 'Ingresar'}
        </Button>
      </form>

      <Button fullWidth sx={{ mt: 2 }} onClick={() => navigate('/register')}>
        No tengo cuenta — Registrarme como beatmaker
      </Button>
    </Box>
  )
}

export default LoginPage
