/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from 'react'
import { AUTH_API_URL } from '../api'

const AuthContext = createContext(null)
const API_URL = AUTH_API_URL

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [access, setAccess] = useState(() => localStorage.getItem('access'))
  const [refresh, setRefresh] = useState(() => localStorage.getItem('refresh'))
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadUser() {
      if (!access) {
        setLoading(false)
        return
      }
      const response = await fetch(`${API_URL}/me/`, {
        headers: { Authorization: `Bearer ${access}` },
      })
      if (response.ok) {
        setUser(await response.json())
      } else {
        logout()
      }
      setLoading(false)
    }
    loadUser()
    // Session loading is intentionally keyed only by the access token.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [access])

  function saveSession(data) {
    localStorage.setItem('access', data.access)
    localStorage.setItem('refresh', data.refresh)
    setAccess(data.access)
    setRefresh(data.refresh)
    setUser(data.user)
  }

  async function login(email, password) {
    const response = await fetch(`${API_URL}/login/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    const data = await response.json()
    if (!response.ok) throw new Error(data.detail || 'Login failed')
    localStorage.setItem('access', data.access)
    localStorage.setItem('refresh', data.refresh)
    setAccess(data.access)
    setRefresh(data.refresh)

    const profile = await fetch(`${API_URL}/me/`, {
      headers: { Authorization: `Bearer ${data.access}` },
    })
    if (profile.ok) setUser(await profile.json())
  }

  async function register(name, email, phone, password) {
    const response = await fetch(`${API_URL}/register/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, phone, password }),
    })
    const data = await response.json()
    if (!response.ok) {
      throw new Error(Object.values(data).flat().join(' '))
    }
    saveSession(data)
  }

  async function logout() {
    if (refresh) {
      await fetch(`${API_URL}/logout/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${access}` },
        body: JSON.stringify({ refresh }),
      }).catch(() => {})
    }
    localStorage.removeItem('access')
    localStorage.removeItem('refresh')
    setAccess(null)
    setRefresh(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, access, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
