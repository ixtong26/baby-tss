import { useCallback, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import AuthPage from './AuthPage'
import type { AuthMode } from './AuthPage'

const SYMBOLS = '+&*%￥~<>[]{}()/\\'
const GLYPHS = `transition.ship-ai${SYMBOLS}cds0123456789.-`
const RIGHT_GLYPHS = `01cds.${SYMBOLS}=?_:`
const WORDMARK = 'transitionship.ai'
const BOAT_START_POSITION = 4
const BOAT_END_POSITION = 96
const BOAT_REBOUND_DISTANCE = 25
const TIMELINE_START_YEAR = 2026
const TIMELINE_FINITE_END_POSITION = BOAT_END_POSITION - 1
const TIMELINE_FINITE_END_YEAR = 9999

const timelineYearAt = (position: number) => {
  const progress = (position - BOAT_START_POSITION) / (TIMELINE_FINITE_END_POSITION - BOAT_START_POSITION)
  return Math.round(TIMELINE_START_YEAR + progress * (TIMELINE_FINITE_END_YEAR - TIMELINE_START_YEAR))
}

const formatTimelineYear = (position: number) => (
  position >= BOAT_END_POSITION ? '∞' : String(timelineYearAt(position))
)

const glyphRows = Array.from({ length: 112 }, (_, row) => {
  const edge = 86 + Math.round(12 * Math.sin(row * 0.31) + 6 * Math.sin(row * 0.73))
  return Array.from({ length: 110 }, (_, column) => {
    if (column > edge) return ' '
    const signal = (row * 43 + column * 71 + row * column * 3) % 101
    const taper = 18 + Math.max(0, column - 58) * 1.25
    if (signal < taper || (row > 17 && row < 25 && column > 8 && signal < 36)) return ' '
    return GLYPHS[(row * 11 + column * 7 + signal) % GLYPHS.length]
  }).join('')
})

const dotField = Array.from({ length: 720 }, (_, index) => ({
  character: index % 2 === 0 ? RIGHT_GLYPHS[(index / 2) % RIGHT_GLYPHS.length] : '',
  left: `${2 + ((index * 47 + (index % 9) * 13) % 96)}%`,
  top: `${1 + ((index * 29 + Math.floor(index / 5) * 17) % 98)}%`,
  size: 1.4 + (index % 5) * 0.65,
  delay: `${-((index * 0.23) % 11).toFixed(2)}s`,
  duration: `${7.4 + (index % 9) * 0.58}s`,
  opacity: 0.17 + (index % 7) * 0.055,
}))

const clampBoatPosition = (value: number) => Math.min(BOAT_END_POSITION, Math.max(BOAT_START_POSITION, value))

export default function AuthGateway() {
  const routeRef = useRef<HTMLDivElement>(null)
  const draggingRef = useRef(false)
  const [boatPosition, setBoatPosition] = useState(BOAT_START_POSITION)
  const [isRebounding, setIsRebounding] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [wordmarkCycle, setWordmarkCycle] = useState(0)
  const [authMode, setAuthMode] = useState<AuthMode | null>(null)
  const boatYear = formatTimelineYear(boatPosition)
  const accessibleBoatYear = boatYear === '∞' ? '无穷' : boatYear

  const updateBoatFromPointer = useCallback((clientX: number) => {
    const route = routeRef.current?.getBoundingClientRect()
    if (!route || route.width === 0) return
    const nextPosition = ((clientX - route.left) / route.width) * 100
    setBoatPosition(Math.round(clampBoatPosition(nextPosition)))
  }, [])

  const startDragging = (event: PointerEvent<HTMLButtonElement>) => {
    draggingRef.current = true
    setIsDragging(true)
    setIsRebounding(false)
    event.currentTarget.setPointerCapture(event.pointerId)
    updateBoatFromPointer(event.clientX)
  }

  const continueDragging = (event: PointerEvent<HTMLButtonElement>) => {
    if (draggingRef.current) updateBoatFromPointer(event.clientX)
  }

  const stopDragging = (event: PointerEvent<HTMLButtonElement>) => {
    draggingRef.current = false
    setIsDragging(false)
    const reachedInfinity = boatPosition >= BOAT_END_POSITION
    const reboundPosition = reachedInfinity
      ? BOAT_END_POSITION
      : clampBoatPosition(boatPosition - BOAT_REBOUND_DISTANCE)
    setIsRebounding(!reachedInfinity && reboundPosition < boatPosition)
    setBoatPosition(reboundPosition)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  const moveBoatWithKeyboard = (event: KeyboardEvent<HTMLButtonElement>) => {
    const keyMoves: Record<string, number> = {
      ArrowLeft: -4,
      ArrowDown: -4,
      ArrowRight: 4,
      ArrowUp: 4,
    }

    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      setIsDragging(false)
      setIsRebounding(false)
      setBoatPosition(event.key === 'Home' ? BOAT_START_POSITION : BOAT_END_POSITION)
      return
    }

    const movement = keyMoves[event.key]
    if (!movement) return
    event.preventDefault()
    setIsDragging(false)
    setIsRebounding(false)
    setBoatPosition((position) => clampBoatPosition(position + movement))
  }

  return (
    <main className="auth-gateway">
      <div className="auth-gateway-glyphs" data-testid="gateway-left-field" aria-hidden="true">
        {glyphRows.map((row, index) => (
          <span
            key={index}
            className={`field-depth-${index % 5}`}
            style={{
              animationDelay: `${-((index * 0.17) % 9).toFixed(2)}s`,
              animationDuration: `${9.2 + (index % 7) * 0.7}s`,
            }}
          >
            {row}
          </span>
        ))}
      </div>

      <div className="auth-gateway-dots" data-testid="gateway-right-field" aria-hidden="true">
        {dotField.map((dot, index) => (
          <span
            key={index}
            className={`${dot.character ? 'is-glyph' : 'is-dot'} field-depth-${index % 5}`}
            style={{
              left: dot.left,
              top: dot.top,
              width: dot.size,
              height: dot.size,
              animationDelay: dot.delay,
              animationDuration: dot.duration,
              opacity: dot.opacity,
            }}
          >
            {dot.character}
          </span>
        ))}
      </div>

      <section className="auth-gateway-journey" aria-label="账户入口">
        <div className="auth-gateway-point auth-gateway-origin">
          <span>from here</span>
          <button type="button" onClick={() => setAuthMode('register')}>Register/注册</button>
        </div>

        <div className="auth-gateway-route" ref={routeRef} data-testid="gateway-route">
          <span className={`auth-gateway-route-line${isDragging ? ' is-dragging' : ''}`} data-testid="gateway-route-line" aria-hidden="true" />
          <ArrowRight className="auth-gateway-route-arrow" size={25} strokeWidth={1} aria-hidden="true" />
          <button
            className={`auth-gateway-boat${isRebounding ? ' is-rebounding' : ''}`}
            type="button"
            role="slider"
            aria-label="沿航线移动小船"
            aria-valuemin={4}
            aria-valuemax={96}
            aria-valuenow={boatPosition}
            aria-valuetext={`航线位置 ${boatPosition}%，年份 ${accessibleBoatYear}`}
            style={{ left: `${boatPosition}%` }}
            onPointerDown={startDragging}
            onPointerMove={continueDragging}
            onPointerUp={stopDragging}
            onPointerCancel={stopDragging}
            onLostPointerCapture={() => { draggingRef.current = false; setIsDragging(false) }}
            onKeyDown={moveBoatWithKeyboard}
          >
            <img
              className="auth-gateway-boat-mark"
              data-testid="original-boat-mark"
              src="/assets/logo-icon-transparent.png"
              alt=""
              draggable="false"
            />
            <span
              className="auth-gateway-boat-date"
              data-testid="boat-date"
              aria-live="polite"
              aria-atomic="true"
            >
              {boatYear}
            </span>
          </button>
        </div>

        <div className="auth-gateway-point auth-gateway-destination">
          <span>to there</span>
          <button type="button" onClick={() => setAuthMode('login')}>Log in/登录</button>
        </div>
      </section>

      <button
        type="button"
        className="auth-gateway-wordmark"
        aria-label="transitionship.ai"
        data-animation-cycle={wordmarkCycle}
        onClick={() => setWordmarkCycle((cycle) => cycle + 1)}
      >
        <span key={wordmarkCycle} className="auth-gateway-wordmark-text" aria-hidden="true">
          {WORDMARK}
        </span>
      </button>

      {authMode && <AuthPage key={authMode} initialMode={authMode} variant="dialog" onClose={() => setAuthMode(null)} />}
    </main>
  )
}
