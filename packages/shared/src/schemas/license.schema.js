import { z } from 'zod'
import { LICENSE_TYPES, CURRENCIES } from '../constants/index.js'

const createLicenseBody = z.object({
  type: z.enum(Object.values(LICENSE_TYPES)),
  price_amount: z.number().positive(),
  price_currency: z.enum(Object.values(CURRENCIES)).default(CURRENCIES.ARS),
  description: z.string().max(500).optional(),
})

const updateLicenseBody = z.object({
  price_amount: z.number().positive().optional(),
  price_currency: z.enum(Object.values(CURRENCIES)).optional(),
  description: z.string().max(500).optional(),
  is_active: z.boolean().optional(),
})

const createPresetBody = z.object({
  name: z.string().min(1).max(60),
  items: z
    .array(
      z.object({
        type: z.enum(Object.values(LICENSE_TYPES)),
        price_amount: z.number().positive(),
        price_currency: z.enum(Object.values(CURRENCIES)).default(CURRENCIES.ARS),
        description: z.string().max(500).optional(),
      }),
    )
    .min(1)
    .max(3),
  is_default: z.boolean().default(false),
})

export const licenseSchemas = {
  createLicenseBody,
  updateLicenseBody,
  createPresetBody,
}
