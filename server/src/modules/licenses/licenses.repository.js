import { db } from '../../db/connection.js'

export const findByBeatId = (beatId) =>
  db('licenses').where({ beat_id: beatId }).orderBy('price_amount', 'asc')

export const findActiveByBeatId = (beatId) =>
  db('licenses').where({ beat_id: beatId, is_active: true }).orderBy('price_amount', 'asc')

export const findById = (id) => db('licenses').where({ id }).first()

export const create = (data) => db('licenses').insert(data).returning('*').then((r) => r[0])

export const update = (id, data) =>
  db('licenses')
    .where({ id })
    .update({ ...data, updated_at: db.fn.now() })
    .returning('*')
    .then((r) => r[0])

export const deactivate = (id) =>
  db('licenses')
    .where({ id })
    .update({ is_active: false, updated_at: db.fn.now() })
    .returning('*')
    .then((r) => r[0])

// License presets
export const findPresetsByBeatmaker = (beatmakerId) =>
  db('license_presets').where({ beatmaker_id: beatmakerId }).orderBy('created_at', 'desc')

export const createPreset = (data) =>
  db('license_presets').insert(data).returning('*').then((r) => r[0])

export const deletePreset = (id) => db('license_presets').where({ id }).del()

export const findPresetById = (id) => db('license_presets').where({ id }).first()
