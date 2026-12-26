import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest'
import api from '../services/api.js'
import { authService } from '../auth/authService.js'
import { serverUnavailable } from '../services/serverStatus.js'
import {
  reportUnauthorized, resetSessionExpiry, clearSessionStorage,
  sessionExpiry, SESSION_EXPIRY_SECONDS
} from '../auth/sessionExpiry.js'

const originalAdapter = api.defaults.adapter
function httpError(status, config) {
  return Promise.reject({ config, response: { status, data: { message: 'test error' } } })
}
beforeEach(() => {
  localStorage.clear()
  resetSessionExpiry()
  serverUnavailable.value = false
})
afterEach(() => { api.defaults.adapter = originalAdapter; vi.restoreAllMocks() })

describe('Global API and session handling', () => {
  it('sends the bearer token for protected calls and opens only one 30-second popup on 401', async () => {
    localStorage.setItem('token', 'token1')
    const now = Date.now()
    api.defaults.adapter = config => {
      expect(config.headers.Authorization).toBe('Bearer token1')
      return httpError(401, config)
    }
    await expect(api.get('/settings')).rejects.toBeDefined()
    expect(sessionExpiry.active).toBe(true)
    expect(sessionExpiry.deadline - now).toBeGreaterThanOrEqual(SESSION_EXPIRY_SECONDS * 1000)
    const deadline = sessionExpiry.deadline
    await expect(api.get('/tweets')).rejects.toBeDefined()
    expect(sessionExpiry.deadline).toBe(deadline)
    clearSessionStorage()
    expect(localStorage.getItem('token')).toBeNull()
    expect(sessionExpiry.active).toBe(false)
  })

  it('does not send stale credentials or expire a session for any public auth operation', async () => {
    localStorage.setItem('token', 'old-token')
    api.defaults.adapter = config => {
      expect(config.headers.Authorization).toBeUndefined()
      return httpError(401, config)
    }
    for (const invoke of [
      () => authService.login({}), () => authService.register({}), () => authService.verifyOtp({}),
      () => authService.forgotPassword({}), () => authService.verifyResetOtp({}), () => authService.resetPassword({})
    ]) await expect(invoke()).rejects.toBeDefined()
    expect(sessionExpiry.active).toBe(false)
  })

  it('reports network errors, keeps the token, and clears the outage when an HTTP response returns', async () => {
    localStorage.setItem('token', 'token1')
    api.defaults.adapter = config => Promise.reject({ config, code: 'ERR_NETWORK' })
    await expect(api.get('/settings')).rejects.toBeDefined()
    expect(serverUnavailable.value).toBe(true)
    expect(localStorage.getItem('token')).toBe('token1')
    api.defaults.adapter = config => Promise.resolve({ status: 200, config, data: { success: true } })
    await api.get('/settings')
    expect(serverUnavailable.value).toBe(false)
  })

  it('ignores stale token responses and does not expire sessions for a 403', async () => {
    localStorage.setItem('token', 'new')
    reportUnauthorized('old')
    reportUnauthorized(null)
    api.defaults.adapter = config => httpError(403, config)
    await expect(api.get('/settings')).rejects.toBeDefined()
    expect(sessionExpiry.active).toBe(false)
  })

  it('connects each authentication service to the correct endpoint and body', async () => {
    const calls = []
    api.defaults.adapter = config => {
      calls.push({ url: config.url, body: JSON.parse(config.data) })
      return Promise.resolve({ status: 200, config, data: { success: true, data: { sample: 1 } } })
    }
    const body = { example: 'payload' }
    for (const method of ['login','register','verifyOtp','forgotPassword','verifyResetOtp','resetPassword']) {
      expect(await authService[method](body)).toEqual({ success: true, data: { sample: 1 } })
    }
    expect(calls.map(c => c.url)).toEqual(['/auth/login','/auth/signup','/auth/verify-otp','/auth/forgot-password','/auth/verify-reset-otp','/auth/reset-password'])
    expect(calls.every(c => c.body.example === 'payload')).toBe(true)
  })
})
