<template>
  <div class="auth-page">
    <div class="auth-shell">
      <!-- LEFT: exercise images. Swap each <svg> for <img src="/your-photo.jpg" class="bubble-img" alt="..."> to use real photos. -->
      <aside class="auth-visual" aria-hidden="true">
        <span class="blob blob-a" /><span class="blob blob-b" />
        <div class="bubble bubble-1"><svg viewBox="0 0 200 200" class="bubble-svg" aria-hidden="true">
            <defs>
              <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#a5b4fc" />
                <stop offset="1" stop-color="#8b5cf6" />
              </linearGradient>
            </defs>
            <rect width="200" height="200" fill="url(#g1)" />
            <g fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="48" cy="92" r="11" fill="#fff" />
              <path d="M62 100 L150 128 L172 150 M80 106 L78 150 M150 128 L168 128" />
            </g>
          </svg></div>
        <div class="bubble bubble-2"><svg viewBox="0 0 200 200" class="bubble-svg" aria-hidden="true">
            <defs>
              <linearGradient id="g2" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#c7d2fe" />
                <stop offset="1" stop-color="#6366f1" />
              </linearGradient>
            </defs>
            <rect width="200" height="200" fill="url(#g2)" />
            <g fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="100" cy="58" r="12" fill="#fff" />
              <path d="M100 74 V120 L84 168 M100 120 L116 168 M100 86 L76 62 V44 M100 86 L118 104" />
              <circle cx="76" cy="32" r="11" />
            </g>
          </svg></div>
        <div class="bubble bubble-3"><svg viewBox="0 0 200 200" class="bubble-svg" aria-hidden="true">
            <defs>
              <linearGradient id="g3" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#818cf8" />
                <stop offset="1" stop-color="#4f46e5" />
              </linearGradient>
            </defs>
            <rect width="200" height="200" fill="url(#g3)" />
            <g fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="112" cy="52" r="12" fill="#fff" />
              <path
                d="M106 68 L96 114 L122 140 L112 172 M96 114 L74 140 L54 150 M104 80 L126 96 L142 84 M104 80 L84 96 L70 112" />
            </g>
          </svg></div>
      </aside>

      <!-- RIGHT: login form -->
      <main class="auth-panel">
        <div class="auth-brand">
          <div class="auth-logo"><i class="fa-solid fa-bolt" /></div>
          <div class="auth-brand-text">
            <h1>PulseTrack</h1>
            <p>Activity App</p>
          </div>
        </div>

        <!-- The three reset steps deliberately never create a login session. -->
        <template v-if="resetStage">
          <h2 class="auth-title">{{ resetStage === 'email' ? 'Forgot password?' : resetStage === 'code' ? 'Verify reset code' : 'Set a new password' }}</h2>

          <p v-if="resetStage === 'email'" class="auth-help">Enter your account email. If the account is eligible, we'll send a verification code.</p>
          <a-alert v-if="resetStage === 'code'" type="info" show-icon
            message="Check your email" :description="`If an account exists for ${resetForm.email}, a reset code has been sent. Check spam too. Wait at least one minute before requesting another code.`" />
          <p v-if="resetStage === 'password'" class="auth-help">Choose a strong new password with at least 12 characters, including uppercase, lowercase, a number and a special character.</p>

          <a-form class="auth-form" :model="resetForm" @finish="handleResetSubmit">
            <a-form-item v-if="resetStage === 'email'">
              <a-input v-model:value="resetForm.email" type="email" placeholder="Enter your account email"
                autocomplete="email" aria-label="Account email" required size="large">
                <template #prefix><i class="fa-solid fa-envelope" /></template>
              </a-input>
            </a-form-item>

            <a-form-item v-else-if="resetStage === 'code'">
              <a-input v-model:value="resetForm.code" placeholder="Enter password reset code" aria-label="Password reset code"
                autocomplete="one-time-code" inputmode="numeric" :maxlength="8" required size="large" />
            </a-form-item>

            <template v-else>
              <a-form-item>
                <a-input-password v-model:value="resetForm.newPassword" placeholder="New password"
                  autocomplete="new-password" aria-label="New password" required size="large" />
              </a-form-item>
              <a-form-item>
                <a-input-password v-model:value="resetForm.confirmPassword" placeholder="Confirm new password"
                  autocomplete="new-password" aria-label="Confirm new password" required size="large" />
              </a-form-item>
            </template>

            <a-alert v-if="errorMessage" class="auth-alert" :message="errorMessage" type="error" show-icon />
            <a-button class="auth-submit" type="primary" html-type="submit" block size="large" :loading="isLoading">
              {{ resetStage === 'email' ? 'Send verification code' : resetStage === 'code' ? 'Verify code' : 'Change password' }}
            </a-button>

            <a-button v-if="resetStage !== 'email'" class="auth-recovery-link" type="link" block
              :disabled="isLoading" @click="restartRecovery">Request a new code</a-button>
            <a-button class="auth-recovery-link" type="link" block :disabled="isLoading" @click="backToLogin">
              Back to sign in
            </a-button>
          </a-form>
        </template>

        <template v-else-if="otpRequired">
          <h2 class="auth-title">Verify your email</h2>
          <a-alert type="info" show-icon message="Check your email for a verification code"
            :description="`A one-time code was sent to ${otpEmail}`" />
          <a-alert v-if="errorMessage" class="auth-alert" :message="errorMessage" type="error" show-icon />
          <a-form class="auth-form" :model="form" @finish="verifyOtp">
            <a-form-item>
              <a-input 
                v-model:value="otpCode" 
                size="large" 
                :maxlength="8" 
                inputmode="numeric"
                placeholder="Enter verification code" 
              />
            </a-form-item>

            <a-button 
              class="auth-submit" 
              type="primary" 
              block size="large" 
              html-type="submit"
              :loading="isLoading"
            >Verify and continue</a-button>

            <a-button type="link" block @click="backToLogin" :disabled="isLoading">Back to sign in</a-button>
          </a-form>
        </template>

        <template v-else>
          <h2 class="auth-title">{{ isSignup ? 'Create your account' : 'Login to your account' }}</h2>
          <a-segmented block :value="isSignup ? 'signup' : 'login'"
            :options="[{ label: 'Sign In', value: 'login' }, { label: 'Create Account', value: 'signup' }]"
            @change="switchAuthTab" :disabled="isLoading" />
          <a-alert v-if="successMessage" class="auth-alert auth-success" type="success" :message="successMessage" show-icon />
          <a-form class="auth-form" :model="form" @finish="handleAuthSubmit">
            <a-form-item v-if="isSignup">
              <a-input v-model:value="form.name" placeholder="Full name" required size="large">
                <template #prefix><i class="fa-regular fa-user" /></template>
              </a-input>
            </a-form-item>

            <a-form-item>
              <a-input v-model:value="form.email" type="email" placeholder="Enter email address" required size="large">
                <template #prefix><i class="fa-solid fa-envelope" /></template>
              </a-input>
            </a-form-item>

            <a-form-item>
              <a-input-password v-model:value="form.password" placeholder="Enter password" :autocomplete="isSignup ? 'new-password' : 'current-password'" aria-label="Password"
                :aria-describedby="showPasswordRules ? 'signup-rules' : undefined" required size="large">
                <template #prefix><i class="fa-solid fa-key" /></template>
              </a-input-password>
            </a-form-item>

            <div v-if="showPasswordRules" id="signup-rules" class="signup-rules">
              <strong>Password requirements</strong>
              <span role="status" aria-atomic="true">{{ passwordRules.length - missingRules.length }} of {{ passwordRules.length }} met</span>
              <ul>
                <li v-for="rule in missingRules" :key="rule.label">
                  <span aria-hidden="true">○</span>
                  {{ rule.label }}
                </li>
              </ul>
            </div>

            <a-form-item v-if="isSignup">
              <a-input-password v-model:value="form.confirmPassword" placeholder="Confirm password" autocomplete="new-password"
                aria-label="Confirm password" required size="large">
                <template #prefix><i class="fa-solid fa-key" /></template>
              </a-input-password>
            </a-form-item>

            <div v-if="!isSignup" class="auth-forgot">
              <a-button type="link" :disabled="isLoading" @click="router.replace('/')">Back to home?</a-button>
              <a-button type="link" :disabled="isLoading" @click="startRecovery">Forgot password?</a-button>
            </div>

            <a-alert v-if="errorMessage" class="auth-alert" :message="errorMessage" type="error" show-icon />
            <a-button class="auth-submit" type="primary" html-type="submit" block size="large" :loading="isLoading">
              {{ isSignup ? 'Create Account' : 'Login' }}
            </a-button>
          </a-form>
        </template>
      </main>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { authService } from './authService'
import { clearSessionStorage } from './sessionExpiry.js'
import { usePulseStore } from "../stores/pulse";
import "./styles.css"

const router = useRouter()
const pulseStore = usePulseStore();

const isSignup = ref(false)
const isLoading = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const resetStage = ref('')
const resetChallengeId = ref('')
const resetToken = ref('')
let lastResetEmail = ''
let lastResetRequestedAt = 0
const resetForm = reactive({ email: '', code: '', newPassword: '', confirmPassword: '' })
const otpRequired = ref(false)
const otpCode = ref('')
const otpChallengeId = ref('')
const otpEmail = ref('')

const form = reactive({
  name: '',
  email: '',
  password: '',
  confirmPassword: ''
})

// Mirror PasswordPolicy.kt for guidance. The server enforces the active mode.
const passwordRules = computed(() => {
  const value = form.password
  return [
    { label: 'Minimum 12 characters', met: value.length >= 12 && value.length <= 72 },
    { label: 'One uppercase letter (A–Z)', met: /[A-Z]/.test(value) },
    { label: 'One lowercase letter (a–z)', met: /[a-z]/.test(value) },
    { label: 'One number (0–9)', met: /[0-9]/.test(value) },
    { label: 'One symbol, such as !, @ or #', met: /[\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/.test(value) },
    { label: 'Only printable ASCII characters. Spaces are allowed but don’t count as symbols.', met: /^[\x20-\x7e]+$/.test(value) }
  ]
})
const missingRules = computed(() => passwordRules.value.filter(rule => !rule.met))
const showPasswordRules = computed(() => isSignup.value && missingRules.value.length > 0)

function switchAuthTab(mode) {
  if (isLoading.value) return
  isSignup.value = mode === 'signup'
  errorMessage.value = ''
  successMessage.value = ''
  form.password = ''
  form.confirmPassword = ''
}

async function handleAuthSubmit() {
  if (isLoading.value) return
  errorMessage.value = ''
  successMessage.value = ''
  if (isSignup.value && (!form.confirmPassword || form.password !== form.confirmPassword)) {
    errorMessage.value = 'Passwords do not match'
    return
  }
  isLoading.value = true
  errorMessage.value = ''
  clearSessionStorage()
  pulseStore.clearSession()

  try {
    var data = null
    if (isSignup.value) {
      data = await authService.register({
        name: form.name,
        email: form.email,
        password: form.password,
        confirmPassword: form.confirmPassword
      })

      isSignup.value = false
      form.password = ''
      form.confirmPassword = ''
    } else {
      data = await authService.login({
        email: form.email,
        password: form.password
      })
    }


    if(data != null && data?.data !== null) {
      const resData = data.data;
      if (resData?.otpRequired) {
        otpCode.value = ""
        otpRequired.value = true
        otpChallengeId.value = resData.challengeId
        otpEmail.value = resData?.user?.email || form.email
        form.password = ''
        form.confirmPassword = ''
        return
      }
      await completeLogin(resData)
    }

  } catch (error) {
    if (isSignup.value && error.response?.status === 503) isSignup.value = false
    const msg = error.response?.data?.message || 'Authentication failed. Please try again.'
    errorMessage.value = msg
  } finally {
    isLoading.value = false
  }
}

async function completeLogin(data) {
  if (!data?.token || !data?.user) throw new Error("Incomplete login response")
  pulseStore.clearSession()
  const currentUser = JSON.stringify(data.user)
  localStorage.setItem('authenticated', 'true')
  localStorage.setItem('user', currentUser)
  localStorage.setItem('token', data.token)

  pulseStore.setCurrentUser(data.user)
  await pulseStore.loadSettings()
  if (!localStorage.getItem("token")) return
  router.replace('/dashboard')
}

async function verifyOtp() {
  if (isLoading.value) return
  isLoading.value = true
  errorMessage.value = ''
  try {
    const data = await authService.verifyOtp({ challengeId: otpChallengeId.value, code: otpCode.value })
    if(data?.success) {
      await completeLogin(data.data)
    }
  } catch (error) {
    errorMessage.value = error.response?.data?.message || error.message || 'OTP verification failed'
  } finally { isLoading.value = false }
}

function clearRecoverySecrets() {
  resetChallengeId.value = ''
  resetToken.value = ''
  resetForm.code = ''
  resetForm.newPassword = ''
  resetForm.confirmPassword = ''
}

function startRecovery() {
  clearRecoverySecrets()
  resetForm.email = form.email
  form.password = ''
  form.confirmPassword = ''
  errorMessage.value = ''
  successMessage.value = ''
  resetStage.value = 'email'
}

function restartRecovery() {
  clearRecoverySecrets()
  resetStage.value = 'email'
  errorMessage.value = ''
}

function backToLogin() {
  resetStage.value = ''
  otpRequired.value = false
  otpCode.value = ''
  otpChallengeId.value = ''
  clearRecoverySecrets()
  resetForm.email = ''
  form.password = ''
  form.confirmPassword = ''
  isSignup.value = false
  errorMessage.value = ''
}

async function handleResetSubmit() {
  if (isLoading.value) return
  errorMessage.value = ''
  if (resetStage.value === 'password' &&
      (!resetForm.confirmPassword || resetForm.newPassword !== resetForm.confirmPassword)) {
    errorMessage.value = 'Passwords do not match'
    return
  }
  isLoading.value = true
  try {
    if (resetStage.value === 'email') {
      const email = resetForm.email.trim().toLowerCase()
      const remaining = Math.ceil((lastResetRequestedAt + 60_000 - Date.now()) / 1000)
      if (email === lastResetEmail && remaining > 0) {
        errorMessage.value = `Please wait ${remaining} seconds before requesting another code.`
        return
      }
      const result = await authService.forgotPassword({ email })
      if (!result?.data?.challengeId) throw new Error('Could not request a verification code')
      resetChallengeId.value = result.data.challengeId
      lastResetEmail = email
      lastResetRequestedAt = Date.now()
      resetStage.value = 'code'
    } else if (resetStage.value === 'code') {
      const result = await authService.verifyResetOtp({
        challengeId: resetChallengeId.value,
        code: resetForm.code.trim()
      })
      if (!result?.data?.resetToken) throw new Error('Could not verify the reset code')
      resetToken.value = result.data.resetToken
      resetForm.code = ''
      resetStage.value = 'password'
    } else if (resetStage.value === 'password') {
      await authService.resetPassword({
        resetToken: resetToken.value,
        newPassword: resetForm.newPassword,
        confirmPassword: resetForm.confirmPassword
      })
      form.email = resetForm.email
      clearSessionStorage()
      pulseStore.clearSession()
      backToLogin()
      successMessage.value = 'Password changed successfully. Sign in with your new password.'
    }
  } catch (error) {
    errorMessage.value = error.response?.data?.message || error.message || 'Password recovery failed. Please try again.'
    if (resetStage.value === 'password' && error.response?.status === 401) {
      clearRecoverySecrets()
      resetStage.value = 'email'
    }
  } finally {
    isLoading.value = false
  }
}
</script>