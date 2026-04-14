import { db } from '../../db/connection.js'
import crypto from 'crypto'

const tableForRole = (role) => {
  const map = {
    beatmaker: 'beatmakers',
    buyer: 'buyers',
    platform_admin: 'platform_admins',
  }
  return map[role]
}

export const findUserByEmail = (email, role) =>
  db(tableForRole(role)).where({ email }).first()

export const createBeatmaker = (data) =>
  db('beatmakers').insert(data).returning('*').then((rows) => rows[0])

export const createBuyer = (data) =>
  db('buyers').insert(data).returning('*').then((rows) => rows[0])

export const saveRefreshToken = ({ userId, userRole, tokenHash, expiresAt, userAgent }) =>
  db('refresh_tokens').insert({
    user_id: userId,
    user_role: userRole,
    token_hash: tokenHash,
    expires_at: expiresAt,
    user_agent: userAgent,
  })

export const findRefreshToken = (tokenHash) =>
  db('refresh_tokens')
    .where({ token_hash: tokenHash })
    .whereNull('revoked_at')
    .where('expires_at', '>', db.fn.now())
    .first()

export const revokeRefreshToken = (tokenHash) =>
  db('refresh_tokens').where({ token_hash: tokenHash }).update({ revoked_at: db.fn.now() })

export const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex')
