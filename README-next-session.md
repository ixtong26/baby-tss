# transitionship.ai 下一次 Coding 接续说明

## 启动

```bash
npm install
npm run dev
```

默认地址：`http://127.0.0.1:5173/`

`npm run dev` 会同时启动 Vite 前端与本地认证服务（`http://127.0.0.1:8787`）。登录页为 `/login`，注册页为 `/register`。

OAuth 为可选配置。复制 `.env.example` 中的变量到运行环境后填写 Google / GitHub Client ID 与 Client Secret；对应回调地址分别是：

- `http://127.0.0.1:8787/api/auth/oauth/google/callback`
- `http://127.0.0.1:8787/api/auth/oauth/github/callback`

本地账号使用 `scrypt` 加盐哈希；会话令牌仅通过 HttpOnly Cookie 保存，服务端持久化的也是令牌哈希。退出请求需要双提交 CSRF Token。

## 当前完成

- 转场、探索、协作、我的四个模块
- Are.na 风格触碰翻转探索卡，背面支持喜欢、收藏、友情打赏、相关推荐、评论、邀请协作和主行动按钮
- 探索卡背面使用最多四张图片的拼贴封面；背面仅保留主题标签、共鸣、收藏和详情，完整动作在详情弹窗中保留
- 真实经历与灵感研究的内容类型收敛为故事、播客；探索标题支持英文与表情符号
- 现实连接的主行动为“立刻参与”，其他内容使用最长的“转成行动”按钮
- 真实经历 / 灵感研究 / 现实连接三大内容组及场景标签
- 官方独家、我的关注、社区推荐、宝贵机遇、采购宝物分类
- Agent 模式与自由模式使用不同内容筛选逻辑；Agent 模式显示 Agent Card 与转场卡推荐依据
- 帖子 / 播客发布器，材料上传、语音输入和 Voice Agent 录音选择
- 消息通知支持私信、邀请、关注，以及单条 / 全部已读
- Agent 任务台支持多选任务并向 Agent 提交统一的方案 / 分析指令
- 每日 / 每月 / 每年复盘入口，以及经营店铺、寻找同路人、打造产品、创建社区
- Agent Hub 三个关系分区可展开；“为你匹配”支持切换其他 Agent
- Agent Card 支持翻转查看主要身份信息、私信和匹配依据
- 协作新增兴趣小组，支持主题卡翻转、加入讨论，以及可即时追加消息的 A2A 聊天 / 评论区
- 我的本体、公开栏目下拉、图谱节点下拉和日历视图
- 左侧 Credit 额度与充值入口、通知旁客服入口、我的活动与社区动态
- 发布器支持自由创造 / Agent 协作模式、上传图片、自定义主题标签
- 透明 Logo，保留原有箭头图形
- 登录 / 注册页、邮箱密码认证、持久会话、CSRF 防护，以及 Google / GitHub OAuth 接入点

## 验证

```bash
npm run build
npm run test:server
npm run test:e2e
```

当前结果：OAuth 后端集成测试 2 项、桌面端 / 移动端浏览器用例 30 项全部通过。`npm run test:e2e -- tests/auth.spec.ts` 可只运行认证页面与会话流程。

## 本地状态键

- `ts-liked`
- `ts-saved`
- `ts-tipped`
- `ts-posts`
- `ts-comments`
- `ts-invited`
- `ts-life-mode`
- `ts-notifications`
- `ts-voice-agent`
- `ts-voice-agent-name`

## 下一步建议

- 将本地 JSON 账号存储迁移到生产数据库，并接入邮件验证、密码重置、对象存储和播客音频转码服务
- 将 Agent 任务台与后端任务队列连接，并为外部动作增加权限确认记录
- 将推荐算法从演示筛选替换为服务端 Agent Card / 转场卡检索
- 为上传材料、评论和通知补充服务端持久化及权限校验
