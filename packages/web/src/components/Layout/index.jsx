import { AppBar, Toolbar, Typography, Button, Box, Container, IconButton } from '@mui/material'
import { MusicNote } from '@mui/icons-material'
import { useNavigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext.jsx'

const Layout = () => {
  const navigate = useNavigate()
  const { isAuthenticated, isBeatmaker, logout } = useAuth()

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Toolbar>
          <IconButton color="primary" onClick={() => navigate('/')} edge="start">
            <MusicNote />
          </IconButton>
          <Typography
            variant="h6"
            fontWeight={700}
            sx={{ cursor: 'pointer', mr: 3 }}
            onClick={() => navigate('/')}
          >
            Beats
          </Typography>

          <Box sx={{ flexGrow: 1 }} />

          {isAuthenticated ? (
            <>
              {isBeatmaker && (
                <Button color="primary" onClick={() => navigate('/dashboard')}>
                  Mi panel
                </Button>
              )}
              <Button color="inherit" onClick={logout}>
                Salir
              </Button>
            </>
          ) : (
            <>
              <Button color="inherit" onClick={() => navigate('/login')}>
                Ingresar
              </Button>
              <Button variant="contained" color="primary" onClick={() => navigate('/register')} sx={{ ml: 1 }}>
                Soy beatmaker
              </Button>
            </>
          )}
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 3 }}>
        <Outlet />
      </Container>
    </Box>
  )
}

export default Layout
