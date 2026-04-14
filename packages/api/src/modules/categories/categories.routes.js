import { Router } from 'express'
import { categorySchemas } from '@beat-maker/shared'
import { validate } from '../../middleware/validate.js'
import { authenticateToken, authorizeRole } from '../../middleware/auth.js'
import {
  handleGetPublicCategories,
  handleGetAdminCategories,
  handleCreateCategory,
  handleUpdateCategory,
} from './categories.handlers.js'

export const publicCategoriesRouter = Router()
publicCategoriesRouter.get('/', handleGetPublicCategories)

export const adminCategoriesRouter = Router()
adminCategoriesRouter.use(authenticateToken, authorizeRole('platform_admin'))
adminCategoriesRouter.get('/', handleGetAdminCategories)
adminCategoriesRouter.post('/', validate(categorySchemas.createCategoryBody), handleCreateCategory)
adminCategoriesRouter.patch(
  '/:id',
  validate(categorySchemas.updateCategoryBody),
  handleUpdateCategory,
)
