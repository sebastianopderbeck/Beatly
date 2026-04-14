import * as repo from './categories.repository.js'
import { AppError } from '../../middleware/error-handler.js'

export const handleGetPublicCategories = async (_req, res, next) => {
  try {
    const categories = await repo.findAllActive()
    res.json(categories.map(({ id, slug, label }) => ({ id, slug, label })))
  } catch (err) {
    next(err)
  }
}

export const handleGetAdminCategories = async (_req, res, next) => {
  try {
    const categories = await repo.findAll()
    res.json(categories)
  } catch (err) {
    next(err)
  }
}

export const handleCreateCategory = async (req, res, next) => {
  try {
    const existing = await repo.findBySlug(req.body.slug)
    if (existing) {
      throw new AppError('category_slug_taken', 'El slug ya existe', 409)
    }
    const category = await repo.create(req.body)
    res.status(201).json(category)
  } catch (err) {
    next(err)
  }
}

export const handleUpdateCategory = async (req, res, next) => {
  try {
    const category = await repo.update(req.params.id, req.body)
    if (!category) {
      throw new AppError('category_not_found', 'Categoría no encontrada', 404)
    }
    res.json(category)
  } catch (err) {
    next(err)
  }
}
