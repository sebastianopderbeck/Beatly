import { db } from '../../db/connection.js'

export const findPublished = async ({ category, beatmaker, min_price, max_price, bpm_min, bpm_max, sort, page, page_size }) => {
  let query = db('beats')
    .select(
      'beats.*',
      'categories.slug as category_slug',
      'categories.label as category_label',
      'beatmakers.slug as beatmaker_slug',
      'beatmakers.display_name as beatmaker_display_name',
    )
    .join('categories', 'beats.category_id', 'categories.id')
    .join('beatmakers', 'beats.beatmaker_id', 'beatmakers.id')
    .where('beats.status', 'published')
    .andWhere('beatmakers.status', 'active')

  if (category) {
    const slugs = category.split(',').map((s) => s.trim())
    query = query.whereIn('categories.slug', slugs)
  }

  if (beatmaker) {
    query = query.where('beatmakers.slug', beatmaker)
  }

  if (bpm_min) query = query.where('beats.bpm', '>=', bpm_min)
  if (bpm_max) query = query.where('beats.bpm', '<=', bpm_max)

  // Price filtering via subquery on licenses
  if (min_price || max_price) {
    query = query.whereExists(function () {
      let sub = this.select(db.raw(1))
        .from('licenses')
        .whereRaw('licenses.beat_id = beats.id')
        .andWhere('licenses.is_active', true)
      if (min_price) sub = sub.andWhere('licenses.price_amount', '>=', min_price)
      if (max_price) sub = sub.andWhere('licenses.price_amount', '<=', max_price)
    })
  }

  // Count total before pagination
  const countQuery = query.clone().clearSelect().clearOrder().count('beats.id as total').first()

  // Sorting
  const sortMap = {
    newest: ['beats.published_at', 'desc'],
    price_asc: [db.raw('(SELECT MIN(price_amount) FROM licenses WHERE licenses.beat_id = beats.id AND licenses.is_active = true)'), 'asc'],
    price_desc: [db.raw('(SELECT MIN(price_amount) FROM licenses WHERE licenses.beat_id = beats.id AND licenses.is_active = true)'), 'desc'],
  }
  const [sortCol, sortDir] = sortMap[sort] || sortMap.newest
  query = query.orderBy(sortCol, sortDir)

  // Pagination
  const offset = (page - 1) * page_size
  query = query.limit(page_size).offset(offset)

  const [items, countResult] = await Promise.all([query, countQuery])
  const total = parseInt(countResult?.total || '0', 10)

  return { items, page, page_size, total }
}

export const findByBeatmakerAndSlug = (beatmakerSlug, beatSlug) =>
  db('beats')
    .select('beats.*', 'categories.slug as category_slug', 'categories.label as category_label')
    .join('categories', 'beats.category_id', 'categories.id')
    .join('beatmakers', 'beats.beatmaker_id', 'beatmakers.id')
    .where('beatmakers.slug', beatmakerSlug)
    .andWhere('beats.slug', beatSlug)
    .andWhere('beats.status', 'published')
    .first()

export const findByBeatmakerId = (beatmakerId, { status, page, page_size }) => {
  let query = db('beats')
    .select('beats.*', 'categories.slug as category_slug', 'categories.label as category_label')
    .join('categories', 'beats.category_id', 'categories.id')
    .where('beats.beatmaker_id', beatmakerId)

  if (status) query = query.andWhere('beats.status', status)

  return query.orderBy('beats.created_at', 'desc').limit(page_size).offset((page - 1) * page_size)
}

export const findById = (id) => db('beats').where({ id }).first()

export const create = (data) => db('beats').insert(data).returning('*').then((r) => r[0])

export const update = (id, data) =>
  db('beats')
    .where({ id })
    .update({ ...data, updated_at: db.fn.now() })
    .returning('*')
    .then((r) => r[0])

export const countByBeatmakerAndSlugPrefix = (beatmakerId, slugPrefix) =>
  db('beats')
    .where('beatmaker_id', beatmakerId)
    .andWhere('slug', 'like', `${slugPrefix}%`)
    .count('id as total')
    .first()
    .then((r) => parseInt(r.total, 10))

export const getLicensesForBeat = (beatId) =>
  db('licenses').where({ beat_id: beatId, is_active: true }).orderBy('price_amount', 'asc')

export const getLicensesForBeats = (beatIds) =>
  db('licenses').whereIn('beat_id', beatIds).andWhere('is_active', true).orderBy('price_amount', 'asc')

export const hasActiveReservations = (beatId) =>
  db('reservations')
    .where({ beat_id: beatId })
    .whereNot('status', 'cancelled')
    .count('id as total')
    .first()
    .then((r) => parseInt(r.total, 10) > 0)

export const deleteById = (id) => db('beats').where({ id }).del()
