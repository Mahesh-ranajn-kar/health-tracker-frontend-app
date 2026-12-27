import axios from 'axios'
import { reportUnauthorized } from '../auth/sessionExpiry.js'
import { reportServerUnavailable, markServerReachable } from './serverStatus.js'

const baseUrl = import.meta.env.PROD
  ? ''
  : (import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:7070').replace(/\/+$/, '')

const api = axios.create({
  baseURL: `${baseUrl}/api`,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  // A wrong password or OTP is a normal login error, not an expired session.
  const path = (config.url || '').split('?')[0]
  const isAuth = /(?:^|\/)auth\/(?:login|signup|verify-otp|forgot-password|verify-reset-otp|reset-password)\/?$/.test(path)
  const token = isAuth ? null : localStorage.getItem('token')
  config.sessionToken = token
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  response => {
    markServerReachable()

    return response
  },

  error => {
    if (!error.response) {

      // Network error or backend unreachable
      if (error.code === 'ERR_NETWORK') {
        reportServerUnavailable()
      }

    } else {

      // Server is reachable
      markServerReachable()

      // Existing session expiration handling
      if (error.response.status === 401) {
        reportUnauthorized(error.config?.sessionToken)
      }
    }

    return Promise.reject(error)
  }
)

export default api
