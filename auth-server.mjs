import http from 'node:http'
import { randomBytes, randomInt, randomUUID, scrypt as scryptCallback, timingSafeEqual, createHash } from 'node:crypto'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { promisify } from 'node:util'
import nodemailer from 'nodemailer'

const scrypt = promisify(scryptCallback)
const port = Number(process.env.AUTH_PORT || 8787)
const appOrigin = process.env.APP_ORIGIN || 'http://127.0.0.1:5173'
const dataDir = path.resolve(process.env.AUTH_DATA_DIR || 'server/data')
const usersFile = path.join(dataDir, 'users.json')
const sessionsFile = path.join(dataDir, 'sessions.json')
const emailChallengesFile = path.join(dataDir, 'email-challenges.json')
const sessions = new Map()
const oauthStates = new Map()
const requestWindows = new Map()
const requestBodyTooLarge = Symbol('requestBodyTooLarge')
const maxRequestBodyBytes = 32 * 1024
let userMutation = Promise.resolve()
let sessionWrite = Promise.resolve()
let emailChallengeMutation = Promise.resolve()

const emailCodeTtlMs = 10 * 60 * 1000
const emailCodeCooldownMs = 60 * 1000
const emailCodeMaxAttempts = 5
const emailDelivery = process.env.EMAIL_DELIVERY || (process.env.SMTP_HOST ? 'smtp' : 'console')
const smtpPort = Number(process.env.SMTP_PORT || 587)
const smtpTransport = emailDelivery === 'smtp' && process.env.SMTP_HOST
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: smtpPort,
      secure: process.env.SMTP_SECURE === 'true' || smtpPort === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || '' } : undefined,
    })
  : null

const providers = {
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    authorize: process.env.GOOGLE_AUTHORIZE_URL || 'https://accounts.google.com/o/oauth2/v2/auth',
    token: process.env.GOOGLE_TOKEN_URL || 'https://oauth2.googleapis.com/token',
    profile: process.env.GOOGLE_PROFILE_URL || 'https://openidconnect.googleapis.com/v1/userinfo',
    scope: 'openid email profile',
  },
  github: {
    clientId: process.env.GITHUB_CLIENT_ID,
    clientSecret: process.env.GITHUB_CLIENT_SECRET,
    authorize: process.env.GITHUB_AUTHORIZE_URL || 'https://github.com/login/oauth/authorize',
    token: process.env.GITHUB_TOKEN_URL || 'https://github.com/login/oauth/access_token',
    profile: process.env.GITHUB_PROFILE_URL || 'https://api.github.com/user',
    emails: process.env.GITHUB_EMAILS_URL || 'https://api.github.com/user/emails',
    scope: 'read:user user:email',
  },
}

const json = (value) => JSON.stringify(value)
const send = (res, status, body, headers = {}) => {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', ...headers })
  res.end(json(body))
}
const redirect = (res, location, headers = {}) => {
  res.writeHead(302, { location, ...headers })
  res.end()
}
const cookie = (name, value, options = {}) => {
  const parts = [`${name}=${encodeURIComponent(value)}`, 'Path=/', 'SameSite=Lax']
  if (options.httpOnly) parts.push('HttpOnly')
  if (options.maxAge !== undefined) parts.push(`Max-Age=${options.maxAge}`)
  if (process.env.NODE_ENV === 'production') parts.push('Secure')
  return parts.join('; ')
}
const parseCookies = (header = '') => Object.fromEntries(header.split(';').map((part) => {
  const [key, ...rest] = part.trim().split('=')
  return [key, decodeURIComponent(rest.join('=') || '')]
}).filter(([key]) => key))
const requestBody = async (req) => {
  const declaredLength = Number(req.headers['content-length'] || 0)
  if (declaredLength > maxRequestBodyBytes) {
    req.resume()
    return requestBodyTooLarge
  }
  let raw = ''
  let bytes = 0
  let tooLarge = false
  for await (const chunk of req) {
    bytes += Buffer.byteLength(chunk)
    if (bytes > maxRequestBodyBytes) tooLarge = true
    if (!tooLarge) raw += chunk
  }
  if (tooLarge) return requestBodyTooLarge
  if (!raw) return {}
  try { return JSON.parse(raw) } catch { return null }
}
const normalizeEmail = (email) => String(email || '').trim().toLowerCase()
const validEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
const validPassword = (password) => typeof password === 'string' && password.length >= 8 && password.length <= 128
const allowRequest = (req, action, max = 12) => {
  const key = `${req.socket.remoteAddress || 'local'}:${action}`
  const now = Date.now()
  const recent = (requestWindows.get(key) || []).filter((time) => now - time < 15 * 60 * 1000)
  recent.push(now)
  requestWindows.set(key, recent)
  return recent.length <= max
}

async function loadUsers() {
  await fs.mkdir(dataDir, { recursive: true })
  try { return JSON.parse(await fs.readFile(usersFile, 'utf8')) } catch { return [] }
}
async function saveUsers(users) {
  await fs.mkdir(dataDir, { recursive: true })
  await fs.writeFile(usersFile, `${JSON.stringify(users, null, 2)}\n`, 'utf8')
}
async function withUserMutation(task) {
  const previous = userMutation
  let release
  userMutation = new Promise((resolve) => { release = resolve })
  await previous
  try { return await task() } finally { release() }
}
async function loadEmailChallenges() {
  await fs.mkdir(dataDir, { recursive: true })
  try { return JSON.parse(await fs.readFile(emailChallengesFile, 'utf8')) } catch { return [] }
}
async function saveEmailChallenges(challenges) {
  await fs.mkdir(dataDir, { recursive: true })
  await fs.writeFile(emailChallengesFile, `${JSON.stringify(challenges, null, 2)}\n`, 'utf8')
}
async function withEmailChallengeMutation(task) {
  const previous = emailChallengeMutation
  let release
  emailChallengeMutation = new Promise((resolve) => { release = resolve })
  await previous
  try { return await task() } finally { release() }
}
async function loadSessions() {
  await fs.mkdir(dataDir, { recursive: true })
  try { return JSON.parse(await fs.readFile(sessionsFile, 'utf8')) } catch { return [] }
}
async function saveSessions() {
  const previous = sessionWrite
  let release
  sessionWrite = new Promise((resolve) => { release = resolve })
  await previous
  try {
    await fs.mkdir(dataDir, { recursive: true })
    const active = [...sessions.entries()].filter(([, value]) => Date.now() - value.createdAt < 30 * 24 * 60 * 60 * 1000)
    await fs.writeFile(sessionsFile, `${JSON.stringify(active, null, 2)}\n`, 'utf8')
  } finally { release() }
}
async function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  const derived = await scrypt(password, salt, 64)
  return `${salt}:${Buffer.from(derived).toString('hex')}`
}
async function verifyPassword(password, encoded) {
  const [salt, expectedHex] = String(encoded).split(':')
  if (!salt || !expectedHex) return false
  const actual = Buffer.from(await scrypt(password, salt, 64))
  const expected = Buffer.from(expectedHex, 'hex')
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}
const emailCodeHash = (email, purpose, code, salt) => createHash('sha256').update(`${salt}:${purpose}:${email}:${code}`).digest('hex')
const validEmailCode = (code) => /^\d{6}$/.test(String(code || ''))
const activeEmailChallenges = (challenges, now = Date.now()) => challenges.filter((item) => item.expiresAt > now && item.attempts < emailCodeMaxAttempts)
const emailChallengeKey = (email, purpose) => `${purpose}:${email}`

function emailUnavailableError() {
  const error = new Error('Email delivery is not configured')
  error.code = 'EMAIL_UNAVAILABLE'
  return error
}

async function deliverEmailCode(email, purpose, code) {
  if (process.env.NODE_ENV === 'production' && emailDelivery !== 'smtp') throw emailUnavailableError()
  if (emailDelivery === 'console') {
    console.log(`[transitionship email:${purpose}] ${email} code ${code}`)
    return process.env.NODE_ENV === 'production' ? {} : { devCode: code }
  }
  if (emailDelivery !== 'smtp' || !smtpTransport || !process.env.EMAIL_FROM) throw emailUnavailableError()
  const isRegistration = purpose === 'register'
  await smtpTransport.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: isRegistration ? '验证你的 transitionship.ai 邮箱' : '重设你的 transitionship.ai 密码',
    text: `${isRegistration ? '你的注册验证码' : '你的密码重置验证码'}是 ${code}。验证码将在 10 分钟后失效；如果不是你本人操作，请忽略本邮件。`,
    html: `<p>${isRegistration ? '你的注册验证码' : '你的密码重置验证码'}是：</p><p style="font-size:24px;letter-spacing:6px"><strong>${code}</strong></p><p>验证码将在 10 分钟后失效；如果不是你本人操作，请忽略本邮件。</p>`,
  })
  return {}
}

async function issueEmailCode(email, purpose) {
  return withEmailChallengeMutation(async () => {
    const now = Date.now()
    const challenges = activeEmailChallenges(await loadEmailChallenges(), now)
    const key = emailChallengeKey(email, purpose)
    const existing = challenges.find((item) => item.key === key)
    if (existing && now - existing.createdAt < emailCodeCooldownMs) {
      return { retryAfter: Math.ceil((emailCodeCooldownMs - (now - existing.createdAt)) / 1000) }
    }

    const code = String(randomInt(0, 1_000_000)).padStart(6, '0')
    const salt = randomBytes(16).toString('hex')
    const delivery = await deliverEmailCode(email, purpose, code)
    const nextChallenges = challenges.filter((item) => item.key !== key)
    nextChallenges.push({
      key,
      email,
      purpose,
      salt,
      codeHash: emailCodeHash(email, purpose, code, salt),
      createdAt: now,
      expiresAt: now + emailCodeTtlMs,
      attempts: 0,
    })
    await saveEmailChallenges(nextChallenges)
    return { expiresIn: emailCodeTtlMs / 1000, ...delivery }
  })
}

async function consumeEmailCode(email, purpose, code) {
  if (!validEmailCode(code)) return false
  return withEmailChallengeMutation(async () => {
    const now = Date.now()
    const challenges = activeEmailChallenges(await loadEmailChallenges(), now)
    const key = emailChallengeKey(email, purpose)
    const index = challenges.findIndex((item) => item.key === key)
    if (index < 0) {
      await saveEmailChallenges(challenges)
      return false
    }
    const challenge = challenges[index]
    const actual = Buffer.from(emailCodeHash(email, purpose, code, challenge.salt), 'hex')
    const expected = Buffer.from(challenge.codeHash, 'hex')
    const valid = actual.length === expected.length && timingSafeEqual(actual, expected)
    if (valid) challenges.splice(index, 1)
    else {
      challenge.attempts += 1
      if (challenge.attempts >= emailCodeMaxAttempts) challenges.splice(index, 1)
    }
    await saveEmailChallenges(challenges)
    return valid
  })
}
function publicUser(user) {
  return { id: user.id, email: user.email, displayName: user.displayName, provider: user.provider || 'password' }
}
const sessionKey = (token) => createHash('sha256').update(token).digest('hex')
async function issueSession(userId) {
  const token = randomBytes(32).toString('hex')
  const csrf = randomBytes(24).toString('hex')
  sessions.set(sessionKey(token), { userId, csrf, createdAt: Date.now() })
  await saveSessions()
  return { token, csrf }
}
async function revokeSessionsForUser(userId) {
  for (const [key, session] of sessions) if (session.userId === userId) sessions.delete(key)
  await saveSessions()
}
function authContext(req, users) {
  const cookies = parseCookies(req.headers.cookie)
  const key = cookies.ts_session ? sessionKey(cookies.ts_session) : ''
  const session = sessions.get(key)
  if (session && Date.now() - session.createdAt >= 30 * 24 * 60 * 60 * 1000) { sessions.delete(key); return { cookies, session: null, user: null } }
  const user = session && users.find((item) => item.id === session.userId)
  return { cookies, session, user }
}
function requireCsrf(req, context) {
  return Boolean(context.session && context.cookies.ts_csrf && req.headers['x-csrf-token'] === context.cookies.ts_csrf && context.cookies.ts_csrf === context.session.csrf)
}
function sessionHeaders(session) {
  return { 'set-cookie': [cookie('ts_session', session.token, { httpOnly: true, maxAge: 60 * 60 * 24 * 30 }), cookie('ts_csrf', session.csrf, { maxAge: 60 * 60 * 24 * 30 })] }
}
function clearSessionHeaders() {
  return { 'set-cookie': [cookie('ts_session', '', { httpOnly: true, maxAge: 0 }), cookie('ts_csrf', '', { maxAge: 0 })] }
}

async function handleOAuthStart(req, res, providerName) {
  const provider = providers[providerName]
  if (!provider?.clientId || !provider.clientSecret) return redirect(res, `${appOrigin}/login?error=${providerName}_unavailable`)
  for (const [key, value] of oauthStates) if (value.expiresAt < Date.now()) oauthStates.delete(key)
  const state = randomBytes(24).toString('hex')
  oauthStates.set(state, { provider: providerName, expiresAt: Date.now() + 10 * 60 * 1000 })
  const redirectUri = `${process.env.AUTH_ORIGIN || `http://127.0.0.1:${port}`}/api/auth/oauth/${providerName}/callback`
  const params = new URLSearchParams({ client_id: provider.clientId, redirect_uri: redirectUri, response_type: 'code', scope: provider.scope, state })
  redirect(res, `${provider.authorize}?${params}`, { 'set-cookie': cookie('ts_oauth_state', state, { httpOnly: true, maxAge: 10 * 60 }) })
}
async function handleOAuthCallback(req, res, providerName, url, users) {
  const provider = providers[providerName]
  const stateValue = url.searchParams.get('state')
  const state = oauthStates.get(stateValue)
  oauthStates.delete(stateValue)
  const cookies = parseCookies(req.headers.cookie)
  if (cookies.ts_oauth_state !== stateValue) return redirect(res, `${appOrigin}/login?error=oauth_state`, { 'set-cookie': cookie('ts_oauth_state', '', { httpOnly: true, maxAge: 0 }) })
  if (!state || state.provider !== providerName || state.expiresAt < Date.now()) return redirect(res, `${appOrigin}/login?error=oauth_state`)
  const code = url.searchParams.get('code')
  if (!code || !provider?.clientId || !provider.clientSecret) return redirect(res, `${appOrigin}/login?error=oauth_failed`)
  const redirectUri = `${process.env.AUTH_ORIGIN || `http://127.0.0.1:${port}`}/api/auth/oauth/${providerName}/callback`
  let profile
  try {
    const tokenBody = new URLSearchParams({ client_id: provider.clientId, client_secret: provider.clientSecret, code, redirect_uri: redirectUri, grant_type: 'authorization_code' })
    const tokenResponse = await fetch(provider.token, { method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' }, body: tokenBody })
    if (!tokenResponse.ok) return redirect(res, `${appOrigin}/login?error=oauth_token`)
    const token = await tokenResponse.json()
    const accessToken = token.access_token
    if (!accessToken) return redirect(res, `${appOrigin}/login?error=oauth_token`)
    if (providerName === 'google') {
      const response = await fetch(provider.profile, { headers: { authorization: `Bearer ${accessToken}` } })
      if (!response.ok) return redirect(res, `${appOrigin}/login?error=oauth_profile`)
      profile = await response.json()
      if (!profile.email_verified) return redirect(res, `${appOrigin}/login?error=oauth_email`)
    } else {
      const headers = { authorization: `Bearer ${accessToken}`, accept: 'application/vnd.github+json', 'user-agent': 'transitionship.ai' }
      const [profileResponse, emailResponse] = await Promise.all([fetch(provider.profile, { headers }), fetch(provider.emails, { headers })])
      if (!profileResponse.ok || !emailResponse.ok) return redirect(res, `${appOrigin}/login?error=oauth_profile`)
      profile = await profileResponse.json()
      const emails = await emailResponse.json()
      if (!Array.isArray(emails)) return redirect(res, `${appOrigin}/login?error=oauth_email`)
      profile.email = emails.find((item) => item.primary && item.verified)?.email || emails.find((item) => item.verified)?.email
    }
  } catch (error) {
    console.error(`${providerName} OAuth request failed`, error)
    return redirect(res, `${appOrigin}/login?error=oauth_failed`)
  }
  const email = normalizeEmail(profile.email)
  if (!validEmail(email)) return redirect(res, `${appOrigin}/login?error=oauth_email`)
  let user = users.find((item) => item.email === email)
  if (!user) {
    user = await withUserMutation(async () => {
      const latestUsers = await loadUsers()
      const existing = latestUsers.find((item) => item.email === email)
      if (existing) return existing
      const created = { id: randomUUID(), email, displayName: profile.name || profile.login || email.split('@')[0], provider: providerName, createdAt: new Date().toISOString() }
      latestUsers.push(created)
      await saveUsers(latestUsers)
      return created
    })
  }
  const session = await issueSession(user.id)
  const authCookies = sessionHeaders(session)['set-cookie']
  redirect(res, `${appOrigin}/?auth=success`, { 'set-cookie': [cookie('ts_oauth_state', '', { httpOnly: true, maxAge: 0 }), ...authCookies] })
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || `127.0.0.1:${port}`}`)
  if (req.method === 'OPTIONS') { res.writeHead(204, { 'access-control-allow-origin': appOrigin, 'access-control-allow-credentials': 'true', 'access-control-allow-headers': 'content-type,x-csrf-token' }); return res.end() }
  const users = await loadUsers()
  try {
    if (req.method === 'GET' && url.pathname === '/api/health') return send(res, 200, { ok: true, service: 'transitionship-auth' })
    const oauthMatch = url.pathname.match(/^\/api\/auth\/oauth\/(google|github)\/(start|callback)$/)
    if (oauthMatch && oauthMatch[2] === 'start') return handleOAuthStart(req, res, oauthMatch[1])
    if (oauthMatch && oauthMatch[2] === 'callback') return handleOAuthCallback(req, res, oauthMatch[1], url, users)
    if (req.method === 'GET' && url.pathname === '/api/auth/me') {
      const context = authContext(req, users)
      return send(res, 200, { user: context.user ? publicUser(context.user) : null }, context.session ? { 'set-cookie': [cookie('ts_csrf', context.session.csrf)] } : {})
    }
    if (req.method === 'POST' && url.pathname === '/api/auth/email-code') {
      if (!allowRequest(req, 'email-code', 10)) return send(res, 429, { error: '验证码请求过于频繁，请稍后再试' })
      const body = await requestBody(req)
      if (body === requestBodyTooLarge) return send(res, 413, { error: '请求内容过大' })
      if (!body) return send(res, 400, { error: '请求格式无效' })
      const email = normalizeEmail(body.email)
      const purpose = body.purpose
      if (!validEmail(email)) return send(res, 400, { error: '请输入有效的邮箱地址' })
      if (!['register', 'password-reset'].includes(purpose)) return send(res, 400, { error: '验证码用途无效' })
      const existingUser = users.find((item) => item.email === email)
      if (purpose === 'register' && existingUser) return send(res, 409, { error: '这个邮箱已经注册，请直接登录' })
      if (purpose === 'password-reset' && !existingUser) {
        await scrypt('000000', randomBytes(16), 32)
        return send(res, 200, { ok: true, expiresIn: emailCodeTtlMs / 1000 })
      }
      try {
        const challenge = await issueEmailCode(email, purpose)
        if (challenge.retryAfter) return send(res, 429, { error: `请在 ${challenge.retryAfter} 秒后重新发送`, retryAfter: challenge.retryAfter })
        return send(res, 200, { ok: true, ...challenge })
      } catch (error) {
        if (error?.code === 'EMAIL_UNAVAILABLE') return send(res, 503, { error: '邮件服务尚未配置，请联系管理员' })
        throw error
      }
    }
    if (req.method === 'POST' && url.pathname === '/api/auth/register') {
      if (!allowRequest(req, 'register', 8)) return send(res, 429, { error: '尝试次数过多，请稍后再试' })
      const body = await requestBody(req)
      if (body === requestBodyTooLarge) return send(res, 413, { error: '请求内容过大' })
      if (!body) return send(res, 400, { error: '请求格式无效' })
      const email = normalizeEmail(body.email)
      if (!validEmail(email)) return send(res, 400, { error: '请输入有效的邮箱地址' })
      if (!validPassword(body.password)) return send(res, 400, { error: '密码至少 8 位，最多 128 位' })
      if (users.some((item) => item.email === email)) return send(res, 409, { error: '这个邮箱已经注册，请直接登录' })
      if (!(await consumeEmailCode(email, 'register', body.verificationCode))) return send(res, 400, { error: '邮箱验证码无效或已过期' })
      const user = await withUserMutation(async () => {
        const latestUsers = await loadUsers()
        if (latestUsers.some((item) => item.email === email)) return null
        const created = { id: randomUUID(), email, displayName: String(body.displayName || email.split('@')[0]).trim().slice(0, 40), passwordHash: await hashPassword(body.password), createdAt: new Date().toISOString() }
        latestUsers.push(created)
        await saveUsers(latestUsers)
        return created
      })
      if (!user) return send(res, 409, { error: '这个邮箱已经注册，请直接登录' })
      const session = await issueSession(user.id)
      return send(res, 201, { user: publicUser(user) }, sessionHeaders(session))
    }
    if (req.method === 'POST' && url.pathname === '/api/auth/password/reset') {
      if (!allowRequest(req, 'password-reset', 8)) return send(res, 429, { error: '尝试次数过多，请稍后再试' })
      const body = await requestBody(req)
      if (body === requestBodyTooLarge) return send(res, 413, { error: '请求内容过大' })
      if (!body) return send(res, 400, { error: '请求格式无效' })
      const email = normalizeEmail(body.email)
      if (!validEmail(email)) return send(res, 400, { error: '请输入有效的邮箱地址' })
      if (!validPassword(body.password)) return send(res, 400, { error: '密码至少 8 位，最多 128 位' })
      const existingUser = users.find((item) => item.email === email)
      if (!existingUser || !(await consumeEmailCode(email, 'password-reset', body.verificationCode))) return send(res, 400, { error: '邮箱验证码无效或已过期' })
      const updatedUser = await withUserMutation(async () => {
        const latestUsers = await loadUsers()
        const user = latestUsers.find((item) => item.email === email)
        if (!user) return null
        user.passwordHash = await hashPassword(body.password)
        user.passwordUpdatedAt = new Date().toISOString()
        await saveUsers(latestUsers)
        return user
      })
      if (!updatedUser) return send(res, 400, { error: '邮箱验证码无效或已过期' })
      await revokeSessionsForUser(updatedUser.id)
      return send(res, 200, { ok: true }, clearSessionHeaders())
    }
    if (req.method === 'POST' && url.pathname === '/api/auth/login') {
      if (!allowRequest(req, 'login', 12)) return send(res, 429, { error: '尝试次数过多，请稍后再试' })
      const body = await requestBody(req)
      if (body === requestBodyTooLarge) return send(res, 413, { error: '请求内容过大' })
      const email = normalizeEmail(body?.email)
      const user = users.find((item) => item.email === email)
      if (!user?.passwordHash || !(await verifyPassword(String(body?.password || ''), user.passwordHash))) return send(res, 401, { error: '邮箱或密码不正确' })
      const session = await issueSession(user.id)
      return send(res, 200, { user: publicUser(user) }, sessionHeaders(session))
    }
    if (req.method === 'POST' && url.pathname === '/api/auth/logout') {
      const context = authContext(req, users)
      if (!context.session || !requireCsrf(req, context)) return send(res, 403, { error: '会话校验失败，请刷新后重试' })
      sessions.delete(sessionKey(context.cookies.ts_session))
      await saveSessions()
      return send(res, 200, { ok: true }, clearSessionHeaders())
    }
    return send(res, 404, { error: '未找到接口' })
  } catch (error) {
    console.error(error)
    return send(res, 500, { error: '服务暂时不可用，请稍后重试' })
  }
})

for (const [key, value] of await loadSessions()) sessions.set(key, value)
server.listen(port, '127.0.0.1', () => console.log(`transitionship auth listening on http://127.0.0.1:${port}`))
