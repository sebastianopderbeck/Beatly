import { db } from '../../db/connection.js'

export const findAllActive = () => db('categories').where({ is_active: true }).orderBy('label')

export const findAll = () => db('categories').orderBy('label')

export const findBySlug = (slug) => db('categories').where({ slug }).first()

export const findById = (id) => db('categories').where({ id }).first()

export const create = (data) => db('categories').insert(data).returning('*').then((r) => r[0])

export const update = (id, data) =>
  db('categories').where({ id }).update(data).returning('*').then((r) => r[0])
