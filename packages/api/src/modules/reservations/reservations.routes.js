import { Router } from 'express'
import { reservationSchemas } from '@beat-maker/shared'
import { validate } from '../../middleware/validate.js'
import { authenticateToken, authorizeRole } from '../../middleware/auth.js'
import {
  handleCreateReservation,
  handleGetMyReservations,
  handleUpdateReservationStatus,
} from './reservations.handlers.js'

// Public route (visitor can reserve without auth)
export const publicReservationsRouter = Router()
publicReservationsRouter.post(
  '/',
  validate(reservationSchemas.createReservationBody),
  handleCreateReservation,
)

// Beatmaker route
export const beatmakerReservationsRouter = Router()
beatmakerReservationsRouter.use(authenticateToken, authorizeRole('beatmaker'))
beatmakerReservationsRouter.get('/reservations', handleGetMyReservations)
beatmakerReservationsRouter.patch(
  '/reservations/:id/status',
  validate(reservationSchemas.updateReservationStatusBody),
  handleUpdateReservationStatus,
)
