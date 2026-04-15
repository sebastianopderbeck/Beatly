const API_BASE = '/api/v1'

let accessToken = null

export const setAccessToken = (token) => {
  accessToken = token
}

export const getAccessToken = () => accessToken

const request = async (path, options = {}) => {
  const isFormData = options.body instanceof FormData
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...options.headers,
  }

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  })

  // Try refresh on 401
  if (response.status === 401 && accessToken) {
    const refreshed = await tryRefresh()
    if (refreshed) {
      headers.Authorization = `Bearer ${accessToken}`
      const retryResponse = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers,
        credentials: 'include',
      })
      return handleResponse(retryResponse)
    }
  }

  return handleResponse(response)
}

const handleResponse = async (response) => {
  if (response.status === 204) return null

  const data = await response.json()

  if (!response.ok) {
    const error = new Error(data.error?.message || 'Error desconocido')
    error.code = data.error?.code
    error.status = response.status
    error.field = data.error?.field
    throw error
  }

  return data
}

const tryRefresh = async () => {
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
    if (res.ok) {
      const data = await res.json()
      accessToken = data.token
      return true
    }
    accessToken = null
    return false
  } catch {
    accessToken = null
    return false
  }
}

// === Public API ===

export const publicApi = {
  getCatalog: (params) => {
    const query = new URLSearchParams(params).toString()
    return request(`/public/catalog?${query}`)
  },
  getCategories: () => request('/public/categories'),
  getBeatDetail: (beatmakerSlug, beatSlug) =>
    request(`/public/beats/${beatmakerSlug}/${beatSlug}`),
  getStore: (slug) => request(`/public/stores/${slug}`),
  createReservation: (body) =>
    request('/public/reservations', { method: 'POST', body: JSON.stringify(body) }),
}

// === Auth API ===

export const authApi = {
  login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  registerBeatmaker: (body) =>
    request('/auth/register/beatmaker', { method: 'POST', body: JSON.stringify(body) }),
  registerBuyer: (body) =>
    request('/auth/register/buyer', { method: 'POST', body: JSON.stringify(body) }),
  refresh: () => request('/auth/refresh', { method: 'POST' }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me'),
}

// === Beatmaker API ===

export const beatmakerApi = {
  uploadAudio: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return request('/me/beats/uploads/audio', { method: 'POST', body: formData })
  },
  uploadCover: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return request('/me/beats/uploads/cover', { method: 'POST', body: formData })
  },
  getMyBeats: (params) => {
    const query = new URLSearchParams(params).toString()
    return request(`/me/beats?${query}`)
  },
  createBeat: (body) => request('/me/beats', { method: 'POST', body: JSON.stringify(body) }),
  updateBeat: (id, body) =>
    request(`/me/beats/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  publishBeat: (id) => request(`/me/beats/${id}/publish`, { method: 'POST' }),
  unpublishBeat: (id) => request(`/me/beats/${id}/unpublish`, { method: 'POST' }),
  deleteBeat: (id) => request(`/me/beats/${id}`, { method: 'DELETE' }),
  getMyReservations: (params) => {
    const query = new URLSearchParams(params).toString()
    return request(`/me/reservations?${query}`)
  },
  updateReservationStatus: (id, body) =>
    request(`/me/reservations/${id}/status`, { method: 'PATCH', body: JSON.stringify(body) }),
}
