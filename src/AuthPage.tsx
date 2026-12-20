import { FormEvent, useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, KeyRound, LockKeyhole, Mail, ShieldCheck, UserRound, X } from 'lucide-react'
import { authApi } from './auth'
import type { EmailCodePurpose } from './auth'

export type AuthMode = 'login' | 'register'

type AuthPageProps = {
  initialMode?: AuthMode
  variant?: 'page' | 'dialog'
  onClose?: () => void
}

export default function AuthPage({ initialMode = 'login', variant = 'page', onClose }: AuthPageProps) {
  const oauthError = new URLSearchParams(window.location.search).get('error')
  const mode = initialMode
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [verificationCode, setVerificationCode] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [recoveryMode, setRecoveryMode] = useState(false)
  const [busy, setBusy] = useState(false)
  const [codeBusy, setCodeBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState(oauthError?.endsWith('_unavailable') ? '该快捷登录尚未配置，请先使用邮箱继续' : oauthError ? '快捷登录没有完成，请重试' : '')

  useEffect(() => {
    if (variant !== 'dialog') return
    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [onClose, variant])

  const requestCode = async (purpose: EmailCodePurpose) => {
    setError('')
    setNotice('')
    setCodeBusy(true)
    try {
      const result = await authApi.requestEmailCode(email, purpose)
      setNotice(result.devCode ? `验证码已发送。本地开发验证码：${result.devCode}` : '验证码已发送，请检查邮箱。')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : '验证码发送失败')
    } finally {
      setCodeBusy(false)
    }
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (recoveryMode) {
        await authApi.resetPassword(email, password, verificationCode)
        setRecoveryMode(false)
        setPassword('')
        setVerificationCode('')
        setNotice('密码已更新，请使用新密码登录。')
        return
      }
      if (mode === 'register') await authApi.register(displayName, email, password, verificationCode)
      else await authApi.login(email, password)
      window.location.assign('/')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : '请求失败')
    } finally {
      setBusy(false)
    }
  }

  const openRecovery = () => {
    setRecoveryMode(true)
    setPassword('')
    setVerificationCode('')
    setNotice('')
    setError('')
  }

  const closeRecovery = () => {
    setRecoveryMode(false)
    setPassword('')
    setVerificationCode('')
    setNotice('')
    setError('')
  }

  const emailField = (purpose?: EmailCodePurpose) => <div className="auth-field">
    <label htmlFor="auth-email">邮箱地址</label>
    <div className={purpose ? 'auth-email-control' : undefined}>
      <div className="auth-input"><Mail size={16} /><input id="auth-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" required /></div>
      {purpose && <button className="auth-code-send" type="button" disabled={codeBusy || !email.trim()} onClick={() => requestCode(purpose)}>{codeBusy ? '发送中…' : '发送验证码'}</button>}
    </div>
  </div>

  const codeField = <div className="auth-field">
    <label htmlFor="auth-verification-code">邮箱验证码</label>
    <div className="auth-input"><KeyRound size={16} /><input id="auth-verification-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={verificationCode} onChange={(event) => setVerificationCode(event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="6 位验证码" autoComplete="one-time-code" required /></div>
  </div>

  const passwordField = (isNewPassword = false) => <div className="auth-field">
    <label htmlFor="auth-password">{isNewPassword ? '新密码' : '密码'}</label>
    <div className="auth-input"><LockKeyhole size={16} /><input id="auth-password" type={showPassword ? 'text' : 'password'} minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="至少 8 位字符" autoComplete={isNewPassword || mode === 'register' ? 'new-password' : 'current-password'} required /><button type="button" aria-label={showPassword ? '隐藏密码' : '显示密码'} onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div>
  </div>

  const feedback = <>
    {notice && <div className="auth-message" role="status">{notice}</div>}
    {error && <div className="auth-message error" role="alert">{error}</div>}
  </>

  const recoveryContent = <>
    <div className="auth-recovery-heading">
      <button type="button" aria-label="返回登录" onClick={closeRecovery}><ArrowLeft size={16} /></button>
      <div><h2>找回密码</h2><p>通过注册邮箱接收验证码并设置新密码。</p></div>
    </div>
    <form className="auth-form" onSubmit={submit}>
      {emailField('password-reset')}
      {codeField}
      {passwordField(true)}
      {feedback}
      <button className="auth-submit" disabled={busy || verificationCode.length !== 6}>{busy ? '正在更新…' : '重设密码'} <ArrowRight size={16} /></button>
    </form>
  </>

  const accountContent = <>
    <div className="oauth-grid">
      <a href="/api/auth/oauth/google/start" className="oauth-button"><span className="oauth-g">G</span> 使用 Google 继续</a>
      <a href="/api/auth/oauth/github/start" className="oauth-button"><span className="oauth-github">◖</span> 使用 GitHub 继续</a>
    </div>
    <div className="auth-divider"><span>或使用邮箱</span></div>
    <form className="auth-form" onSubmit={submit}>
      {mode === 'register' && <div className="auth-field"><label htmlFor="auth-name">称呼</label><div className="auth-input"><UserRound size={16} /><input id="auth-name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="例如：纸舟" autoComplete="name" required /></div></div>}
      {emailField(mode === 'register' ? 'register' : undefined)}
      {mode === 'register' && codeField}
      {passwordField()}
      {mode === 'login' && <div className="auth-options"><span /><button type="button" onClick={openRecovery}>忘记密码？</button></div>}
      {feedback}
      <button className="auth-submit" disabled={busy || (mode === 'register' && verificationCode.length !== 6)}>{busy ? '正在验证…' : mode === 'login' ? '登录' : '创建我的空间'} <ArrowRight size={16} /></button>
    </form>
  </>

  const formContent = <>
    <div className="auth-form-brand">
      <img data-testid="auth-brand-logo" src="/assets/logo-transparent.png" alt="transitionship.ai" />
    </div>
    {recoveryMode ? recoveryContent : accountContent}
    <p className="auth-terms"><ShieldCheck size={14} /> {recoveryMode ? '验证码仅用于本次密码重置，成功后已有登录会话会被注销。' : mode === 'register' ? '完成邮箱验证后，账号将用于保存你的转场与 Agent 设置。' : '我们只会使用完成登录所需的信息。'}</p>
    <div className="auth-promise"><div><Check size={14} /><span>匿名优先<br /><small>你决定公开什么</small></span></div><div><Check size={14} /><span>可回撤<br /><small>随时安全退出</small></span></div><div><Check size={14} /><span>Agent 有边界<br /><small>每次对外行动需确认</small></span></div></div>
  </>

  if (variant === 'dialog') {
    const dialogName = mode === 'login' ? '登录 transitionship.ai' : '注册 transitionship.ai'
    return <div className="auth-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose?.() }}>
      <section className="auth-dialog" role="dialog" aria-modal="true" aria-label={dialogName} data-auth-mode={mode}>
        <button className="auth-dialog-close" type="button" aria-label="关闭账户弹窗" onClick={onClose} autoFocus><X size={18} /></button>
        <div className="auth-dialog-content">{formContent}</div>
      </section>
    </div>
  }

  return <main className="auth-page">
    <div className="auth-grain" aria-hidden="true" />
    <section className="auth-visual" aria-label="transitionship.ai 品牌视觉">
      <img src="/assets/auth-surface.jpg" alt="从这里到那里的一条纸船航线" />
      <div className="auth-visual-overlay" />
      <div className="auth-visual-copy"><span className="auth-kicker">from here <ArrowRight size={13} /> to there</span><h1>人生的转弯，<br />从一个可回撤的下一步开始。</h1><p>把处境说清楚，找到正在经历相似转变的人。</p></div>
      <div className="auth-visual-footer"><span>transitionship.ai</span><span>纸舟 · 你的 Agent</span></div>
    </section>
    <section className="auth-panel">
      <div className="auth-panel-top"><a className="auth-close" href="/auth" aria-label="返回账户入口"><X size={18} /></a></div>
      <div className="auth-form-wrap">{formContent}</div>
      <div className="auth-panel-foot">让变化变得可见，也可被你掌握。</div>
    </section>
  </main>
}
