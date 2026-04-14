import { db } from '../../db/connection.js'

export const create = (data) => db('reservations').insert(data).returning('*').then((r) => r[0])

export const findById = (id) => db('reservations').where({ id }).first()

export const findByBeatmakerId = (beatmakerId, { status, page, page_size }) => {
  let query = db('reservations')
    .select(
      'reservations.*',
      'beats.title as beat_title',
      'beats.slug as beat_slug',
      'beats.cover_url as beat_cover_url',
    )
    .join('beats', 'reservations.beat_id', 'beats.id')
    .where('reservations.beatmaker_id', beatmakerId)

  if (status) query = query.andWhere('reservations.status', status)

  return query
    .orderBy('reservations.created_at', 'desc')
    .limit(page_size)
    .offset((page - 1) * page_size)
}

export const updateStatus = (id, { status, status_notes }) =>
  db('reservations')
    .where({ id })
    .update({ status, status_notes, updated_at: db.fn.now() })
    .returning('*')
    .then((r) => r[0])
