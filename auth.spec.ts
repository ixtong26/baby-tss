import { expect, test } from '@playwright/test'

test('auth gateway exposes the two text entries and its interactions', async ({ page }) => {
  test.setTimeout(45_000)
  await page.goto('/auth')

  await expect(page.getByText('from here', { exact: true })).toBeVisible()
  await expect(page.getByText('to there', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Register/注册', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Log in/登录', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'transitionship.ai' })).toBeVisible()
  await expect(page.getByTestId('original-boat-mark')).toHaveAttribute('src', '/assets/logo-icon-transparent.png')
  await expect(page.getByTestId('gateway-left-field').locator('span')).toHaveCount(112)
  await expect(page.getByTestId('gateway-right-field').locator('span')).toHaveCount(720)
  await expect(page.getByTestId('boat-trail')).toHaveCount(0)
  await expect(page.locator('input')).toHaveCount(0)
  const boatDate = page.getByTestId('boat-date')
  await expect(boatDate).toHaveText('2026')

  const presentation = await page.evaluate(() => {
    const point = document.querySelector<HTMLElement>('.auth-gateway-point > span')
    const link = document.querySelector<HTMLElement>('.auth-gateway-point button')
    const leftField = document.querySelector<HTMLElement>('.auth-gateway-glyphs')!
    const rightField = document.querySelector<HTMLElement>('.auth-gateway-dots')!
    const leftRect = leftField.getBoundingClientRect()
    const rightRect = rightField.getBoundingClientRect()
    const leftGlyph = leftField.querySelector<HTMLElement>('span')!
    const rightGlyph = rightField.querySelector<HTMLElement>('span')!
    const boatMark = document.querySelector<HTMLElement>('.auth-gateway-boat-mark')!
    const boatDate = document.querySelector<HTMLElement>('.auth-gateway-boat-date')!
    const wordmark = document.querySelector<HTMLElement>('.auth-gateway-wordmark')!
    const gateway = document.querySelector<HTMLElement>('.auth-gateway')!
    const boatRect = boatMark.getBoundingClientRect()
    const dateRect = boatDate.getBoundingClientRect()
    return {
      point: Number.parseFloat(getComputedStyle(point!).fontSize),
      link: Number.parseFloat(getComputedStyle(link!).fontSize),
      leftTop: leftRect.top,
      leftBottom: leftRect.bottom,
      rightTop: rightRect.top,
      rightBottom: rightRect.bottom,
      viewportHeight: window.innerHeight,
      leftAnimation: getComputedStyle(leftGlyph).animationName,
      rightAnimation: getComputedStyle(rightGlyph).animationName,
      leftTransformStyle: getComputedStyle(leftField).transformStyle,
      rightTransformStyle: getComputedStyle(rightField).transformStyle,
      perspective: getComputedStyle(gateway).perspective,
      leftWidth: leftRect.width,
      rightWidth: rightRect.width,
      fieldGap: rightRect.left - leftRect.right,
      wordmarkWidth: wordmark.getBoundingClientRect().width,
      viewportWidth: window.innerWidth,
      rightSymbols: rightField.textContent || '',
      rightSymbolNodes: rightField.querySelectorAll('.is-glyph').length,
      boatWidth: boatMark.getBoundingClientRect().width,
      boatBottom: boatRect.bottom,
      dateTop: dateRect.top,
      dateFontFamily: getComputedStyle(boatDate).fontFamily,
      dateFontSize: getComputedStyle(boatDate).fontSize,
      linkFontFamily: getComputedStyle(link!).fontFamily,
      linkFontSize: getComputedStyle(link!).fontSize,
    }
  })
  expect(presentation.point).toBeGreaterThan(presentation.link)
  expect(presentation.leftTop).toBeLessThanOrEqual(1)
  expect(presentation.rightTop).toBeLessThanOrEqual(1)
  expect(presentation.leftBottom).toBeGreaterThanOrEqual(presentation.viewportHeight - 1)
  expect(presentation.rightBottom).toBeGreaterThanOrEqual(presentation.viewportHeight - 1)
  expect(presentation.leftAnimation).toContain('gatewayGlyphOrbit3D')
  expect(presentation.rightAnimation).toContain('gatewayDotOrbit3D')
  expect(presentation.leftTransformStyle).toBe('preserve-3d')
  expect(presentation.rightTransformStyle).toBe('preserve-3d')
  expect(presentation.perspective).not.toBe('none')
  expect(Math.abs(presentation.leftWidth - presentation.rightWidth)).toBeLessThanOrEqual(1)
  expect(presentation.fieldGap).toBeGreaterThan(presentation.wordmarkWidth)
  expect(presentation.rightSymbolNodes).toBeGreaterThanOrEqual(360)
  for (const symbol of ['+', '&', '*', '%', '￥', '~']) expect(presentation.rightSymbols).toContain(symbol)
  expect(presentation.boatWidth).toBeLessThanOrEqual(56)
  expect(presentation.dateTop).toBeGreaterThanOrEqual(presentation.boatBottom - 1)
  expect(presentation.dateFontFamily).toBe(presentation.linkFontFamily)
  expect(presentation.dateFontSize).toBe(presentation.linkFontSize)
  await expect(page.locator('.auth-gateway-route-arrow')).toHaveAttribute('stroke-width', '1')

  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }))
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1)

  const boat = page.getByRole('slider', { name: '沿航线移动小船' })
  const routeLine = page.getByTestId('gateway-route-line')
  const routeBox = await page.getByTestId('gateway-route').boundingBox()
  expect(routeBox).not.toBeNull()
  await expect(routeLine).not.toHaveClass(/is-dragging/)
  await expect(routeLine).toHaveCSS('animation-name', 'none')
  await expect(boat).toHaveAttribute('aria-valuenow', '4')
  const initialBoatBox = await boat.boundingBox()
  expect(initialBoatBox).not.toBeNull()
  await boat.hover()
  await page.mouse.down()
  await expect(routeLine).toHaveClass(/is-dragging/)
  await expect(routeLine).toHaveCSS('animation-name', /gatewayRouteWave/)
  await page.mouse.move(routeBox!.x + routeBox!.width * 0.5, routeBox!.y + routeBox!.height / 2)
  await expect(boat).toHaveAttribute('aria-valuenow', '50')
  const acceleratedYear = Number(await boatDate.textContent())
  expect(acceleratedYear).toBeGreaterThan(5000)
  await page.mouse.move(routeBox!.x + routeBox!.width * 0.8, routeBox!.y + routeBox!.height / 2)
  await expect(boat).toHaveAttribute('aria-valuenow', '80')
  const ordinaryBoatBox = await boat.boundingBox()
  expect(ordinaryBoatBox).not.toBeNull()
  await page.mouse.up()
  await expect(routeLine).not.toHaveClass(/is-dragging/)
  await expect(routeLine).toHaveCSS('animation-name', 'none')
  await expect(boat).toHaveClass(/is-rebounding/)
  await expect(boat).toHaveAttribute('aria-valuenow', '55')
  await page.waitForTimeout(850)
  const reboundBoatBox = await boat.boundingBox()
  expect(reboundBoatBox).not.toBeNull()
  expect(Math.abs((ordinaryBoatBox!.x - reboundBoatBox!.x) - routeBox!.width * 0.25)).toBeLessThanOrEqual(3)
  expect(reboundBoatBox!.x).toBeGreaterThan(initialBoatBox!.x + routeBox!.width * 0.4)

  await boat.hover()
  await page.mouse.down()
  await page.mouse.move(routeBox!.x + routeBox!.width * 0.96, routeBox!.y + routeBox!.height / 2)
  await expect(boat).toHaveAttribute('aria-valuenow', '96')
  await expect(boatDate).toHaveText('∞')
  const rightBoatBox = await boat.boundingBox()
  expect(rightBoatBox).not.toBeNull()
  await page.mouse.up()
  await expect(boat).not.toHaveClass(/is-rebounding/)
  await expect(boat).toHaveAttribute('aria-valuenow', '96')
  await expect(boatDate).toHaveText('∞')
  await page.waitForTimeout(850)
  const lockedBoatBox = await boat.boundingBox()
  expect(lockedBoatBox).not.toBeNull()
  expect(Math.abs(lockedBoatBox!.x - rightBoatBox!.x)).toBeLessThanOrEqual(1)

  await boat.focus()
  await page.keyboard.press('End')
  await expect(boatDate).toHaveText('∞')
  await page.keyboard.press('Home')
  await expect(boatDate).toHaveText('2026')
  await page.keyboard.press('ArrowRight')
  await expect(boat).toHaveAttribute('aria-valuenow', '8')
  await expect(boatDate).toHaveText(/^\d{4}$/)
  expect(Number(await boatDate.textContent())).toBeGreaterThan(2026)

  const wordmark = page.getByRole('button', { name: 'transitionship.ai' })
  await expect(wordmark.locator('span')).toHaveCSS('animation-name', /gatewayTypewriterCycle/)
  const wordmarkAnimation = await wordmark.locator('span').evaluate((element) => {
    const styles = getComputedStyle(element)
    return {
      duration: styles.animationDuration,
      iterationCount: styles.animationIterationCount,
    }
  })
  expect(wordmarkAnimation.duration.split(',').map((value) => value.trim())).toContain('5s')
  expect(wordmarkAnimation.iterationCount.split(',').map((value) => value.trim())).toContain('infinite')
  const cycleBefore = Number(await wordmark.getAttribute('data-animation-cycle'))
  await wordmark.click()
  await expect(wordmark).toHaveAttribute('data-animation-cycle', String(cycleBefore + 1))

  await page.getByRole('button', { name: 'Register/注册', exact: true }).click()
  await expect(page).toHaveURL(/\/auth$/)
  const registerDialog = page.getByRole('dialog', { name: '注册 transitionship.ai' })
  await expect(registerDialog).toBeVisible()
  await expect(registerDialog.getByTestId('auth-brand-logo')).toBeVisible()
  await expect(registerDialog.getByLabel('称呼')).toBeVisible()
  await expect(registerDialog.getByRole('button', { name: '创建我的空间' })).toBeVisible()
  await expect(registerDialog.getByRole('button', { name: '登录', exact: true })).toHaveCount(0)
  await expect(registerDialog.getByRole('button', { name: '发送验证码', exact: true })).toBeVisible()
  await expect(registerDialog.getByLabel('邮箱验证码')).toBeVisible()
  await expect(registerDialog.getByRole('tab')).toHaveCount(0)
  await expect(page.getByText('欢迎回来', { exact: true })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: '继续你的转场' })).toHaveCount(0)
  await expect(page.getByText('你的 Agent 会保留已确认的边界，陪你继续探索下一步。', { exact: true })).toHaveCount(0)
  await registerDialog.getByRole('button', { name: '关闭账户弹窗' }).click()
  await expect(registerDialog).toHaveCount(0)

  await page.getByRole('button', { name: 'Log in/登录', exact: true }).click()
  await expect(page).toHaveURL(/\/auth$/)
  const loginDialog = page.getByRole('dialog', { name: '登录 transitionship.ai' })
  await expect(loginDialog).toBeVisible()
  await expect(loginDialog.getByTestId('auth-brand-logo')).toBeVisible()
  await expect(loginDialog.getByLabel('称呼')).toHaveCount(0)
  await expect(loginDialog.getByRole('button', { name: '登录', exact: true })).toBeVisible()
  await expect(loginDialog.getByRole('button', { name: '忘记密码？', exact: true })).toBeVisible()
  await expect(loginDialog.getByRole('button', { name: '创建我的空间' })).toHaveCount(0)
})

test('registers, creates a protected cookie session, logs out, and logs back in', async ({ page, context }, testInfo) => {
  const email = `journey-${testInfo.project.name}-${Date.now()}@example.com`
  const password = 'RiverPath2026!'
  await page.goto('/register')
  await expect(page.getByTestId('auth-brand-logo')).toBeVisible()
  await expect(page.getByRole('heading', { name: '创建你的纸舟' })).toHaveCount(0)
  await page.getByLabel('称呼').fill('验收纸舟')
  await page.getByLabel('邮箱地址').fill(email)
  await page.getByRole('button', { name: '发送验证码', exact: true }).click()
  const registrationMessage = await page.getByRole('status').textContent()
  const registrationCode = registrationMessage?.match(/\b(\d{6})\b/)?.[1]
  expect(registrationCode).toMatch(/^\d{6}$/)
  await page.getByLabel('邮箱验证码').fill(registrationCode!)
  await page.getByLabel('密码', { exact: true }).fill(password)
  await page.getByRole('button', { name: '创建我的空间' }).click()
  await expect(page).toHaveURL(/\/$/)

  const me = await page.evaluate(() => fetch('/api/auth/me').then((response) => response.json()))
  expect(me.user.email).toBe(email)
  const sessionCookie = (await context.cookies()).find((item) => item.name === 'ts_session')
  expect(sessionCookie?.httpOnly).toBe(true)
  expect(await page.evaluate(() => localStorage.getItem('ts_session'))).toBeNull()
  const storedUser = await page.evaluate(() => fetch('/api/auth/me').then((response) => response.json()))
  expect(storedUser.user.email).toBe(email)

  const rejectedLogout = await page.evaluate(() => fetch('/api/auth/logout', { method: 'POST', headers: { 'x-csrf-token': 'wrong-token' } }).then((response) => response.status))
  expect(rejectedLogout).toBe(403)
  const logoutStatus = await page.evaluate(() => {
    const csrf = document.cookie.split('; ').find((item) => item.startsWith('ts_csrf='))?.split('=').slice(1).join('=') || ''
    return fetch('/api/auth/logout', { method: 'POST', headers: { 'x-csrf-token': csrf } }).then((response) => response.status)
  })
  expect(logoutStatus).toBe(200)
  await page.goto('/login')
  await page.getByRole('button', { name: '忘记密码？', exact: true }).click()
  await expect(page.getByRole('heading', { name: '找回密码' })).toBeVisible()
  await page.getByLabel('邮箱地址').fill(email)
  await page.getByRole('button', { name: '发送验证码', exact: true }).click()
  const resetMessage = await page.getByRole('status').textContent()
  const resetCode = resetMessage?.match(/\b(\d{6})\b/)?.[1]
  expect(resetCode).toMatch(/^\d{6}$/)
  await page.getByLabel('邮箱验证码').fill(resetCode!)
  const newPassword = 'FreshRiverPath2027!'
  await page.getByLabel('新密码', { exact: true }).fill(newPassword)
  await page.getByRole('button', { name: '重设密码', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('密码已更新')
  await page.getByLabel('邮箱地址').fill(email)
  await page.getByLabel('密码', { exact: true }).fill(newPassword)
  await page.getByRole('button', { name: '登录', exact: true }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect.poll(() => page.evaluate(() => fetch('/api/auth/me').then((response) => response.json()).then((body) => body.user?.email))).toBe(email)
})

test('auth pages are responsive and unconfigured OAuth returns a useful message', async ({ page }) => {
  await page.goto('/login')
  await expect(page.getByTestId('auth-brand-logo')).toBeVisible()
  await expect(page.getByRole('heading', { name: '继续你的转场' })).toHaveCount(0)
  await expect(page.getByText('欢迎回来', { exact: true })).toHaveCount(0)
  const metrics = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }))
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1)
  await page.getByRole('link', { name: /使用 Google 继续/ }).click()
  await expect(page).toHaveURL(/\/login\?error=google_unavailable/)
  await expect(page.getByRole('alert')).toContainText('尚未配置')
})

test('rejects oversized authentication payloads without creating an account', async ({ request }) => {
  const response = await request.post('/api/auth/register', {
    data: { email: 'oversized@example.com', password: 'RiverPath2026!', displayName: 'x'.repeat(33 * 1024) },
  })
  expect(response.status()).toBe(413)
  await expect(response.json()).resolves.toEqual({ error: '请求内容过大' })
})
