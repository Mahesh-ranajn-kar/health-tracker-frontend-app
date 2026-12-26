import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import App from '../App.vue'
import { usePulseStore } from '../stores/pulse.js'
import { createPinia, setActivePinia } from 'pinia'
import { reportUnauthorized, sessionExpiry, resetSessionExpiry } from '../auth/sessionExpiry.js'
import { serverUnavailable } from '../services/serverStatus.js'

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }))
vi.mock('vue-router', () => ({ useRoute: () => ({ name: 'login' }), useRouter: () => ({ replace }) }))
vi.mock('../components/sidebar/SideBar.vue', () => ({ default: { template: '<div />' } }))
vi.mock('../components/header/Header.vue', () => ({ default: { template: '<div />' } }))

let wrapper
const Modal = {
  props: ['open', 'title'], template: '<section v-if="open" role="dialog" :aria-label="title"><slot /></section>'
}

beforeEach(() => {
  vi.useFakeTimers()
  replace.mockReset()
  localStorage.clear()
  resetSessionExpiry()
  serverUnavailable.value = false
  const pinia = createPinia()
  setActivePinia(pinia)
  const pulse = usePulseStore()
  vi.spyOn(pulse, 'loadSettings').mockResolvedValue(undefined)
  wrapper = mount(App, { global: { plugins: [pinia], stubs: {
    RouterView: { template: '<main>Login page</main>' }, 'a-config-provider': { template: '<div><slot /></div>' },
    'a-modal': Modal, 'a-progress': true, 'a-button': { template: '<button><slot /></button>' }, 'a-result': true
  } } })
})
afterEach(() => { wrapper.unmount(); vi.useRealTimers(); localStorage.clear(); resetSessionExpiry() })

describe('App status dialogs', () => {
  it('shows expired token and logs out automatically after 30 seconds', async () => {
    localStorage.setItem('token', 'test')
    reportUnauthorized('test')
    await nextTick()
    expect(wrapper.text()).toContain('30 seconds')
    await vi.advanceTimersByTimeAsync(29_000)
    expect(wrapper.text()).toContain('1 seconds')
    expect(localStorage.getItem('token')).toBe('test')
    await vi.advanceTimersByTimeAsync(1_000)
    expect(localStorage.getItem('token')).toBeNull()
    expect(replace).toHaveBeenCalledWith({ name: 'login' })
    expect(sessionExpiry.active).toBe(false)
  })

  it('logs out immediately when Logout is clicked', async () => {
    localStorage.setItem('token', 'test')
    reportUnauthorized('test')
    await nextTick()
    await wrapper.get('button').trigger('click')
    expect(localStorage.getItem('token')).toBeNull()
    expect(replace).toHaveBeenCalledWith({ name: 'login' })
  })

  it('shows a server outage without clearing a token', async () => {
    localStorage.setItem('token', 'test')
    serverUnavailable.value = true
    await nextTick()
    expect(wrapper.get('[aria-label="Server unavailable"]').exists()).toBe(true)
    expect(localStorage.getItem('token')).toBe('test')
  })
})
