import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { AppError } from './error-handler.js'

export const authenticateToken = (req, _res, next) => {
  const authHeader = req.headers.authorization
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null

  if (!token) {
    return next(new AppError('auth_required', 'Se requiere autenticación', 401))
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret)
    req.user = {
      sub: payload.sub,
      role: payload.role,
      email: payload.email,
    }
    next()
  } catch (_err) {
    return next(new AppError('token_invalid', 'Token inválido o expirado', 401))
  }
}

export const authorizeRole =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError('forbidden', 'No tenés permiso para esta acción', 403))
    }
    next()
  }
