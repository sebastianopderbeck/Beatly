import { Router } from 'express'
import { authenticateToken, authorizeRole } from '../../middleware/auth.js'
import { validate } from '../../middleware/validate.js'
import { licenseSchemas } from '@beat-maker/shared'
import {
  handleCreateLicense,
  handleUpdateLicense,
  handleDeactivateLicense,
  handleGetLicenses,
  handleGetPresets,
  handleCreatePreset,
  handleDeletePreset,
} from './licenses.handlers.js'

export const beatmakerLicensesRouter = Router()
beatmakerLicensesRouter.use(authenticateToken, authorizeRole('beatmaker'))

// Beat licenses
beatmakerLicensesRouter.get('/beats/:beatId/licenses', handleGetLicenses)
beatmakerLicensesRouter.post('/beats/:beatId/licenses', validate(licenseSchemas.createLicenseBody), handleCreateLicense)
beatmakerLicensesRouter.patch('/beats/:beatId/licenses/:licenseId', validate(licenseSchemas.updateLicenseBody), handleUpdateLicense)
beatmakerLicensesRouter.delete('/beats/:beatId/licenses/:licenseId', handleDeactivateLicense)

// License presets
beatmakerLicensesRouter.get('/license-presets', handleGetPresets)
beatmakerLicensesRouter.post('/license-presets', validate(licenseSchemas.createPresetBody), handleCreatePreset)
beatmakerLicensesRouter.delete('/license-presets/:presetId', handleDeletePreset)
