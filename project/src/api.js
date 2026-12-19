const frontendHost = window.location.hostname || '127.0.0.1'

export const API_ORIGIN = import.meta.env.VITE_API_URL || `http://${frontendHost}:8000`
export const API_URL = `${API_ORIGIN}/api`
export const AUTH_API_URL = `${API_URL}/auth`

export function mediaUrl(path) {
  if (!path) return null
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  return `${API_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`
}
