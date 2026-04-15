import { z } from 'zod'
import { BEAT_STATUS, LIMITS } from '../constants/index.js'

const createBeatBody = z.object({
  title: z.string().min(1).max(120),
  category_id: z.string().uuid(),
  bpm: z.number().int().min(LIMITS.MIN_BPM).max(LIMITS.MAX_BPM).optional(),
  cover_upload_id: z.string().uuid(),
  master_upload_id: z.string().uuid(),
  preview_start_seconds: z.number().int().min(0).default(LIMITS.DEFAULT_PREVIEW_START_SECONDS),
  preview_finish_seconds: z
    .number()
    .int()
    .min(0)
    .default(LIMITS.DEFAULT_PREVIEW_START_SECONDS + LIMITS.PREVIEW_DURATION_SECONDS),
  licenses: z
    .array(
      z.object({
        type: z.enum(['basic', 'premium', 'exclusive']),
        price_amount: z.number().positive(),
        price_currency: z.enum(['ARS', 'USD']).default('ARS'),
        description: z.string().max(500).optional(),
      }),
    )
    .min(0),
})

const updateBeatBody = z.object({
  title: z.string().min(1).max(120).optional(),
  category_id: z.string().uuid().optional(),
  bpm: z.number().int().min(LIMITS.MIN_BPM).max(LIMITS.MAX_BPM).optional().nullable(),
  preview_start_seconds: z.number().int().min(0).optional(),
  preview_finish_seconds: z.number().int().min(0).optional(),
})

const catalogQuery = z.object({
  category: z.string().optional(),
  beatmaker: z.string().optional(),
  min_price: z.coerce.number().min(0).optional(),
  max_price: z.coerce.number().min(0).optional(),
  bpm_min: z.coerce.number().int().min(LIMITS.MIN_BPM).optional(),
  bpm_max: z.coerce.number().int().max(LIMITS.MAX_BPM).optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  page_size: z.coerce
    .number()
    .int()
    .min(1)
    .max(LIMITS.MAX_PAGE_SIZE)
    .default(LIMITS.DEFAULT_PAGE_SIZE),
})

export const beatSchemas = {
  createBeatBody,
  updateBeatBody,
  catalogQuery,
}
