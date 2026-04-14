import * as repo from './licenses.repository.js'
import * as beatsRepo from '../beats/beats.repository.js'
import { AppError } from '../../middleware/error-handler.js'

// POST /me/beats/:beatId/licenses
export const handleCreateLicense = async (req, res, next) => {
  try {
    const beat = await beatsRepo.findById(req.params.beatId)
    if (!beat || beat.beatmaker_id !== req.user.sub) {
      return next(new AppError('not_found', 'Beat no encontrado', 404))
    }

    // Check no duplicate license type for this beat
    const existing = await repo.findActiveByBeatId(beat.id)
    const typeExists = existing.some((l) => l.type === req.body.type)
    if (typeExists) {
      return next(new AppError('duplicate_license', `Ya existe una licencia ${req.body.type} activa para este beat`, 409))
    }

    const license = await repo.create({
      beat_id: beat.id,
      type: req.body.type,
      price_amount: req.body.price_amount,
      price_currency: req.body.price_currency || 'ARS',
      description: req.body.description || null,
      is_active: true,
    })

    res.status(201).json(license)
  } catch (err) {
    next(err)
  }
}

// PATCH /me/beats/:beatId/licenses/:licenseId
export const handleUpdateLicense = async (req, res, next) => {
  try {
    const beat = await beatsRepo.findById(req.params.beatId)
    if (!beat || beat.beatmaker_id !== req.user.sub) {
      return next(new AppError('not_found', 'Beat no encontrado', 404))
    }

    const license = await repo.findById(req.params.licenseId)
    if (!license || license.beat_id !== beat.id) {
      return next(new AppError('not_found', 'Licencia no encontrada', 404))
    }

    const updates = {}
    if (req.body.price_amount !== undefined) updates.price_amount = req.body.price_amount
    if (req.body.price_currency !== undefined) updates.price_currency = req.body.price_currency
    if (req.body.description !== undefined) updates.description = req.body.description

    const updated = await repo.update(license.id, updates)
    res.json(updated)
  } catch (err) {
    next(err)
  }
}

// DELETE /me/beats/:beatId/licenses/:licenseId
export const handleDeactivateLicense = async (req, res, next) => {
  try {
    const beat = await beatsRepo.findById(req.params.beatId)
    if (!beat || beat.beatmaker_id !== req.user.sub) {
      return next(new AppError('not_found', 'Beat no encontrado', 404))
    }

    const license = await repo.findById(req.params.licenseId)
    if (!license || license.beat_id !== beat.id) {
      return next(new AppError('not_found', 'Licencia no encontrada', 404))
    }

    await repo.deactivate(license.id)
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}

// GET /me/beats/:beatId/licenses
export const handleGetLicenses = async (req, res, next) => {
  try {
    const beat = await beatsRepo.findById(req.params.beatId)
    if (!beat || beat.beatmaker_id !== req.user.sub) {
      return next(new AppError('not_found', 'Beat no encontrado', 404))
    }

    const licenses = await repo.findByBeatId(beat.id)
    res.json(licenses)
  } catch (err) {
    next(err)
  }
}

// GET /me/license-presets
export const handleGetPresets = async (req, res, next) => {
  try {
    const presets = await repo.findPresetsByBeatmaker(req.user.sub)
    res.json(presets)
  } catch (err) {
    next(err)
  }
}

// POST /me/license-presets
export const handleCreatePreset = async (req, res, next) => {
  try {
    const preset = await repo.createPreset({
      beatmaker_id: req.user.sub,
      name: req.body.name,
      licenses_template: JSON.stringify(req.body.licenses_template),
    })
    res.status(201).json(preset)
  } catch (err) {
    next(err)
  }
}

// DELETE /me/license-presets/:presetId
export const handleDeletePreset = async (req, res, next) => {
  try {
    const preset = await repo.findPresetById(req.params.presetId)
    if (!preset || preset.beatmaker_id !== req.user.sub) {
      return next(new AppError('not_found', 'Preset no encontrado', 404))
    }

    await repo.deletePreset(preset.id)
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}
