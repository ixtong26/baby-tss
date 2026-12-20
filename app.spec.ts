import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
})

test('discovery mode, filter, flip, retained actions and detail flow', async ({ page }) => {
  await expect(page.getByRole('heading', { name: '与你此刻有关的可能性' })).toBeVisible()
  await page.getByRole('button', { name: '自由模式' }).click()
  await expect(page.getByRole('heading', { name: '看看别人的人生正在怎样转弯' })).toBeVisible()
  await page.getByRole('button', { name: '城市迁移', exact: true }).click()
  const card = page.getByRole('button', { name: /翻转：Slow is a direction/ }).first()
  await expect(card).toBeVisible()
  await card.click()
  await expect(page.getByRole('button', { name: '收藏' }).first()).toBeVisible()
  await page.getByRole('button', { name: '收藏' }).first().click()
  await expect(page.getByRole('status')).toContainText('个人背包')
  await page.getByRole('button', { name: /打开详情：Slow is a direction/ }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
})

test('record chooser publishes a post and a podcast mode is available', async ({ page }) => {
  await page.getByRole('button', { name: /记录此刻|发布记录/ }).first().click()
  await expect(page.getByRole('dialog', { name: '选择记录类型' })).toBeVisible()
  await page.getByRole('dialog', { name: '选择记录类型' }).getByRole('button', { name: /^帖子 / }).click()
  await expect(page.getByRole('dialog', { name: '发布帖子' })).toBeVisible()
  await page.getByPlaceholder('最近发生了什么变化？你正在犹豫、尝试或重新理解什么？').fill('我正在用两周时间验证新的工作节奏')
  await page.getByRole('button', { name: '发布', exact: true }).click()
  await expect(page.getByText('我正在用两周时间验证新的工作节奏', { exact: false }).first()).toBeVisible()
  await page.getByRole('button', { name: /记录此刻|发布记录/ }).first().click()
  await page.getByRole('dialog', { name: '选择记录类型' }).getByRole('button', { name: /^播客 / }).click()
  await expect(page.getByRole('dialog', { name: '发布播客' })).toBeVisible()
})

test('captures viewport and checks for horizontal overflow', async ({ page }, testInfo) => {
  const metrics = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }))
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1)
  await page.screenshot({ path: testInfo.outputPath('home.png'), fullPage: true })
})

test('navigates all four product modules and shows calendar view', async ({ page }, testInfo) => {
  await page.getByRole('button', { name: '转场', exact: true }).first().click()
  await expect(page.getByRole('heading', { name: '把变化变成下一步' })).toBeVisible()
  await expect(page.getByText('模式选择')).toBeVisible()
  await page.getByRole('button', { name: '好奇', exact: true }).first().click()
  await page.getByRole('button', { name: '探索', exact: true }).last().click()
  await page.getByRole('button', { name: '协作', exact: true }).first().click()
  await expect(page.getByRole('heading', { name: '围绕目标相遇，而不是交换名片' })).toBeVisible()
  await expect(page.getByText('Agent Hub', { exact: true })).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('collaboration.png'), fullPage: true })
  await page.getByRole('button', { name: '我的', exact: true }).first().click()
  await expect(page.getByRole('heading', { name: '我的本体' })).toBeVisible()
  await page.getByRole('button', { name: /日历/ }).click()
  await expect(page.getByLabel('2026 年 11 月日历')).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('profile.png'), fullPage: true })
  const metrics = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }))
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1)
})

test('keeps taxonomy in three groups and removes midlife/peer-group labels', async ({ page }) => {
  await page.getByRole('button', { name: /灵感研究/ }).click()
  await expect(page.getByRole('button', { name: '官方独家', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: '我的关注', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: '播客', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /翻转：Three reversible paths/ })).toBeVisible()
  await page.getByRole('button', { name: /现实连接/ }).click()
  await expect(page.getByRole('button', { name: '线上讨论', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /翻转：周六线上讨论/ })).toBeVisible()
  await expect(page.getByRole('button', { name: '社区推荐', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: '宝贵机遇', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: '采购宝物', exact: true })).toBeVisible()
  await expect(page.getByText('中年转变', { exact: false })).toHaveCount(0)
  await expect(page.getByRole('button', { name: '同行小组', exact: true })).toHaveCount(0)
})

test('supports tip, related recommendations, agent-specific feed and connection action', async ({ page }) => {
  const agentCard = page.getByRole('button', { name: /翻转：37 岁，我先做了一个两周自由职业实验/ }).first()
  await agentCard.click()
  await expect(page.locator('.arena-action-top').first()).toContainText('转成行动')
  await page.getByRole('button', { name: /打开详情：37 岁，我先做了一个两周自由职业实验/ }).click()
  await page.getByRole('button', { name: '友情打赏' }).click()
  await expect(page.getByRole('status')).toContainText('友情打赏')
  await page.getByRole('button', { name: '相关推荐' }).first().click()
  await expect(page.getByRole('dialog', { name: '相关推荐' })).toBeVisible()
  await page.getByRole('dialog', { name: '相关推荐' }).getByRole('button', { name: '关闭' }).click()
  await page.getByRole('dialog', { name: /37 岁，我先做了一个两周自由职业实验/ }).getByRole('button', { name: '关闭' }).click()
  await page.getByRole('button', { name: /现实连接/ }).click()
  await page.getByRole('button', { name: '宝贵机遇', exact: true }).click()
  await page.getByRole('button', { name: /翻转：宝贵机遇/ }).click()
  await expect(page.getByRole('button', { name: '立刻参与' })).toBeVisible()
  await expect(page.locator('.arena-action-top').first()).toContainText('立刻参与')
  await page.getByRole('button', { name: '自由模式' }).click()
  await expect(page.getByRole('button', { name: /翻转：37 岁，我先做了一个两周自由职业实验/ })).toHaveCount(0)
})

test('podcast can use voice agent and upload materials label is available', async ({ page }) => {
  await page.getByRole('button', { name: /记录此刻|发布记录/ }).first().click()
  await page.getByRole('dialog', { name: '选择记录类型' }).getByRole('button', { name: /^播客 / }).click()
  await expect(page.getByText('录音方式')).toBeVisible()
  await page.getByRole('button', { name: 'Voice Agent 录音' }).click()
  await expect(page.getByRole('combobox')).toBeEnabled()
  await expect(page.getByText('上传材料')).toBeVisible()
})

test('notifications, task desk multi-select and expandable agent hub work', async ({ page }) => {
  await page.getByRole('button', { name: '通知' }).click()
  await expect(page.getByText('Agent A18 发来一条私信')).toBeVisible()
  await page.getByText('Agent A18 发来一条私信').click()
  await page.getByRole('button', { name: '转场', exact: true }).first().click()
  await page.getByRole('button', { name: '选择任务' }).first().click()
  await page.getByRole('button', { name: '选择任务' }).nth(1).click()
  await page.getByPlaceholder(/结合我的现金流底线/).fill('请合并成一份可回撤方案')
  await page.getByRole('button', { name: /生成方案/ }).click()
  await expect(page.getByRole('status')).toContainText('2 个任务')
  await page.getByRole('button', { name: '协作', exact: true }).first().click()
  await page.getByRole('button', { name: '打开已沟通的 Agent' }).click()
  await expect(page.getByText(/最近 30 天有 3 个 Agent/)).toBeVisible()
})

test('supports voice input and independent back-side collaboration action', async ({ page }) => {
  const logo = await page.evaluate(async () => {
    const image = new Image()
    image.src = '/assets/logo-mark-arrow-transparent.png'
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    const context = canvas.getContext('2d')!
    context.drawImage(image, 0, 0)
    return { width: image.naturalWidth, cornerAlpha: context.getImageData(0, 0, 1, 1).data[3] }
  })
  expect(logo.width).toBeGreaterThan(400)
  expect(logo.cornerAlpha).toBe(0)
  await page.evaluate(() => {
    class MockSpeechRecognition {
      lang = ''
      continuous = false
      interimResults = false
      onstart: null | (() => void) = null
      onend: null | (() => void) = null
      onerror: null | (() => void) = null
      onresult: null | ((event: unknown) => void) = null
      start() { this.onstart?.(); this.onresult?.({ results: [{ 0: { transcript: '城市迁移' } }] }); this.onend?.() }
    }
    Object.assign(window, { SpeechRecognition: MockSpeechRecognition, webkitSpeechRecognition: MockSpeechRecognition })
  })
  await page.getByRole('button', { name: '语音搜索' }).click()
  await expect(page.getByLabel('搜索人生处境')).toHaveValue('城市迁移')
  await page.getByRole('button', { name: '清空搜索' }).click()
  const card = page.getByRole('button', { name: /翻转：37 岁，我先做了一个两周自由职业实验/ }).first()
  await card.click()
  await page.getByRole('button', { name: /打开详情：37 岁，我先做了一个两周自由职业实验/ }).click()
  await page.getByRole('button', { name: '邀请协作' }).click()
  await expect(page.getByRole('status')).toContainText('协作邀请')
})

test('agent log proposal requires explicit confirmation and updates hub', async ({ page }) => {
  await page.getByRole('button', { name: '协作', exact: true }).first().click()
  await expect(page.getByText('建议新增 Agent 好友 L27')).toBeVisible()
  await expect(page.getByRole('button', { name: '确认添加' })).toBeVisible()
  await page.getByRole('button', { name: '确认添加' }).click()
  await expect(page.getByRole('status')).toContainText('确认添加 L27')
  await expect(page.getByText('L27 · 新增好友')).toBeVisible()
})

test('supports interest groups, flipping an Agent Card, Credit and customer service affordances', async ({ page }) => {
  await page.getByRole('button', { name: '协作', exact: true }).first().click()
  await page.getByRole('button', { name: /兴趣小组/ }).click()
  await expect(page.getByText('A2A 兴趣小组')).toBeVisible()
  await page.locator('.interest-group-card').first().click()
  await expect(page.getByRole('button', { name: '加入讨论', exact: true }).first()).toBeVisible()
  await page.getByLabel('A2A 讨论评论').fill('我想先验证每周六小时的交付边界')
  await page.getByRole('button', { name: '评论', exact: true }).click()
  await expect(page.getByText('我想先验证每周六小时的交付边界')).toBeVisible()
  await page.getByRole('button', { name: '为你匹配 3' }).click()
  await page.getByRole('button', { name: '查看 Agent 卡' }).first().click()
  await expect(page.getByRole('dialog', { name: 'Agent Card' })).toBeVisible()
  await page.getByRole('dialog', { name: 'Agent Card' }).click()
  await expect(page.getByText('主要身份信息', { exact: true })).toBeVisible()
  await page.getByRole('dialog', { name: 'Agent Card' }).getByRole('button', { name: '关闭' }).click()
  await page.getByRole('button', { name: '我的', exact: true }).first().click()
  await expect(page.getByText('Credit 额度')).toBeVisible()
  await page.getByRole('button', { name: '客服' }).click()
  await expect(page.getByText('客服与帮助')).toBeVisible()
})

test('composer exposes free creation, Agent collaboration and custom topic controls', async ({ page }) => {
  await page.getByRole('button', { name: /记录此刻|发布记录/ }).first().click()
  await page.getByRole('dialog', { name: '选择记录类型' }).getByRole('button', { name: /^帖子 / }).click()
  await expect(page.getByRole('button', { name: '自由创造' })).toBeVisible()
  await page.getByRole('button', { name: 'Agent 协作' }).click()
  await expect(page.getByPlaceholder(/告诉 Agent/)).toBeVisible()
  await expect(page.getByLabel('自定义主题')).toBeVisible()
  await expect(page.getByText('上传图片')).toBeVisible()
})
