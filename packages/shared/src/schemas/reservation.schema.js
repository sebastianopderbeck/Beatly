import { z } from 'zod'
import { CONTACT_CHANNELS, RESERVATION_STATUS } from '../constants/index.js'

const createReservationBody = z.object({
  beat_id: z.string().uuid(),
  license_id: z.string().uuid(),
  buyer_name: z.string().min(1).max(100),
  buyer_contact_channel: z.enum(Object.values(CONTACT_CHANNELS)),
  buyer_contact_value: z.string().min(1).max(200),
  buyer_message: z.string().max(1000).optional(),
})

const updateReservationStatusBody = z.object({
  status: z.enum([
    RESERVATION_STATUS.CONTACTED,
    RESERVATION_STATUS.CONFIRMED,
    RESERVATION_STATUS.CANCELLED,
  ]),
  status_notes: z.string().max(500).optional(),
})

export const reservationSchemas = {
  createReservationBody,
  updateReservationStatusBody,
}
