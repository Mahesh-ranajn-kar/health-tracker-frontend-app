import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent } from 'vue'
import LoginPage from '../auth/LoginPage.vue'

const mocks = vi.hoisted(() => ({
  login: vi.fn(), register: vi.fn(), verifyOtp: vi.fn(),
  forgotPassword: vi.fn(), verifyResetOtp: vi.fn(), resetPassword: vi.fn(),
  replace: vi.fn(), clearSession: vi.fn(), setCurrentUser: vi.fn(), loadSettings: vi.fn()
}))
vi.mock('../auth/authService', () => ({ authService: mocks }))
vi.mock('vue-router', () => ({ useRouter: () => ({ replace: mocks.replace }) }))
vi.mock('../stores/pulse', () => ({ usePulseStore: () => mocks }))

// Use lightweight form controls to test the page's actual rendered states and emitted
// Ant Design model/finish events without coupling these tests to library internals.
const Form = defineComponent({
  emits: ['finish'], template: '<form @submit.prevent="$emit(\'finish\')"><slot /></form>'
})
const Input = defineComponent({
  inheritAttrs: false, props: ['value'], emits: ['update:value'],
  template: '<input v-bind="$attrs" :value="value" @input="$emit(\'update:value\', $event.target.value)" />'
})
const Button = defineComponent({
  props: ['htmlType', 'loading', 'disabled'], template: '<button :type="htmlType || \'button\'" :disabled="disabled || loading"><slot /></button>'
})
const Segmented = defineComponent({
  props: ['value', 'options', 'disabled'], emits: ['change'],
  template: '<div><button v-for="o in options" :key="o.value" type="button" :disabled="disabled" @click="$emit(\'change\', o.value)">{{ o.label }}</button></div>'
})
const Alert = defineComponent({
  props: ['message', 'description'], template: '<div role="alert">{{ message }} {{ description }}</div>'
})
const globals = { stubs: {
  'a-form': Form, 'a-form-item': { template: '<div><slot /></div>' }, 'a-input': Input,
  'a-input-password': Input, 'a-button': Button, 'a-segmented': Segmented, 'a-alert': Alert
}}
const account = { id: 1, name: 'Test Member', email: 'member@example.test', role: { name: 'User' } }
const session = { success: true, data: { token: 'test-jwt', user: account, otpRequired: false } }
let wrapper
function button(label) { return wrapper.findAll('button').find(b => b.text() === label) }
async function click(label) { const b = button(label); expect(b, label).toBeDefined(); await b.trigger('click'); await flushPromises() }
async function fill(placeholder, value) { await wrapper.get(`input[placeholder="${placeholder}"]`).setValue(value) }
async function submit() { await wrapper.get('form').trigger('submit'); await flushPromises() }
async function openReset() { await click('Forgot password?'); await fill('Enter your account email', account.email); await submit() }
async function verifyReset() { await fill('Enter password reset code', '012345'); await submit() }

beforeEach(() => {
  vi.resetAllMocks()
  localStorage.clear()
  mocks.loadSettings.mockResolvedValue(undefined)
  wrapper = mount(LoginPage, { global: globals })
})
afterEach(() => wrapper.unmount())

describe('Login and signup', () => {
  it('shows live password guidance only on signup', async () => {
    expect(wrapper.find('#signup-rules').exists()).toBe(false)
    await click('Create Account')
    const input = wrapper.get('input[placeholder="Enter password"]')
    expect(wrapper.findAll('#signup-rules li')).toHaveLength(6)
    for (const [password, missing] of [
      ['Aa1!' + 'a'.repeat(7), ['Minimum 12']],
      ['Aa1!' + 'a'.repeat(8), []],
      ['Aa1!' + 'a'.repeat(68), []],
      ['Aa1!' + 'a'.repeat(69), ['Minimum 12']],
      ['With spaces 1', ['symbol']],
      ['With spaces 1!', []],
      ['With accents 1!é', ['printable ASCII']],
      ['lowercase123!', ['uppercase']],
      ['UPPERCASE123!', ['lowercase']],
      ['WithoutDigits!', ['number']],
      ['With spaces 1!', []],
      ['With spaces', ['Minimum 12', 'number', 'symbol']],
      ['', ['Minimum 12', 'uppercase', 'lowercase', 'number', 'symbol', 'printable ASCII']]
    ]) {
      await fill('Enter password', password)
      const rules = wrapper.find('#signup-rules')
      expect(rules.exists()).toBe(missing.length > 0)
      expect(input.attributes('aria-describedby')).toBe(missing.length ? 'signup-rules' : undefined)
      if (!missing.length) continue
      const items = rules.findAll('li')
      expect(items).toHaveLength(missing.length)
      missing.forEach((label, index) => expect(items[index].text()).toContain(label))
      expect(rules.text()).toContain((6 - missing.length) + ' of 6 met')
    }
    await click('Sign In')
    expect(wrapper.find('#signup-rules').exists()).toBe(false)
  })

  it('rejects mismatched confirmation without calling signup', async () => {
    await click('Create Account')
    await fill('Full name', 'Test Member')
    await fill('Enter email address', account.email)
    await fill('Enter password', 'TestPassword123!')
    await fill('Confirm password', 'Mismatch')
    await submit()
    expect(wrapper.text()).toContain('Passwords do not match')
    expect(mocks.register).not.toHaveBeenCalled()
  })

  it('submits confirmation and supports direct sign-in in backend testing mode', async () => {
    mocks.register.mockResolvedValue(session)
    await click('Create Account')
    await fill('Full name', account.name)
    await fill('Enter email address', account.email)
    await fill('Enter password', '1')
    await fill('Confirm password', '1')
    await submit()
    expect(mocks.register).toHaveBeenCalledWith({ name: account.name, email: account.email, password: '1', confirmPassword: '1' })
    expect(localStorage.getItem('token')).toBe('test-jwt')
    expect(mocks.replace).toHaveBeenCalledWith('/dashboard')
  })

  it('requires OTP before storing a real session', async () => {
    mocks.register.mockResolvedValue({ success: true, data: { otpRequired: true, challengeId: 'login-cid' } })
    mocks.verifyOtp.mockResolvedValue(session)
    await click('Create Account')
    await fill('Full name', account.name)
    await fill('Enter email address', account.email)
    await fill('Enter password', 'GoodPassword123!')
    await fill('Confirm password', 'GoodPassword123!')
    await submit()
    expect(wrapper.text()).toContain('Verify your email')
    expect(localStorage.getItem('token')).toBeNull()
    await fill('Enter verification code', '012345')
    await submit()
    expect(mocks.verifyOtp).toHaveBeenCalledWith({ challengeId: 'login-cid', code: '012345' })
    expect(localStorage.getItem('token')).toBe('test-jwt')
  })

  it('shows invalid login credentials inline and allows switching tabs', async () => {
    mocks.login.mockRejectedValue({ response: { status: 401, data: { message: 'Invalid email or password' } } })
    await fill('Enter email address', account.email)
    await fill('Enter password', 'bad')
    await submit()
    expect(wrapper.text()).toContain('Invalid email or password')
    expect(mocks.replace).not.toHaveBeenCalled()
    await click('Create Account')
    expect(wrapper.text()).not.toContain('Invalid email or password')
    expect(wrapper.get('input[placeholder="Enter password"]').element.value).toBe('')
  })

  it('handles signup SMTP failure by returning to sign in', async () => {
    mocks.register.mockRejectedValue({ response: { status: 503, data: { message: 'Try signing in again' } } })
    await click('Create Account')
    await fill('Full name', account.name)
    await fill('Enter email address', account.email)
    await fill('Enter password', 'GoodPassword123!')
    await fill('Confirm password', 'GoodPassword123!')
    await submit()
    expect(wrapper.text()).toContain('Login to your account')
    expect(wrapper.text()).toContain('Try signing in again')
  })
})

describe('Forgot password', () => {
  beforeEach(() => {
    mocks.forgotPassword.mockResolvedValue({ success: true, data: { challengeId: 'reset-cid' } })
    mocks.verifyResetOtp.mockResolvedValue({ success: true, data: { resetToken: 'reset-token' } })
    mocks.resetPassword.mockResolvedValue({ success: true })
  })

  it('flows from email to OTP to confirmation, then returns to login without auto-login', async () => {
    await openReset()
    expect(mocks.forgotPassword).toHaveBeenCalledWith({ email: account.email })
    expect(wrapper.text()).toContain('Verify reset code')
    await verifyReset()
    expect(mocks.verifyResetOtp).toHaveBeenCalledWith({ challengeId: 'reset-cid', code: '012345' })
    expect(wrapper.text()).toContain('Set a new password')
    await fill('New password', 'MyNewPassword123!')
    await fill('Confirm new password', 'Wrong')
    await submit()
    expect(wrapper.text()).toContain('Passwords do not match')
    expect(mocks.resetPassword).not.toHaveBeenCalled()
    await fill('Confirm new password', 'MyNewPassword123!')
    await submit()
    expect(mocks.resetPassword).toHaveBeenCalledWith({
      resetToken: 'reset-token', newPassword: 'MyNewPassword123!', confirmPassword: 'MyNewPassword123!'
    })
    expect(wrapper.text()).toContain('Password changed successfully')
    expect(wrapper.get('input[placeholder="Enter email address"]').element.value).toBe(account.email)
    expect(localStorage.getItem('token')).toBeNull()
    expect(mocks.replace).not.toHaveBeenCalled()
  })

  it('shows wrong OTP inline and stays on verification step', async () => {
    await openReset()
    mocks.verifyResetOtp.mockRejectedValue({ response: { status: 401, data: { message: 'Incorrect password reset code' } } })
    await verifyReset()
    expect(wrapper.text()).toContain('Incorrect password reset code')
    expect(wrapper.text()).toContain('Verify reset code')
    expect(mocks.resetPassword).not.toHaveBeenCalled()
  })

  it('allows restarting an expired reset and clears sensitive input', async () => {
    await openReset()
    await verifyReset()
    mocks.resetPassword.mockRejectedValue({ response: { status: 401, data: { message: 'Password reset authorization is invalid or expired' } } })
    await fill('New password', 'MyNewPassword123!')
    await fill('Confirm new password', 'MyNewPassword123!')
    await submit()
    expect(wrapper.text()).toContain('expired')
    expect(wrapper.text()).toContain('Send verification code')
    await click('Back to sign in')
    expect(wrapper.text()).toContain('Login to your account')
    expect(wrapper.get('input[placeholder="Enter password"]').element.value).toBe('')
  })

  it('displays recovery-disabled message in testing mode', async () => {
    mocks.forgotPassword.mockRejectedValue({ response: { status: 403, data: { message: 'Password recovery is disabled in testing mode.' } } })
    await openReset()
    expect(wrapper.text()).toContain('Password recovery is disabled in testing mode')
    expect(button('Send verification code')).toBeDefined()
  })

  it('lets the user request another code after the cooldown or return to sign in', async () => {
    await openReset()
    await click('Request a new code')
    expect(button('Send verification code')).toBeDefined()
    await submit()
    expect(wrapper.text()).toContain('Please wait')
    expect(mocks.forgotPassword).toHaveBeenCalledTimes(1)
    const future = Date.now() + 61_000
    const clock = vi.spyOn(Date, 'now').mockReturnValue(future)
    try { await submit() } finally { clock.mockRestore() }
    expect(mocks.forgotPassword).toHaveBeenCalledTimes(2)
    await click('Back to sign in')
    expect(button('Login')).toBeDefined()
  })
})
