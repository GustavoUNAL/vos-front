import { useCallback, useEffect, useRef, useState } from 'react'
import { askAura } from '../api'
import { useFirstName } from '../hooks/useSessionUser'
import './AuraCallWidget.css'

type CallStatus = 'idle' | 'connecting' | 'listening' | 'thinking' | 'speaking' | 'error'

type SpeechRecognitionLike = {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null
  onerror: ((ev: { error?: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

type SpeechRecognitionEventLike = {
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }>
}

function getSpeechRecognitionCtor():
  | (new () => SpeechRecognitionLike)
  | null {
  const w = window as Window & {
    SpeechRecognition?: new () => SpeechRecognitionLike
    webkitSpeechRecognition?: new () => SpeechRecognitionLike
  }
  return w.SpeechRecognition || w.webkitSpeechRecognition || null
}

/** Voz masculina / robot-amigable en español. */
function pickMaleRobotVoice(): SpeechSynthesisVoice | null {
  if (typeof speechSynthesis === 'undefined') return null
  const voices = speechSynthesis.getVoices()
  if (!voices.length) return null
  const es = voices.filter((v) => /^es([-_]|$)/i.test(v.lang))
  const pool = es.length ? es : voices
  const maleHints =
    /jorge|diego|carlos|miguel|enrique|pablo|andrés|andres|juan|raul|álvaro|alvaro|google español|google spanish|microsoft raul|microsoft alvaro|microsoft pablo|microsoft jorge|microsoft diego|male|hombre/i
  const preferred = pool.find((v) => maleHints.test(v.name))
  if (preferred) return preferred
  return (
    pool.find((v) => /es-CO/i.test(v.lang)) ||
    pool.find((v) => /es-MX/i.test(v.lang)) ||
    pool.find((v) => /es-ES/i.test(v.lang)) ||
    pool[0] ||
    null
  )
}

type Props = {
  baseUrl: string
  open: boolean
  onOpenChange: (open: boolean) => void
  hideFab?: boolean
}

export function AuraCallWidget({
  baseUrl,
  open,
  onOpenChange,
  hideFab = false,
}: Props) {
  const firstName = useFirstName()
  const [status, setStatus] = useState<CallStatus>('idle')
  const [caption, setCaption] = useState('')
  const [userLine, setUserLine] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [elapsed, setElapsed] = useState(0)

  const liveRef = useRef(false)
  const statusRef = useRef<CallStatus>('idle')
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null)
  const timerRef = useRef(0)
  const startedAtRef = useRef(0)
  const baseUrlRef = useRef(baseUrl)
  const handlingRef = useRef(false)

  baseUrlRef.current = baseUrl
  statusRef.current = status

  const setCallStatus = useCallback((s: CallStatus) => {
    statusRef.current = s
    setStatus(s)
  }, [])

  useEffect(() => {
    const load = () => {
      voiceRef.current = pickMaleRobotVoice()
    }
    load()
    if (typeof speechSynthesis !== 'undefined') {
      speechSynthesis.addEventListener('voiceschanged', load)
      return () => speechSynthesis.removeEventListener('voiceschanged', load)
    }
  }, [])

  const stopRecognition = useCallback(() => {
    try {
      recognitionRef.current?.abort()
    } catch {
      /* ignore */
    }
    recognitionRef.current = null
  }, [])

  const hangUp = useCallback(() => {
    liveRef.current = false
    handlingRef.current = false
    stopRecognition()
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
    window.clearInterval(timerRef.current)
    setCallStatus('idle')
    setCaption('')
    setUserLine('')
    setError(null)
    setElapsed(0)
    onOpenChange(false)
  }, [onOpenChange, setCallStatus, stopRecognition])

  const listenRef = useRef<() => void>(() => {})
  const speakAnswerRef = useRef<(text: string) => void>(() => {})

  const handleUserSpeech = useCallback(
    async (text: string) => {
      if (!liveRef.current || !text || handlingRef.current) return
      handlingRef.current = true
      stopRecognition()
      setUserLine(text)
      setCallStatus('thinking')
      try {
        const res = await askAura(baseUrlRef.current, text, 'call')
        if (!liveRef.current) return
        if (!res.answer?.trim()) {
          listenRef.current()
          return
        }
        speakAnswerRef.current(res.answer)
      } catch (e) {
        if (!liveRef.current) return
        setError(e instanceof Error ? e.message : 'Error al hablar con Aura')
        setCallStatus('error')
      } finally {
        handlingRef.current = false
      }
    },
    [setCallStatus, stopRecognition],
  )

  speakAnswerRef.current = (text: string) => {
    if (!liveRef.current) return
    stopRecognition()
    setCaption(text)
    setCallStatus('speaking')
    const u = new SpeechSynthesisUtterance(text)
    const voice = voiceRef.current
    u.lang = voice?.lang || 'es-CO'
    if (voice) u.voice = voice
    // Voz masculina natural (menos robot)
    u.pitch = 0.85
    u.rate = 1.02
    u.volume = 1
    u.onend = () => {
      if (!liveRef.current) return
      listenRef.current()
    }
    u.onerror = () => {
      if (!liveRef.current) return
      listenRef.current()
    }
    speechSynthesis.cancel()
    speechSynthesis.speak(u)
  }

  listenRef.current = () => {
    if (!liveRef.current) return
    const Ctor = getSpeechRecognitionCtor()
    if (!Ctor) {
      setError('Este navegador no soporta reconocimiento de voz. Probá Chrome.')
      setCallStatus('error')
      return
    }
    stopRecognition()
    const rec = new Ctor()
    recognitionRef.current = rec
    rec.lang = 'es-CO'
    rec.continuous = false
    rec.interimResults = true
    rec.maxAlternatives = 1
    setCallStatus('listening')
    setUserLine('')

    rec.onresult = (ev) => {
      let interim = ''
      let finalText = ''
      for (let i = 0; i < ev.results.length; i++) {
        const row = ev.results[i]
        const t = row?.[0]?.transcript || ''
        if ((row as { isFinal?: boolean }).isFinal) finalText += t
        else interim += t
      }
      setUserLine((finalText || interim).trim())
      if (finalText.trim()) {
        void handleUserSpeech(finalText.trim())
      }
    }

    rec.onerror = (ev) => {
      if (!liveRef.current) return
      if (ev.error === 'aborted' || ev.error === 'no-speech') {
        if (liveRef.current && statusRef.current === 'listening') {
          window.setTimeout(() => {
            if (liveRef.current && statusRef.current === 'listening') {
              listenRef.current()
            }
          }, 400)
        }
        return
      }
      setError('No pude escucharte. Tocá Mic otra vez.')
      setCallStatus('error')
    }

    rec.onend = () => {
      if (
        liveRef.current &&
        statusRef.current === 'listening' &&
        recognitionRef.current === rec
      ) {
        window.setTimeout(() => {
          if (liveRef.current && statusRef.current === 'listening') {
            listenRef.current()
          }
        }, 250)
      }
    }

    try {
      rec.start()
    } catch {
      setError('No se pudo iniciar el micrófono.')
      setCallStatus('error')
    }
  }

  const startCall = useCallback(() => {
    setError(null)
    liveRef.current = true
    handlingRef.current = false
    onOpenChange(true)
    setCaption('')
    setUserLine('')
    startedAtRef.current = Date.now()
    window.clearInterval(timerRef.current)
    timerRef.current = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000))
    }, 1000)
    // No saluda sola: espera a que hables
    listenRef.current()
  }, [onOpenChange])

  useEffect(() => {
    if (!open && liveRef.current) {
      hangUp()
      return
    }
    // Abrir desde el dock móvil / chrome → iniciar llamada
    if (open && !liveRef.current && statusRef.current === 'idle') {
      void startCall()
    }
  }, [open, hangUp, startCall])

  useEffect(() => {
    return () => {
      liveRef.current = false
      stopRecognition()
      if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
      window.clearInterval(timerRef.current)
    }
  }, [stopRecognition])

  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0')
  const ss = String(elapsed % 60).padStart(2, '0')

  const statusLabel =
    status === 'connecting'
      ? 'Conectando…'
      : status === 'listening'
        ? 'Escuchando…'
        : status === 'thinking'
          ? 'Aura piensa…'
          : status === 'speaking'
            ? 'Aura habla…'
            : status === 'error'
              ? 'Problema en la línea'
              : 'Listo para llamar'

  return (
    <div
      className={`aura-call${open ? ' aura-call--open' : ''}${hideFab ? ' aura-call--dock-only' : ''}`}
    >
      {!hideFab && !open ? (
        <button
          type="button"
          className="aura-call__fab"
          onClick={() => void startCall()}
          aria-label="Llamar a Aura"
          title="Llamar a Aura"
        >
          <span className="aura-call__fab-icon" aria-hidden>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
              <path
                d="M7.5 3.5c.6-.6 1.6-.5 2.1.2l1.4 2.1c.4.6.3 1.4-.3 1.8l-1.2.8c.8 1.7 2.1 3.1 3.8 3.8l.8-1.2c.4-.6 1.2-.7 1.8-.3l2.1 1.4c.7.5.8 1.5.2 2.1l-1.3 1.3c-.5.5-1.2.7-1.9.5-2.3-.6-4.5-2-6.3-3.8-1.8-1.8-3.2-4-3.8-6.3-.2-.7 0-1.4.5-1.9l1.3-1.3z"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </button>
      ) : null}

      {open ? (
        <>
          <div
            className="aura-call__backdrop"
            onClick={() => hangUp()}
            aria-hidden
          />
          <div
            className="aura-call__panel"
            role="dialog"
            aria-label="Llamada con Aura"
          >
            <div className="aura-call__glow" aria-hidden />
            <header className="aura-call__head">
              <p className="aura-call__brand">Aura</p>
              <p className="aura-call__timer">
                {mm}:{ss}
              </p>
              <p className="aura-call__status">{statusLabel}</p>
            </header>

            <div
              className={`aura-call__orb aura-call__orb--${status}`}
              aria-hidden
            >
              <div className="aura-call__orb-core" />
              <div className="aura-call__orb-ring" />
              <div className="aura-call__orb-ring aura-call__orb-ring--delay" />
            </div>

            <div className="aura-call__captions">
              {caption ? (
                <p className="aura-call__aura-line">{caption}</p>
              ) : (
                <p className="aura-call__aura-line aura-call__aura-line--muted">
                  {firstName
                    ? `Hola ${firstName}. Tocá llamar cuando quieras.`
                    : 'Tocá llamar cuando quieras.'}
                </p>
              )}
              {userLine ? (
                <p className="aura-call__user-line">Vos: {userLine}</p>
              ) : null}
              {error ? <p className="aura-call__error">{error}</p> : null}
            </div>

            <div className="aura-call__controls">
              {status === 'idle' || status === 'error' ? (
                <button
                  type="button"
                  className="aura-call__btn aura-call__btn--call"
                  onClick={() => void startCall()}
                >
                  Llamar
                </button>
              ) : (
                <button
                  type="button"
                  className="aura-call__btn aura-call__btn--mic"
                  onClick={() => listenRef.current()}
                  disabled={status === 'speaking' || status === 'thinking'}
                  title="Volver a escuchar"
                >
                  Mic
                </button>
              )}
              <button
                type="button"
                className="aura-call__btn aura-call__btn--hang"
                onClick={() => hangUp()}
              >
                Colgar
              </button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}
