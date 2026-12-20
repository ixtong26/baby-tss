export type AuthUser = { id: string; email: string; displayName: string; provider: string }
export type EmailCodePurpose = 'register' | 'password-reset'
export type EmailCodeResponse = { ok: true; expiresIn: number; devCode?: string }

const request = async <T>(url: string, options?: RequestInit): Promise<T> => {
  const response = await fetch(url, { credentials: 'include', headers: { 'content-type': 'application/json', ...(options?.headers || {}) }, ...options })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(body.error || '请求失败')
  return body as T
}

export const getCsrfToken = () => document.cookie.split('; ').find((item) => item.startsWith('ts_csrf='))?.split('=').slice(1).join('=') || ''

export const authApi = {
  me: () => request<{ user: AuthUser | null }>('/api/auth/me'),
  login: (email: string, password: string) => request<{ user: AuthUser }>('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  requestEmailCode: (email: string, purpose: EmailCodePurpose) => request<EmailCodeResponse>('/api/auth/email-code', { method: 'POST', body: JSON.stringify({ email, purpose }) }),
  register: (displayName: string, email: string, password: string, verificationCode: string) => request<{ user: AuthUser }>('/api/auth/register', { method: 'POST', body: JSON.stringify({ displayName, email, password, verificationCode }) }),
  resetPassword: (email: string, password: string, verificationCode: string) => request<{ ok: true }>('/api/auth/password/reset', { method: 'POST', body: JSON.stringify({ email, password, verificationCode }) }),
  logout: () => request<{ ok: true }>('/api/auth/logout', { method: 'POST', headers: { 'x-csrf-token': getCsrfToken() } }),
}
