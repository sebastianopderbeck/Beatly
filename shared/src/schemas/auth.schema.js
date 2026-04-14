import { z } from 'zod'
import { ROLES } from '../constants/index.js'

const loginBody = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum([ROLES.BEATMAKER, ROLES.BUYER, ROLES.PLATFORM_ADMIN]),
})

const registerBeatmakerBody = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  display_name: z.string().min(2).max(60),
  contact_email: z.string().email(),
  whatsapp_number: z
    .string()
    .regex(/^\+[1-9]\d{6,14}$/, 'Formato E.164 requerido')
    .optional(),
})

const registerBuyerBody = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  display_name: z.string().min(2).max(60).optional(),
})

export const authSchemas = {
  loginBody,
  registerBeatmakerBody,
  registerBuyerBody,
}
