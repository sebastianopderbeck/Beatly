import { z } from 'zod'

const createCategoryBody = z.object({
  slug: z
    .string()
    .min(2)
    .max(30)
    .regex(/^[a-z0-9-]+$/, 'Solo minúsculas, números y guiones'),
  label: z.string().min(1).max(30),
})

const updateCategoryBody = z.object({
  label: z.string().min(1).max(30).optional(),
  is_active: z.boolean().optional(),
})

export const categorySchemas = {
  createCategoryBody,
  updateCategoryBody,
}
