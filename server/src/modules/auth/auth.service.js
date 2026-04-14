import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'
import { env } from '../../config/env.js'
import { AppError } from '../../middleware/error-handler.js'
import {
  findUserByEmail,
  createBeatmaker,
  createBuyer,
  saveRefreshToken,
  findRefreshToken,
  revokeRefreshToken,
  hashToken,
} from './auth.repository.js'

const BCRYPT_ROUNDS = 12

const generateSlug = (name) =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const signAccessToken = (user, role) =>
  jwt.sign({ sub: user.id, role, email: user.email }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  })

const generateRefreshToken = () => crypto.randomBytes(32).toString('hex')

const createTokenPair = async (user, role, userAgent) => {
  const accessToken = signAccessToken(user, role)
  const refreshToken = generateRefreshToken()

  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + env.refreshTokenExpiresDays)

  await saveRefreshToken({
    userId: user.id,
    userRole: role,
    tokenHash: hashToken(refreshToken),
    expiresAt,
    userAgent,
  })

  return { accessToken, refreshToken }
}

const sanitizeBeatmaker = ({ password_hash, ...rest }) => rest
const sanitizeBuyer = ({ password_hash, ...rest }) => rest

export const login = async ({ email, password, role }, userAgent) => {
  const user = await findUserByEmail(email, role)

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new AppError('invalid_credentials', 'Credenciales inválidas', 401)
  }

  if (role === 'beatmaker' && user.status === 'suspended') {
    throw new AppError('account_suspended', 'Tu cuenta está suspendida', 403)
  }

  const { accessToken, refreshToken } = await createTokenPair(user, role, userAgent)

  const sanitize = role === 'beatmaker' ? sanitizeBeatmaker : sanitizeBuyer
  return { token: accessToken, refreshToken, role, profile: sanitize(user) }
}

export const registerBeatmaker = async (data, userAgent) => {
  const existing = await findUserByEmail(data.email, 'beatmaker')
  if (existing) {
    throw new AppError('email_taken', 'El email ya está registrado', 409)
  }

  const passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS)
  const slug = generateSlug(data.display_name)

  const beatmaker = await createBeatmaker({
    email: data.email,
    password_hash: passwordHash,
    display_name: data.display_name,
    slug,
    contact_email: data.contact_email,
    whatsapp_number: data.whatsapp_number || null,
  })

  const { accessToken, refreshToken } = await createTokenPair(beatmaker, 'beatmaker', userAgent)
  return { token: accessToken, refreshToken, beatmaker: sanitizeBeatmaker(beatmaker) }
}

export const registerBuyerAccount = async (data, userAgent) => {
  const existing = await findUserByEmail(data.email, 'buyer')
  if (existing) {
    throw new AppError('email_taken', 'El email ya está registrado', 409)
  }

  const passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS)

  const buyer = await createBuyer({
    email: data.email,
    password_hash: passwordHash,
    display_name: data.display_name || null,
  })

  const { accessToken, refreshToken } = await createTokenPair(buyer, 'buyer', userAgent)
  return { token: accessToken, refreshToken, buyer: sanitizeBuyer(buyer) }
}

export const refresh = async (rawRefreshToken, userAgent) => {
  const tokenHash = hashToken(rawRefreshToken)
  const stored = await findRefreshToken(tokenHash)

  if (!stored) {
    throw new AppError('token_invalid', 'Refresh token inválido o expirado', 401)
  }

  // Rotate: revoke old, issue new
  await revokeRefreshToken(tokenHash)

  const user = await findUserByEmail(null, stored.user_role)
    // We need to find by ID instead
    || null

  // Find user by ID based on role
  const { db: dbConn } = await import('../../db/connection.js')
  const tableMap = { beatmaker: 'beatmakers', buyer: 'buyers', platform_admin: 'platform_admins' }
  const foundUser = await dbConn(tableMap[stored.user_role]).where({ id: stored.user_id }).first()

  if (!foundUser) {
    throw new AppError('user_not_found', 'Usuario no encontrado', 401)
  }

  const { accessToken, refreshToken } = await createTokenPair(
    foundUser,
    stored.user_role,
    userAgent,
  )

  return { token: accessToken, refreshToken }
}

export const logout = async (rawRefreshToken) => {
  if (rawRefreshToken) {
    await revokeRefreshToken(hashToken(rawRefreshToken))
  }
}
