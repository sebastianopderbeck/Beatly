import { login, registerBeatmaker, registerBuyerAccount, refresh, logout } from './auth.service.js'

const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/api/v1/auth',
  maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
}

export const handleLogin = async (req, res, next) => {
  try {
    const result = await login(req.body, req.headers['user-agent'])
    res.cookie('refresh_token', result.refreshToken, REFRESH_COOKIE_OPTIONS)
    res.json({ token: result.token, role: result.role, profile: result.profile })
  } catch (err) {
    next(err)
  }
}

export const handleRegisterBeatmaker = async (req, res, next) => {
  try {
    const result = await registerBeatmaker(req.body, req.headers['user-agent'])
    res.cookie('refresh_token', result.refreshToken, REFRESH_COOKIE_OPTIONS)
    res.status(201).json({ token: result.token, beatmaker: result.beatmaker })
  } catch (err) {
    next(err)
  }
}

export const handleRegisterBuyer = async (req, res, next) => {
  try {
    const result = await registerBuyerAccount(req.body, req.headers['user-agent'])
    res.cookie('refresh_token', result.refreshToken, REFRESH_COOKIE_OPTIONS)
    res.status(201).json({ token: result.token, buyer: result.buyer })
  } catch (err) {
    next(err)
  }
}

export const handleRefresh = async (req, res, next) => {
  try {
    const rawToken = req.cookies?.refresh_token
    if (!rawToken) {
      return res.status(401).json({ error: { code: 'no_refresh_token', message: 'No refresh token' } })
    }
    const result = await refresh(rawToken, req.headers['user-agent'])
    res.cookie('refresh_token', result.refreshToken, REFRESH_COOKIE_OPTIONS)
    res.json({ token: result.token })
  } catch (err) {
    next(err)
  }
}

export const handleLogout = async (req, res, next) => {
  try {
    const rawToken = req.cookies?.refresh_token
    await logout(rawToken)
    res.clearCookie('refresh_token', { path: '/api/v1/auth' })
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}

export const handleMe = async (req, res) => {
  res.json({ user: req.user })
}
