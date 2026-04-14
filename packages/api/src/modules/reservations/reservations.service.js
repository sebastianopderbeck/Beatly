import { AppError } from '../../middleware/error-handler.js'
import * as repo from './reservations.repository.js'
import * as beatsRepo from '../beats/beats.repository.js'
import { db } from '../../db/connection.js'
import { RESERVATION_STATUS, LICENSE_TYPES, BEAT_STATUS } from '@beat-maker/shared'

const buildWhatsAppUrl = (beatmakerPhone, { beatTitle, categoryLabel, bpm, licenseType, price, currency, buyerName, buyerMessage }) => {
  const phone = beatmakerPhone.replace('+', '')
  const lines = [
    `Hola! Te escribo por el beat "${beatTitle}" (${categoryLabel}${bpm ? `, ${bpm}bpm` : ''}).`,
    `Quiero la licencia ${licenseType} (${price} ${currency}).`,
    buyerMessage ? `${buyerMessage}` : '',
    `— ${buyerName}`,
  ].filter(Boolean)

  const text = encodeURIComponent(lines.join('\n'))
  return `https://wa.me/${phone}?text=${text}`
}

export const createReservation = async (data) => {
  // Validate beat is published
  const beat = await beatsRepo.findById(data.beat_id)
  if (!beat || beat.status !== BEAT_STATUS.PUBLISHED) {
    throw new AppError('beat_not_available', 'El beat no está disponible', 422)
  }

  // Validate license is active
  const license = await db('licenses').where({ id: data.license_id, is_active: true }).first()
  if (!license || license.beat_id !== data.beat_id) {
    throw new AppError('license_not_available', 'La licencia no está disponible', 422)
  }

  // Get beatmaker info for contact
  const beatmaker = await db('beatmakers').where({ id: beat.beatmaker_id }).first()

  // Validate contact channel is available
  if (data.buyer_contact_channel === 'whatsapp' && !beatmaker.whatsapp_number) {
    throw new AppError('channel_not_available', 'Este beatmaker no recibe por WhatsApp', 422)
  }

  // Get category for WhatsApp message
  const category = await db('categories').where({ id: beat.category_id }).first()

  // Create reservation with snapshots
  const reservation = await repo.create({
    beat_id: data.beat_id,
    beatmaker_id: beat.beatmaker_id,
    license_id: data.license_id,
    license_type_snapshot: license.type,
    price_snapshot: license.price_amount,
    currency_snapshot: license.price_currency,
    buyer_name: data.buyer_name,
    buyer_contact_channel: data.buyer_contact_channel,
    buyer_contact_value: data.buyer_contact_value,
    buyer_message: data.buyer_message || null,
    buyer_account_id: data.buyer_account_id || null,
    status: RESERVATION_STATUS.PENDING,
  })

  // Build contact redirect URL
  let contactRedirectUrl = null
  if (data.buyer_contact_channel === 'whatsapp') {
    contactRedirectUrl = buildWhatsAppUrl(beatmaker.whatsapp_number, {
      beatTitle: beat.title,
      categoryLabel: category?.label || '',
      bpm: beat.bpm,
      licenseType: license.type,
      price: license.price_amount,
      currency: license.price_currency,
      buyerName: data.buyer_name,
      buyerMessage: data.buyer_message,
    })
  }

  // TODO: Send email notification to beatmaker (always, regardless of channel)

  return { reservation, contact_redirect_url: contactRedirectUrl }
}

export const updateReservationStatus = async (reservationId, beatmakerId, { status, status_notes }) => {
  const reservation = await repo.findById(reservationId)
  if (!reservation) throw new AppError('reservation_not_found', 'Reserva no encontrada', 404)
  if (reservation.beatmaker_id !== beatmakerId) {
    throw new AppError('forbidden', 'No es tu reserva', 403)
  }

  const updated = await repo.updateStatus(reservationId, { status, status_notes })

  // Handle exclusive confirmation: transition beat to sold_exclusive
  if (
    status === RESERVATION_STATUS.CONFIRMED &&
    reservation.license_type_snapshot === LICENSE_TYPES.EXCLUSIVE
  ) {
    await beatsRepo.update(reservation.beat_id, { status: BEAT_STATUS.SOLD_EXCLUSIVE })
    await db('licenses').where({ beat_id: reservation.beat_id }).update({ is_active: false })
  }

  return updated
}
