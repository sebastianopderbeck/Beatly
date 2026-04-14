import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { env } from './config/env.js'
import { errorHandler } from './middleware/error-handler.js'

// Routes
import authRoutes from './modules/auth/auth.routes.js'
import { publicCategoriesRouter, adminCategoriesRouter } from './modules/categories/categories.routes.js'
import { publicBeatsRouter, beatmakerBeatsRouter } from './modules/beats/beats.routes.js'
import { publicReservationsRouter, beatmakerReservationsRouter } from './modules/reservations/reservations.routes.js'
import { publicStoresRouter, beatmakerProfileRouter } from './modules/beatmakers/beatmakers.routes.js'
import { beatmakerLicensesRouter } from './modules/licenses/licenses.routes.js'
import { filesRouter } from './storage/files.routes.js'

export const createApp = () => {
  const app = express()

  // Global middleware
  app.use(cors({ origin: env.corsOrigin, credentials: true }))
  app.use(express.json())
  app.use(cookieParser())

  // Health check
  app.get('/api/v1/health', (_req, res) => res.json({ status: 'ok' }))

  // Public routes
  app.use('/api/v1/public/categories', publicCategoriesRouter)
  app.use('/api/v1/public', publicBeatsRouter)
  app.use('/api/v1/public', publicStoresRouter)
  app.use('/api/v1/public/reservations', publicReservationsRouter)
  app.use('/api/v1/public/files', filesRouter)

  // Auth routes
  app.use('/api/v1/auth', authRoutes)

  // Beatmaker routes (protected)
  app.use('/api/v1/me', beatmakerProfileRouter)
  app.use('/api/v1/me', beatmakerBeatsRouter)
  app.use('/api/v1/me', beatmakerLicensesRouter)
  app.use('/api/v1/me', beatmakerReservationsRouter)

  // Admin routes (protected)
  app.use('/api/v1/admin/categories', adminCategoriesRouter)

  // Error handler (must be last)
  app.use(errorHandler)

  return app
}
