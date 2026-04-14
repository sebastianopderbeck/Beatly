import { z } from 'zod'
import { SOCIAL_PLATFORMS, LIMITS } from '../constants/index.js'

const socialLink = z.object({
  platform: z.enum(Object.values(SOCIAL_PLATFORMS)),
  url: z.string().url(),
  label: z.string().max(30).optional(),
})

const updateProfileBody = z.object({
  display_name: z.string().min(2).max(60).optional(),
  slug: z
    .string()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, 'Solo minúsculas, números y guiones')
    .optional(),
  bio: z.string().max(500).optional(),
  avatar_url: z.string().url().optional(),
  contact_email: z.string().email().optional(),
  whatsapp_number: z
    .string()
    .regex(/^\+[1-9]\d{6,14}$/, 'Formato E.164 requerido')
    .optional(),
  social_links: z.array(socialLink).max(LIMITS.MAX_SOCIAL_LINKS).optional(),
})

export const beatmakerSchemas = {
  socialLink,
  updateProfileBody,
}
