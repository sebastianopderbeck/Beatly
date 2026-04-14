import { db } from '../../db/connection.js'

export const findById = (id) => db('beatmakers').where({ id }).first()

export const findBySlug = (slug) => db('beatmakers').where({ slug }).first()

export const findByEmail = (email) => db('beatmakers').where({ email }).first()

export const update = (id, data) =>
  db('beatmakers')
    .where({ id })
    .update({ ...data, updated_at: db.fn.now() })
    .returning('*')
    .then((r) => r[0])

export const getSocialLinks = (beatmakerId) =>
  db('beatmakers').where({ id: beatmakerId }).select('social_links').first()

// Store projection: beatmaker profile + published beats
export const getStoreBySlug = async (slug) => {
  const beatmaker = await db('beatmakers')
    .where({ slug, status: 'active' })
    .select('id', 'display_name', 'slug', 'bio', 'avatar_url', 'social_links')
    .first()

  if (!beatmaker) return null

  const beats = await db('beats')
    .select(
      'beats.id',
      'beats.title',
      'beats.slug',
      'beats.cover_url',
      'beats.bpm',
      'beats.status',
      'beats.published_at',
      'categories.slug as category_slug',
      'categories.label as category_label',
    )
    .join('categories', 'beats.category_id', 'categories.id')
    .where('beats.beatmaker_id', beatmaker.id)
    .andWhere('beats.status', 'published')
    .orderBy('beats.published_at', 'desc')

  // Attach licenses to each beat
  const beatIds = beats.map((b) => b.id)
  const licenses =
    beatIds.length > 0
      ? await db('licenses').whereIn('beat_id', beatIds).andWhere('is_active', true).orderBy('price_amount', 'asc')
      : []

  const licensesByBeat = licenses.reduce((acc, l) => {
    acc[l.beat_id] = acc[l.beat_id] || []
    acc[l.beat_id].push(l)
    return acc
  }, {})

  const beatsWithLicenses = beats.map((b) => ({
    ...b,
    licenses: licensesByBeat[b.id] || [],
    min_price: licensesByBeat[b.id]?.[0]?.price_amount || null,
    min_price_currency: licensesByBeat[b.id]?.[0]?.price_currency || null,
  }))

  return { beatmaker, beats: beatsWithLicenses }
}
