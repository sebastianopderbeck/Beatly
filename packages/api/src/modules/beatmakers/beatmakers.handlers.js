import * as repo from './beatmakers.repository.js'
import { AppError } from '../../middleware/error-handler.js'

// GET /me/profile
export const handleGetProfile = async (req, res, next) => {
  try {
    const beatmaker = await repo.findById(req.user.sub)
    if (!beatmaker) {
      return next(new AppError('not_found', 'Perfil no encontrado', 404))
    }
    const { password_hash, ...profile } = beatmaker
    res.json(profile)
  } catch (err) {
    next(err)
  }
}

// PATCH /me/profile
export const handleUpdateProfile = async (req, res, next) => {
  try {
    const allowedFields = ['display_name', 'bio', 'avatar_url', 'contact_email', 'whatsapp', 'social_links']
    const updates = {}
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field]
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.json({ message: 'Nada que actualizar' })
    }

    const updated = await repo.update(req.user.sub, updates)
    const { password_hash, ...profile } = updated
    res.json(profile)
  } catch (err) {
    next(err)
  }
}

// GET /public/stores/:slug
export const handleGetStore = async (req, res, next) => {
  try {
    const store = await repo.getStoreBySlug(req.params.slug)
    if (!store) {
      return next(new AppError('not_found', 'Tienda no encontrada', 404))
    }
    res.json(store)
  } catch (err) {
    next(err)
  }
}
