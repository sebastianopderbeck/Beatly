import { Router } from 'express'
import { authenticateToken, authorizeRole } from '../../middleware/auth.js'
import { validate } from '../../middleware/validate.js'
import { beatmakerSchemas } from '@beat-maker/shared'
import { handleGetProfile, handleUpdateProfile, handleGetStore } from './beatmakers.handlers.js'

// Public: store page
export const publicStoresRouter = Router()
publicStoresRouter.get('/stores/:slug', handleGetStore)

// Protected: beatmaker profile
export const beatmakerProfileRouter = Router()
beatmakerProfileRouter.use(authenticateToken, authorizeRole('beatmaker'))
beatmakerProfileRouter.get('/profile', handleGetProfile)
beatmakerProfileRouter.patch('/profile', validate(beatmakerSchemas.updateProfileBody), handleUpdateProfile)
