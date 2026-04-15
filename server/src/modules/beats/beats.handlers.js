import { randomUUID } from 'crypto'
import * as repo from './beats.repository.js'
import { storage } from '../../storage/index.js'
import { AppError } from '../../middleware/error-handler.js'

export const handleGetCatalog = async (req, res, next) => {
  try {
    const result = await repo.findPublished(req.query)

    // Attach licenses to each beat
    const beatIds = result.items.map((b) => b.id)
    const allLicenses = beatIds.length ? await repo.getLicensesForBeats(beatIds) : []
    const licensesByBeat = allLicenses.reduce((acc, lic) => {
      ;(acc[lic.beat_id] = acc[lic.beat_id] || []).push(lic)
      return acc
    }, {})

    const items = result.items.map((beat) => ({
      id: beat.id,
      title: beat.title,
      slug: beat.slug,
      bpm: beat.bpm,
      cover_url: beat.cover_url,
      preview_url: beat.preview_url,
      category: { slug: beat.category_slug, label: beat.category_label },
      beatmaker: { slug: beat.beatmaker_slug, display_name: beat.beatmaker_display_name },
      licenses: (licensesByBeat[beat.id] || []).map((l) => ({
        id: l.id,
        type: l.type,
        price_amount: parseFloat(l.price_amount),
        price_currency: l.price_currency,
      })),
    }))

    res.json({ items, page: result.page, page_size: result.page_size, total: result.total })
  } catch (err) {
    next(err)
  }
}

export const handleGetBeatDetail = async (req, res, next) => {
  try {
    const beat = await repo.findByBeatmakerAndSlug(req.params.beatmakerSlug, req.params.beatSlug)
    if (!beat) {
      throw new AppError('beat_not_found', 'Beat no encontrado', 404)
    }

    const licenses = await repo.getLicensesForBeat(beat.id)

    res.json({
      ...beat,
      // Never expose master_storage_key
      master_storage_key: undefined,
      licenses: licenses.map((l) => ({
        id: l.id,
        type: l.type,
        price_amount: parseFloat(l.price_amount),
        price_currency: l.price_currency,
        description: l.description,
      })),
    })
  } catch (err) {
    next(err)
  }
}

export const handleGetMyBeats = async (req, res, next) => {
  try {
    const { status, page = 1, page_size = 20 } = req.query
    const beats = await repo.findByBeatmakerId(req.user.sub, {
      status,
      page: parseInt(page, 10),
      page_size: parseInt(page_size, 10),
    })
    res.json(beats)
  } catch (err) {
    next(err)
  }
}

export const handleCreateBeat = async (req, res, next) => {
  try {
    const baseSlug = req.body.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')

    const {
      title,
      category_id,
      bpm,
      cover_upload_id,
      master_upload_id,
      preview_start_seconds,
      preview_finish_seconds,
    } = req.body

    const beatmakerId = req.user.sub

    // Ensure unique slug per beatmaker
    const existing = await repo.countByBeatmakerAndSlugPrefix(beatmakerId, baseSlug)
    const slug = existing > 0 ? `${baseSlug}-${existing + 1}` : baseSlug

    // We use a temporary ID to build storage keys, then replace after insert
    const tempBeatId = randomUUID()

    // Resolve master storage key
    let masterStorageKey = `masters/${beatmakerId}/${tempBeatId}/master.mp3`
    if (master_upload_id) {
      const srcMp3 = `uploads/${master_upload_id}/original.mp3`
      const srcWav = `uploads/${master_upload_id}/original.wav`
      const mp3Exists = await storage.exists(srcMp3)
      const actualSrc = mp3Exists ? srcMp3 : srcWav

      if (await storage.exists(actualSrc)) {
        await storage.move(actualSrc, masterStorageKey)
      }
    }

    // Resolve cover URL
    let coverUrl = ''
    if (cover_upload_id) {
      const extensions = ['.jpg', '.jpeg', '.png', '.webp']
      for (const ext of extensions) {
        const srcKey = `uploads/${cover_upload_id}/cover${ext}`
        if (await storage.exists(srcKey)) {
          const destKey = `covers/${beatmakerId}/${tempBeatId}/cover${ext}`
          const result = await storage.move(srcKey, destKey)
          coverUrl = result.url
          break
        }
      }
    }

    // Generate preview by copying master to a public preview path
    let previewUrl = ''
    if (await storage.exists(masterStorageKey)) {
      const previewKey = `previews/${beatmakerId}/${tempBeatId}/preview.mp3`
      const result = await storage.copy(masterStorageKey, previewKey)
      previewUrl = result.url
    }

    const beat = await repo.create({
      title,
      category_id,
      bpm,
      beatmaker_id: beatmakerId,
      slug,
      status: 'draft',
      cover_url: coverUrl,
      preview_url: previewUrl,
      master_storage_key: masterStorageKey,
      preview_start_seconds: preview_start_seconds || 30,
      preview_finish_seconds: preview_finish_seconds || (preview_start_seconds || 30) + 15,
    })

    // Create licenses if provided
    if (req.body.licenses?.length) {
      const { db } = await import('../../db/connection.js')
      await db('licenses').insert(
        req.body.licenses.map((l) => ({
          beat_id: beat.id,
          type: l.type,
          price_amount: l.price_amount,
          price_currency: l.price_currency || 'ARS',
          description: l.description || null,
        })),
      )
    }

    // Return the beat with latest data
    const freshBeat = await repo.findById(beat.id)
    res.status(201).json(freshBeat)
  } catch (err) {
    console.error('[handleCreateBeat] Error:', err.message, err.code, err.detail)
    next(err)
  }
}

export const handleUpdateBeat = async (req, res, next) => {
  try {
    const beat = await repo.findById(req.params.id)
    if (!beat) throw new AppError('beat_not_found', 'Beat no encontrado', 404)
    if (beat.beatmaker_id !== req.user.sub) throw new AppError('forbidden', 'No es tu beat', 403)
    if (beat.status === 'sold_exclusive')
      throw new AppError('beat_sold', 'No se puede editar un beat vendido como exclusivo', 422)

    const updated = await repo.update(req.params.id, req.body)
    res.json(updated)
  } catch (err) {
    next(err)
  }
}

export const handlePublishBeat = async (req, res, next) => {
  try {
    const beat = await repo.findById(req.params.id)
    if (!beat) throw new AppError('beat_not_found', 'Beat no encontrado', 404)
    if (beat.beatmaker_id !== req.user.sub) throw new AppError('forbidden', 'No es tu beat', 403)

    const licenses = await repo.getLicensesForBeat(beat.id)
    if (!licenses.length) {
      throw new AppError(
        'beat_not_publishable',
        'El beat necesita al menos una licencia activa para publicarse.',
        422,
        'licenses',
      )
    }

    const updated = await repo.update(beat.id, {
      status: 'published',
      published_at: new Date(),
    })

    res.json(updated)
  } catch (err) {
    next(err)
  }
}

export const handleUnpublishBeat = async (req, res, next) => {
  try {
    const beat = await repo.findById(req.params.id)
    if (!beat) throw new AppError('beat_not_found', 'Beat no encontrado', 404)
    if (beat.beatmaker_id !== req.user.sub) throw new AppError('forbidden', 'No es tu beat', 403)

    const updated = await repo.update(beat.id, { status: 'unpublished' })
    res.json(updated)
  } catch (err) {
    next(err)
  }
}

export const handleDeleteBeat = async (req, res, next) => {
  try {
    const beat = await repo.findById(req.params.id)
    if (!beat) throw new AppError('beat_not_found', 'Beat no encontrado', 404)
    if (beat.beatmaker_id !== req.user.sub) throw new AppError('forbidden', 'No es tu beat', 403)

    if (beat.status === 'published') {
      throw new AppError(
        'beat_published',
        'Despublicá el beat antes de eliminarlo.',
        422,
      )
    }
    if (beat.status === 'sold_exclusive') {
      throw new AppError(
        'beat_sold',
        'No se puede eliminar un beat vendido como exclusivo.',
        422,
      )
    }

    const hasReservations = await repo.hasActiveReservations(beat.id)
    if (hasReservations) {
      throw new AppError(
        'beat_has_reservations',
        'No se puede eliminar un beat con reservas activas.',
        422,
      )
    }

    // Clean up storage files
    if (beat.master_storage_key) await storage.delete(beat.master_storage_key)
    if (beat.preview_url) {
      const previewKey = beat.preview_url.replace('/api/v1/public/files/', '')
      await storage.delete(previewKey)
    }
    if (beat.cover_url) {
      const coverKey = beat.cover_url.replace('/api/v1/public/files/', '')
      await storage.delete(coverKey)
    }

    await repo.deleteById(beat.id)
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}

