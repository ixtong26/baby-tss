import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { promises as fs } from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import test from 'node:test'

async function listen(server) {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return server.address().port
}

async function availablePort() {
  const server = http.createServer()
  const port = await listen(server)
  await new Promise((resolve) => server.close(resolve))
  return port
}

async function waitForHealth(port) {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/api/health`)
      if (response.ok) return
    } catch {}
    await delay(50)
  }
  throw new Error('Authentication server did not start')
}

test('Google OAuth binds state, exchanges form data, and creates a protected session', async () => {
  const requests = []
  const provider = http.createServer(async (req, res) => {
    let body = ''
    for await (const chunk of req) body += chunk
    requests.push({ url: req.url, headers: req.headers, body })
    if (req.url === '/token') {
      res.writeHead(200, { 'content-type': 'application/json' })
      return res.end(JSON.stringify({ access_token: 'provider-access-token' }))
    }
    if (req.url === '/profile') {
      res.writeHead(200, { 'content-type': 'application/json' })
      return res.end(JSON.stringify({ email: 'oauth@example.com', email_verified: true, name: 'OAuth Tester' }))
    }
    res.writeHead(404).end()
  })
  const providerPort = await listen(provider)
  const authPort = await availablePort()
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'transitionship-auth-'))
  const appOrigin = 'http://127.0.0.1:4173'
  const auth = spawn(process.execPath, ['server/auth-server.mjs'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      APP_ORIGIN: appOrigin,
      AUTH_PORT: String(authPort),
      AUTH_DATA_DIR: dataDir,
      GOOGLE_CLIENT_ID: 'local-client',
      GOOGLE_CLIENT_SECRET: 'local-secret',
      GOOGLE_AUTHORIZE_URL: `http://127.0.0.1:${providerPort}/authorize`,
      GOOGLE_TOKEN_URL: `http://127.0.0.1:${providerPort}/token`,
      GOOGLE_PROFILE_URL: `http://127.0.0.1:${providerPort}/profile`,
    },
    stdio: 'ignore',
  })

  try {
    await waitForHealth(authPort)
    const badStart = await fetch(`http://127.0.0.1:${authPort}/api/auth/oauth/google/start`, { redirect: 'manual' })
    const badUrl = new URL(badStart.headers.get('location'))
    const badState = badUrl.searchParams.get('state')
    const rejected = await fetch(`http://127.0.0.1:${authPort}/api/auth/oauth/google/callback?state=wrong&code=code`, {
      redirect: 'manual',
      headers: { cookie: `ts_oauth_state=${badState}` },
    })
    assert.equal(rejected.headers.get('location'), `${appOrigin}/login?error=oauth_state`)

    const start = await fetch(`http://127.0.0.1:${authPort}/api/auth/oauth/google/start`, { redirect: 'manual' })
    const authorizeUrl = new URL(start.headers.get('location'))
    const state = authorizeUrl.searchParams.get('state')
    assert.equal(authorizeUrl.origin, `http://127.0.0.1:${providerPort}`)
    assert.equal(authorizeUrl.searchParams.get('client_id'), 'local-client')
    assert.match(start.headers.get('set-cookie'), /ts_oauth_state=.*HttpOnly/)

    const callback = await fetch(`http://127.0.0.1:${authPort}/api/auth/oauth/google/callback?state=${state}&code=provider-code`, {
      redirect: 'manual',
      headers: { cookie: `ts_oauth_state=${state}` },
    })
    assert.equal(callback.status, 302)
    assert.equal(callback.headers.get('location'), `${appOrigin}/?auth=success`)
    const setCookie = callback.headers.get('set-cookie')
    assert.match(setCookie, /ts_session=.*HttpOnly/)
    assert.match(setCookie, /ts_csrf=/)

    const tokenRequest = requests.find((request) => request.url === '/token')
    assert.match(tokenRequest.headers['content-type'], /^application\/x-www-form-urlencoded/)
    const tokenBody = new URLSearchParams(tokenRequest.body)
    assert.equal(tokenBody.get('client_secret'), 'local-secret')
    assert.equal(tokenBody.get('code'), 'provider-code')

    const session = setCookie.match(/ts_session=([^;,]+)/)?.[1]
    const me = await fetch(`http://127.0.0.1:${authPort}/api/auth/me`, { headers: { cookie: `ts_session=${session}` } }).then((response) => response.json())
    assert.equal(me.user.email, 'oauth@example.com')
    assert.equal(me.user.provider, 'google')
  } finally {
    auth.kill()
    await Promise.race([once(auth, 'exit'), delay(2000)])
    await new Promise((resolve) => provider.close(resolve))
    await fs.rm(dataDir, { recursive: true, force: true })
  }
})

test('GitHub OAuth uses a verified provider email and creates a protected session', async () => {
  const requests = []
  const provider = http.createServer(async (req, res) => {
    let body = ''
    for await (const chunk of req) body += chunk
    requests.push({ url: req.url, headers: req.headers, body })
    res.setHeader('content-type', 'application/json')
    if (req.url === '/token') return res.end(JSON.stringify({ access_token: 'github-access-token' }))
    if (req.url === '/profile') return res.end(JSON.stringify({ login: 'verified-user', name: 'Verified User' }))
    if (req.url === '/emails') return res.end(JSON.stringify([{ email: 'github@example.com', primary: true, verified: true }]))
    res.writeHead(404).end()
  })
  const providerPort = await listen(provider)
  const authPort = await availablePort()
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'transitionship-auth-'))
  const appOrigin = 'http://127.0.0.1:4173'
  const auth = spawn(process.execPath, ['server/auth-server.mjs'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      APP_ORIGIN: appOrigin,
      AUTH_PORT: String(authPort),
      AUTH_DATA_DIR: dataDir,
      GITHUB_CLIENT_ID: 'github-client',
      GITHUB_CLIENT_SECRET: 'github-secret',
      GITHUB_AUTHORIZE_URL: `http://127.0.0.1:${providerPort}/authorize`,
      GITHUB_TOKEN_URL: `http://127.0.0.1:${providerPort}/token`,
      GITHUB_PROFILE_URL: `http://127.0.0.1:${providerPort}/profile`,
      GITHUB_EMAILS_URL: `http://127.0.0.1:${providerPort}/emails`,
    },
    stdio: 'ignore',
  })

  try {
    await waitForHealth(authPort)
    const start = await fetch(`http://127.0.0.1:${authPort}/api/auth/oauth/github/start`, { redirect: 'manual' })
    const authorizeUrl = new URL(start.headers.get('location'))
    const state = authorizeUrl.searchParams.get('state')
    assert.equal(authorizeUrl.searchParams.get('scope'), 'read:user user:email')

    const callback = await fetch(`http://127.0.0.1:${authPort}/api/auth/oauth/github/callback?state=${state}&code=github-code`, {
      redirect: 'manual',
      headers: { cookie: `ts_oauth_state=${state}` },
    })
    assert.equal(callback.headers.get('location'), `${appOrigin}/?auth=success`)
    const setCookie = callback.headers.get('set-cookie')
    assert.match(setCookie, /ts_session=.*HttpOnly/)

    const tokenRequest = requests.find((request) => request.url === '/token')
    assert.match(tokenRequest.headers['content-type'], /^application\/x-www-form-urlencoded/)
    assert.equal(new URLSearchParams(tokenRequest.body).get('client_secret'), 'github-secret')
    assert.ok(requests.some((request) => request.url === '/emails' && request.headers.authorization === 'Bearer github-access-token'))

    const session = setCookie.match(/ts_session=([^;,]+)/)?.[1]
    const me = await fetch(`http://127.0.0.1:${authPort}/api/auth/me`, { headers: { cookie: `ts_session=${session}` } }).then((response) => response.json())
    assert.equal(me.user.email, 'github@example.com')
    assert.equal(me.user.provider, 'github')
  } finally {
    auth.kill()
    await Promise.race([once(auth, 'exit'), delay(2000)])
    await new Promise((resolve) => provider.close(resolve))
    await fs.rm(dataDir, { recursive: true, force: true })
  }
})

test('email codes gate registration and support a session-revoking password reset', async () => {
  const authPort = await availablePort()
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'transitionship-auth-email-'))
  const auth = spawn(process.execPath, ['server/auth-server.mjs'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      APP_ORIGIN: 'http://127.0.0.1:4173',
      AUTH_PORT: String(authPort),
      AUTH_DATA_DIR: dataDir,
      EMAIL_DELIVERY: 'console',
    },
    stdio: 'ignore',
  })

  const post = (pathname, body, cookie) => fetch(`http://127.0.0.1:${authPort}${pathname}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
    body: JSON.stringify(body),
  })

  try {
    await waitForHealth(authPort)
    const email = `verified-${Date.now()}@example.com`
    const firstPassword = 'RiverPath2026!'
    const nextPassword = 'NewRiverPath2027!'

    const registrationCodeResponse = await post('/api/auth/email-code', { email, purpose: 'register' })
    assert.equal(registrationCodeResponse.status, 200)
    const registrationCodeBody = await registrationCodeResponse.json()
    assert.match(registrationCodeBody.devCode, /^\d{6}$/)

    const challengeSource = await fs.readFile(path.join(dataDir, 'email-challenges.json'), 'utf8')
    assert.equal(challengeSource.includes(registrationCodeBody.devCode), false)
    assert.match(challengeSource, /"codeHash"/)

    const missingCode = await post('/api/auth/register', { displayName: '邮箱纸舟', email, password: firstPassword })
    assert.equal(missingCode.status, 400)
    const wrongCode = await post('/api/auth/register', { displayName: '邮箱纸舟', email, password: firstPassword, verificationCode: '000000' })
    assert.equal(wrongCode.status, 400)

    const registered = await post('/api/auth/register', {
      displayName: '邮箱纸舟',
      email,
      password: firstPassword,
      verificationCode: registrationCodeBody.devCode,
    })
    assert.equal(registered.status, 201)
    const registrationCookies = registered.headers.get('set-cookie')
    const originalSession = registrationCookies.match(/ts_session=([^;,]+)/)?.[1]
    assert.ok(originalSession)

    const reusedCode = await post('/api/auth/register', {
      displayName: '第二只纸舟',
      email: `second-${email}`,
      password: firstPassword,
      verificationCode: registrationCodeBody.devCode,
    })
    assert.equal(reusedCode.status, 400)

    const unknownReset = await post('/api/auth/email-code', { email: `unknown-${email}`, purpose: 'password-reset' })
    assert.equal(unknownReset.status, 200)
    assert.equal(Object.hasOwn(await unknownReset.json(), 'devCode'), false)

    const resetCodeResponse = await post('/api/auth/email-code', { email, purpose: 'password-reset' })
    assert.equal(resetCodeResponse.status, 200)
    const resetCodeBody = await resetCodeResponse.json()
    assert.match(resetCodeBody.devCode, /^\d{6}$/)

    const reset = await post('/api/auth/password/reset', {
      email,
      password: nextPassword,
      verificationCode: resetCodeBody.devCode,
    })
    assert.equal(reset.status, 200)
    assert.deepEqual(await reset.json(), { ok: true })

    const staleSession = await fetch(`http://127.0.0.1:${authPort}/api/auth/me`, {
      headers: { cookie: `ts_session=${originalSession}` },
    }).then((response) => response.json())
    assert.equal(staleSession.user, null)

    const oldLogin = await post('/api/auth/login', { email, password: firstPassword })
    assert.equal(oldLogin.status, 401)
    const newLogin = await post('/api/auth/login', { email, password: nextPassword })
    assert.equal(newLogin.status, 200)
    assert.equal((await newLogin.json()).user.email, email)
  } finally {
    auth.kill()
    await Promise.race([once(auth, 'exit'), delay(2000)])
    await fs.rm(dataDir, { recursive: true, force: true })
  }
})

test('production email-code requests fail closed when SMTP is not configured', async () => {
  const authPort = await availablePort()
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'transitionship-auth-production-email-'))
  const auth = spawn(process.execPath, ['server/auth-server.mjs'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      APP_ORIGIN: 'http://127.0.0.1:4173',
      AUTH_PORT: String(authPort),
      AUTH_DATA_DIR: dataDir,
      NODE_ENV: 'production',
      EMAIL_DELIVERY: 'smtp',
      SMTP_HOST: '',
      EMAIL_FROM: '',
    },
    stdio: 'ignore',
  })

  try {
    await waitForHealth(authPort)
    const response = await fetch(`http://127.0.0.1:${authPort}/api/auth/email-code`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'production@example.com', purpose: 'register' }),
    })
    assert.equal(response.status, 503)
    assert.deepEqual(await response.json(), { error: '邮件服务尚未配置，请联系管理员' })
  } finally {
    auth.kill()
    await Promise.race([once(auth, 'exit'), delay(2000)])
    await fs.rm(dataDir, { recursive: true, force: true })
  }
})
