import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { authApi, setAccessToken } from '../services/api.js'

const AuthContext = createContext(null)

export const useAuth = () => useContext(AuthContext)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [role, setRole] = useState(null)
  const [loading, setLoading] = useState(true)

  // Try to refresh on mount
  useEffect(() => {
    const init = async () => {
      try {
        const data = await authApi.refresh()
        if (data?.token) {
          setAccessToken(data.token)
          const me = await authApi.me()
          setUser(me.user)
          setRole(me.user.role)
        }
      } catch {
        // Not logged in
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [])

  const login = useCallback(async ({ email, password, role: loginRole }) => {
    const data = await authApi.login({ email, password, role: loginRole })
    setAccessToken(data.token)
    setUser(data.profile)
    setRole(data.role)
    return data
  }, [])

  const registerBeatmaker = useCallback(async (body) => {
    const data = await authApi.registerBeatmaker(body)
    setAccessToken(data.token)
    setUser(data.beatmaker)
    setRole('beatmaker')
    return data
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // ignore
    }
    setAccessToken(null)
    setUser(null)
    setRole(null)
  }, [])

  const value = {
    user,
    role,
    loading,
    isAuthenticated: !!user,
    isBeatmaker: role === 'beatmaker',
    isAdmin: role === 'platform_admin',
    login,
    registerBeatmaker,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
