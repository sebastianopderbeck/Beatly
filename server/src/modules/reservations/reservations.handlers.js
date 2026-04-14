import { createReservation, updateReservationStatus } from './reservations.service.js'
import * as repo from './reservations.repository.js'

export const handleCreateReservation = async (req, res, next) => {
  try {
    const buyerAccountId = req.user?.sub || null
    const result = await createReservation({ ...req.body, buyer_account_id: buyerAccountId })
    res.status(201).json({
      id: result.reservation.id,
      status: result.reservation.status,
      contact_redirect_url: result.contact_redirect_url,
    })
  } catch (err) {
    next(err)
  }
}

export const handleGetMyReservations = async (req, res, next) => {
  try {
    const { status, page = 1, page_size = 20 } = req.query
    const reservations = await repo.findByBeatmakerId(req.user.sub, {
      status,
      page: parseInt(page, 10),
      page_size: parseInt(page_size, 10),
    })
    res.json(reservations)
  } catch (err) {
    next(err)
  }
}

export const handleUpdateReservationStatus = async (req, res, next) => {
  try {
    const updated = await updateReservationStatus(req.params.id, req.user.sub, req.body)
    res.json(updated)
  } catch (err) {
    next(err)
  }
}
