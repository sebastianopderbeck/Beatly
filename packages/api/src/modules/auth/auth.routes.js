import { Router } from 'express'
import { authSchemas } from '@beat-maker/shared'
import { validate } from '../../middleware/validate.js'
import { authenticateToken } from '../../middleware/auth.js'
import {
  handleLogin,
  handleRegisterBeatmaker,
  handleRegisterBuyer,
  handleRefresh,
  handleLogout,
  handleMe,
} from './auth.handlers.js'

const router = Router()

router.post('/login', validate(authSchemas.loginBody), handleLogin)
router.post(
  '/register/beatmaker',
  validate(authSchemas.registerBeatmakerBody),
  handleRegisterBeatmaker,
)
router.post('/register/buyer', validate(authSchemas.registerBuyerBody), handleRegisterBuyer)
router.post('/refresh', handleRefresh)
router.post('/logout', authenticateToken, handleLogout)
router.get('/me', authenticateToken, handleMe)

export default router
