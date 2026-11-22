import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { askAura } from '../api'
import { useMobileChatKeyboard } from '../hooks/useMobileChatKeyboard'
import { AuraCallWidget } from './AuraCallWidget'
import './VosAssistantWidget.css'
import './AuraChatWidget.css'

type ChatMessage = {
  id: string
  role: 'user' | 'assistant'
  text: string
  animate?: boolean
}

function sanitizePartialMarkdown(text: string): string {
  const open = (text.match(/\*\*/g) ?? []).length
  if (open % 2 === 1) return text.replace(/\*\*([^*]*)$/, '$1')
  return text
}

function formatInline(text: string): ReactNode[] {
  const safe = sanitizePartialMarkdown(text)
  return safe.split(/(\*\*[^*]+\*\*)/g).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i}>{part.slice(2, -2)}</strong>
    }
    return <span key={i}>{part}</span>
  })
}

function MessageBody({ text }: { text: string }) {
  return (
    <>
      {text.split('\n').map((line, i) => (
        <p key={i}>{formatInline(line)}</p>
      ))}
    </>
  )
}

function Typewriter({
  text,
  onTick,
  onDone,
}: {
  text: string
  onTick?: () => void
  onDone?: () => void
}) {
  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [displayed, setDisplayed] = useState(reduced ? text : '')
  const onTickRef = useRef(onTick)
  const onDoneRef = useRef(onDone)
  onTickRef.current = onTick
  onDoneRef.current = onDone

  useEffect(() => {
    if (reduced) {
      setDisplayed(text)
      onDoneRef.current?.()
      return
    }
    setDisplayed('')
    const tokens = text.match(/\S+\s*|\n/g) ?? [text]
    let index = 0
    let built = ''
    let timer = 0
    const step = () => {
      if (index >= tokens.length) {
        setDisplayed(text)
        onDoneRef.current?.()
        return
      }
      built += tokens[index]
      index += 1
      setDisplayed(built)
      onTickRef.current?.()
      timer = window.setTimeout(step, 22)
    }
    timer = window.setTimeout(step, 180)
    return () => window.clearTimeout(timer)
  }, [text, reduced])

  return (
    <span className="vos-assistant__typewriter">
      <MessageBody text={displayed} />
      {displayed !== text ? (
        <span className="vos-assistant__cursor" aria-hidden>
          |
        </span>
      ) : null}
    </span>
  )
}

type Props = {
  baseUrl: string
  open: boolean
  onOpenChange: (open: boolean) => void
  hideFab?: boolean
  /** Módulo a pantalla completa (sin flotante / backdrop). */
  embedded?: boolean
}

export function AuraChatWidget({
  baseUrl,
  open,
  onOpenChange,
  hideFab = false,
  embedded = false,
}: Props) {
  const isOpen = embedded || open
  const [mode, setMode] = useState<'chat' | 'call'>('chat')
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const rootRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const keyboardOpen = useMobileChatKeyboard(
    isOpen && mode === 'chat',
    rootRef,
  )

  useEffect(() => {
    if (!isOpen) setMode('chat')
  }, [isOpen])

  const scrollToEnd = useCallback(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [])

  const finishTyping = useCallback((id: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, animate: false } : m)),
    )
  }, [])

  useEffect(() => {
    if (!isOpen || mode !== 'chat') return
    scrollToEnd()
  }, [messages, isOpen, mode, busy, scrollToEnd])

  const send = useCallback(
    async (question: string) => {
      const q = question.trim()
      if (!q || busy) return
      setInput('')
      setMessages((prev) => [
        ...prev,
        { id: `u-${Date.now()}`, role: 'user', text: q },
      ])
      setBusy(true)
      try {
        const { answer } = await askAura(baseUrl, q, 'chat')
        if (!answer?.trim()) return
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: answer,
            animate: true,
          },
        ])
      } catch (e) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            text:
              e instanceof Error
                ? e.message
                : 'No pude responder. Revisá que la API esté activa.',
            animate: true,
          },
        ])
      } finally {
        setBusy(false)
      }
    },
    [baseUrl, busy],
  )

  return (
    <div
      ref={rootRef}
      className={[
        'vos-assistant',
        'aura-chat',
        embedded ? ' aura-chat--embedded' : '',
        isOpen ? ' vos-assistant--open' : '',
        hideFab || embedded ? ' vos-assistant--dock-only' : '',
        keyboardOpen ? ' vos-assistant--kb' : '',
      ]
        .filter(Boolean)
        .join('')}
    >
      {isOpen && mode === 'chat' && !embedded ? (
        <button
          type="button"
          className="vos-assistant__backdrop"
          aria-label="Cerrar asistente Aura"
          onClick={() => onOpenChange(false)}
        />
      ) : null}

      {isOpen && mode === 'call' ? (
        <AuraCallWidget
          baseUrl={baseUrl}
          open
          hideFab
          onOpenChange={(callOpen) => {
            if (!callOpen) setMode('chat')
          }}
        />
      ) : null}

      {isOpen && mode === 'chat' ? (
        <div
          className="vos-assistant__panel aura-chat__panel"
          role={embedded ? 'region' : 'dialog'}
          aria-label="Aura"
        >
          <header className="vos-assistant__head aura-chat__head">
            <div className="vos-assistant__head-title">
              <div className="vos-assistant__avatar aura-chat__avatar" aria-hidden>
                <span>A</span>
              </div>
              <div>
                <strong>Aura</strong>
                <span>Tu agente · habla cuando vos quieras</span>
              </div>
            </div>
            <div className="aura-chat__head-actions">
              <button
                type="button"
                className="aura-chat__call-btn"
                onClick={() => setMode('call')}
              >
                Llamar
              </button>
              {!embedded ? (
                <button
                  type="button"
                  className="vos-assistant__close"
                  aria-label="Cerrar asistente"
                  onClick={() => onOpenChange(false)}
                >
                  ×
                </button>
              ) : null}
            </div>
          </header>

          <div className="vos-assistant__messages" ref={listRef}>
            {messages.length === 0 && !busy ? (
              <div className="aura-chat__quiet">
                <p>En silencio.</p>
                <p className="aura-chat__quiet-hint">
                  Saludá o escribí cuando quieras. Sin sugerencias.
                </p>
              </div>
            ) : null}
            {messages.map((m) => (
              <div
                key={m.id}
                className={`vos-assistant__row vos-assistant__row--${m.role}`}
              >
                {m.role === 'assistant' ? (
                  <div
                    className="vos-assistant__mini-avatar aura-chat__mini"
                    aria-hidden
                  >
                    A
                  </div>
                ) : null}
                <div
                  className={`vos-assistant__bubble vos-assistant__bubble--${m.role}`}
                >
                  {m.role === 'assistant' ? (
                    m.animate ? (
                      <Typewriter
                        text={m.text}
                        onTick={scrollToEnd}
                        onDone={() => finishTyping(m.id)}
                      />
                    ) : (
                      <MessageBody text={m.text} />
                    )
                  ) : (
                    <p>{m.text}</p>
                  )}
                </div>
              </div>
            ))}
            {busy ? (
              <div className="vos-assistant__row vos-assistant__row--assistant">
                <div
                  className="vos-assistant__mini-avatar aura-chat__mini"
                  aria-hidden
                >
                  A
                </div>
                <div className="vos-assistant__bubble vos-assistant__bubble--assistant vos-assistant__typing">
                  <span className="vos-assistant__typing-label">Pensando</span>
                  <span className="vos-assistant__dot" />
                  <span className="vos-assistant__dot" />
                  <span className="vos-assistant__dot" />
                </div>
              </div>
            ) : null}
          </div>

          <div className="vos-assistant__composer">
            <form
              className="vos-assistant__form"
              onSubmit={(e) => {
                e.preventDefault()
                void send(input)
              }}
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Escribí cuando quieras…"
                disabled={busy}
                enterKeyHint="send"
                autoComplete="off"
                aria-label="Mensaje para Aura"
              />
              <button type="submit" disabled={busy || !input.trim()}>
                Enviar
              </button>
            </form>
          </div>
        </div>
      ) : null}

      {!hideFab && !embedded ? (
        <button
          type="button"
          className="vos-assistant__fab aura-chat__fab"
          aria-label={open ? 'Cerrar Aura' : 'Abrir Aura'}
          aria-expanded={open}
          onClick={() => onOpenChange(!open)}
        >
          <span className="vos-assistant__fab-inner">A</span>
          <span className="aura-chat__fab-label">Aura</span>
        </button>
      ) : null}
    </div>
  )
}
