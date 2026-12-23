import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react'
import {
  CalendarDays,
  CheckSquare,
  ClipboardList,
  FolderKanban,
  HardHat,
  MessageCircle,
  Package,
  ShoppingBag,
  ShoppingCart,
  Stethoscope,
  Users,
  Wallet,
} from 'lucide-react'
import { BRAND_NAME } from '../../lib/brand'
import { getLoginUrl, getRegisterUrl } from '../../lib/authRoutes'
import { BrandMark } from '../BrandMark'
import { SiteFooter } from '../SiteFooter'

type Props = {
  theme?: 'dark' | 'light'
  onToggleTheme?: () => void
  onLoginClick?: () => void
  onStartClick?: () => void
}

type DemoAnswer = {
  id: string
  keys: string[]
  q: string
  a: string
  meta: string
  figure?: string
  hint?: string
  steps: string[]
  slots?: { time: string; label: string }[]
}

const NAV = [
  { id: 'productos', label: 'Productos' },
  { id: 'modulos', label: 'Módulos' },
  { id: 'empresas', label: 'Empresas' },
  { id: 'inteligencia', label: 'Inteligencia' },
] as const

const MODULES = [
  { label: 'Ventas', icon: ShoppingBag, hint: 'Caja, cobros y mostrador' },
  { label: 'Inventario', icon: Package, hint: 'Stock, recetas e insumos' },
  { label: 'Compras', icon: ShoppingCart, hint: 'Pedidos y proveedores' },
  { label: 'Finanzas', icon: Wallet, hint: 'Caja, cobros y pagos' },
  { label: 'Agenda', icon: CalendarDays, hint: 'Turnos y disponibilidad' },
  { label: 'Citas', icon: ClipboardList, hint: 'Reservas y seguimiento' },
  { label: 'Clínica', icon: Stethoscope, hint: 'Pacientes e historia' },
  { label: 'Proyectos', icon: FolderKanban, hint: 'Clientes y entregas' },
  { label: 'Obras', icon: HardHat, hint: 'Visitas y materiales' },
  { label: 'Personal', icon: Users, hint: 'Equipo y turnos' },
  { label: 'Tareas', icon: CheckSquare, hint: 'Pendientes del día' },
  { label: 'Asistente', icon: MessageCircle, hint: 'Consulta la operación' },
] as const

const BUSINESSES = [
  { name: 'Cafetería', hint: 'Caja, recetas e inventario', tag: '01' },
  { name: 'Restaurante', hint: 'Comandas, insumos y personal', tag: '02' },
  { name: 'Tienda', hint: 'Catálogo, stock y mostrador', tag: '03' },
  { name: 'Barbería', hint: 'Agenda pública y cobro', tag: '04' },
  { name: 'Clínica', hint: 'Pacientes, citas e inventario', tag: '05' },
  { name: 'Servicios', hint: 'Clientes, proyectos y seguimiento', tag: '06' },
  { name: 'Energía y obras', hint: 'Visitas, materiales y cuadrilla', tag: '07' },
  { name: 'Otro negocio', hint: 'Módulos a la medida', tag: '08' },
] as const

const TALKS = [
  {
    id: 'caja',
    label: 'Caja',
    q: '¿Cómo cerró la caja?',
    a: 'Caja $312.400. Nequi $170.000. El turno cerró sin diferencias.',
    meta: 'Finanzas · hoy 18:42',
  },
  {
    id: 'citas',
    label: 'Agenda',
    q: '¿Qué citas hay mañana?',
    a: 'Control 09:00, valoración 11:30 y seguimiento 16:00.',
    meta: 'Agenda · mañana',
  },
  {
    id: 'obra',
    label: 'Obras',
    q: '¿Qué material falta en la obra?',
    a: 'Cable 12. Quedan 18 metros. El resto del pedido ya está en sitio.',
    meta: 'Obras · inventario',
  },
  {
    id: 'cobro',
    label: 'Cobros',
    q: '¿Cuánto hay por cobrar?',
    a: 'Dos cobros pendientes. El más alto es de $1.240.000.',
    meta: 'Finanzas · cartera',
  },
] as const

const DEMO: DemoAnswer[] = [
  {
    id: 'caja',
    keys: ['caja', 'cerro', 'cierre', 'nequi', 'efectivo', 'vendio', 'venta'],
    q: '¿Cómo cerró la caja?',
    a: 'Caja $312.400. Nequi $170.000. El turno cerró sin diferencias.',
    meta: 'Finanzas · hoy 18:42',
    figure: '$312.400',
    hint: 'Caja de hoy, Nequi $170.000.',
    steps: ['Leyó caja y Nequi', 'Cruzó el turno de hoy', 'Confirmó el cierre'],
  },
  {
    id: 'citas',
    keys: ['cita', 'citas', 'agenda', 'manana', 'turno', 'valoracion', 'control'],
    q: '¿Qué citas hay mañana?',
    a: 'Control 09:00, valoración 11:30 y seguimiento 16:00.',
    meta: 'Agenda · mañana',
    figure: '3 citas',
    hint: 'Mañana: control, valoración y seguimiento.',
    steps: ['Abrió la agenda', 'Filtró el día de mañana', 'Confirmó 3 citas'],
    slots: [
      { time: '09:00', label: 'Control' },
      { time: '11:30', label: 'Valoración' },
      { time: '16:00', label: 'Seguimiento' },
      { time: '17:30', label: 'Cierre de caja' },
    ],
  },
  {
    id: 'hoy',
    keys: ['hoy'],
    q: '¿Qué hay hoy?',
    a: 'Hoy quedan 2 citas: seguimiento 15:00 y cierre de caja 18:00.',
    meta: 'Agenda · hoy',
    figure: '2 citas',
    hint: 'Hoy: seguimiento y cierre de caja.',
    steps: ['Abrió la agenda', 'Filtró el día de hoy', 'Confirmó 2 citas'],
    slots: [
      { time: '15:00', label: 'Seguimiento' },
      { time: '18:00', label: 'Cierre de caja' },
    ],
  },
  {
    id: 'obra',
    keys: ['obra', 'obras', 'material', 'cable', 'falta'],
    q: '¿Qué material falta en la obra?',
    a: 'Cable 12. Quedan 18 metros. El resto del pedido ya está en sitio.',
    meta: 'Obras · inventario',
    figure: '18 m',
    hint: 'Cable 12 pendiente en obra.',
    steps: ['Leyó el inventario de obra', 'Cruzó el pedido abierto', 'Confirmó el faltante'],
  },
  {
    id: 'cobro',
    keys: ['cobrar', 'cobro', 'cobros', 'cartera', 'pendiente', 'deuda'],
    q: '¿Cuánto hay por cobrar?',
    a: 'Dos cobros pendientes. El más alto es de $1.240.000.',
    meta: 'Finanzas · cartera',
    figure: '$1.240.000',
    hint: 'El cobro más alto sigue pendiente.',
    steps: ['Leyó cartera', 'Ordenó por monto', 'Confirmó 2 pendientes'],
  },
  {
    id: 'stock',
    keys: ['inventario', 'stock', 'insumo', 'queda', 'quedan'],
    q: '¿Qué queda en inventario?',
    a: 'Café en grano: 4,2 kg. Leche: 11 L. El resto está sobre el mínimo.',
    meta: 'Inventario · ahora',
    figure: '4,2 kg',
    hint: 'Café en grano, el insumo más justo.',
    steps: ['Leyó existencias', 'Comparó con el mínimo', 'Marcó el café en grano'],
  },
]

const FALLBACK: DemoAnswer = {
  id: 'fallback',
  keys: [],
  q: '',
  a: 'En esta demo respondo sobre caja, agenda, obras, inventario y cobros. Entra para consultar los datos reales de tu empresa.',
  meta: 'Demo · VOS IA',
  figure: 'Demo',
  hint: 'Prueba: ¿Cómo cerró la caja?',
  steps: ['Leyó la pregunta', 'Buscó en la demo', 'Dejó una pista para continuar'],
}

const LIVE = [
  { time: '09:41:07', path: 'caja.cerrar', module: 'finanzas', status: '200' },
  { time: '09:41:05', path: 'stock.consultar', module: 'inventario', status: '200' },
  { time: '09:41:02', path: 'citas.manana', module: 'agenda', status: '200' },
  { time: '09:40:58', path: 'obra.material', module: 'obras', status: '200' },
  { time: '09:40:51', path: 'cartera.pendiente', module: 'finanzas', status: '200' },
] as const

const AGENDA_DEFAULT = DEMO[1].slots ?? []

function fold(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
}

function hasKey(text: string, key: string) {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`).test(text)
}

function matchDemo(question: string): DemoAnswer {
  const text = fold(question)
  let best: DemoAnswer | null = null
  let score = 0
  let longest = 0
  for (const item of DEMO) {
    const hits = item.keys.filter((key) => hasKey(text, key))
    const next = hits.length
    const nextLongest = hits.reduce((max, key) => Math.max(max, key.length), 0)
    if (next > score || (next === score && nextLongest > longest)) {
      best = item
      score = next
      longest = nextLongest
    }
  }
  if (hasKey(text, 'hoy') && (hasKey(text, 'cita') || hasKey(text, 'citas') || hasKey(text, 'agenda') || hasKey(text, 'hay'))) {
    return DEMO.find((item) => item.id === 'hoy') ?? FALLBACK
  }
  return best ?? FALLBACK
}

function thinkMs() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 160 : 900
}

function scrollToId(id: string) {
  const shell = document.querySelector('.public-shell')
  const el = document.getElementById(id)
  if (!shell || !el) return
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const top = el.getBoundingClientRect().top - shell.getBoundingClientRect().top + shell.scrollTop - 72
  shell.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' })
}

function SectionRule() {
  return (
    <div className="vh-rule" aria-hidden>
      <span />
    </div>
  )
}

function AskComposer({
  value,
  onChange,
  onSubmit,
  placeholder,
  busy = false,
  inputRef,
}: {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  placeholder: string
  busy?: boolean
  inputRef?: { current: HTMLInputElement | null }
}) {
  function submit(e: FormEvent) {
    e.preventDefault()
    onSubmit()
  }

  return (
    <form className="vh-composer" onSubmit={submit}>
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        autoComplete="off"
        enterKeyHint="send"
        disabled={busy}
      />
      <button type="submit" disabled={busy || !value.trim()} aria-label="Enviar pregunta">
        ↑
      </button>
    </form>
  )
}

export function VosHome({
  theme = 'light',
  onToggleTheme,
  onLoginClick,
  onStartClick,
}: Props) {
  const loginUrl = getLoginUrl()
  const startUrl = getRegisterUrl()
  const intelInput = useRef<HTMLInputElement>(null)
  const timers = useRef<number[]>([])
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [talk, setTalk] = useState(0)
  const [intelDraft, setIntelDraft] = useState('')
  const [intelLive, setIntelLive] = useState<{
    id: string
    q: string
    a: string
    meta: string
    thinking: boolean
  } | null>(null)
  const [chatDraft, setChatDraft] = useState('')
  const [chatAsk, setChatAsk] = useState('¿Cómo cerró la caja?')
  const [chatAnswer, setChatAnswer] = useState(DEMO[0])
  const [chatThinking, setChatThinking] = useState(false)
  const [motorDraft, setMotorDraft] = useState('')
  const [motorAnswer, setMotorAnswer] = useState(DEMO[0])
  const [motorThinking, setMotorThinking] = useState(false)
  const [agendaDraft, setAgendaDraft] = useState('')
  const [agendaTitle, setAgendaTitle] = useState('Mañana · 3 citas')
  const [agendaSlots, setAgendaSlots] = useState(AGENDA_DEFAULT)
  const [agendaNote, setAgendaNote] = useState('')
  const [agendaThinking, setAgendaThinking] = useState(false)
  const night = theme === 'dark'

  useEffect(() => {
    document.title = `${BRAND_NAME} — La infraestructura inteligente para gestionar empresas`
    document.querySelector('meta[name="description"]')?.setAttribute(
      'content',
      'VOS IA reúne ventas, inventario, agenda, clínica, obras e inteligencia para distintos tipos de empresa.',
    )
  }, [])

  useEffect(() => {
    const shell = document.querySelector('.public-shell')
    if (!shell) return
    const onScroll = () => setScrolled(shell.scrollTop > 8)
    onScroll()
    shell.addEventListener('scroll', onScroll, { passive: true })
    return () => shell.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => window.clearTimeout(id))
    }
  }, [])

  function later(fn: () => void) {
    const id = window.setTimeout(fn, thinkMs())
    timers.current.push(id)
  }

  function go(id: string) {
    setOpen(false)
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => scrollToId(id))
    })
  }

  function tryQuestion() {
    go('inteligencia')
    window.setTimeout(() => intelInput.current?.focus(), 420)
  }

  function login(e: MouseEvent<HTMLAnchorElement>) {
    if (!onLoginClick) return
    e.preventDefault()
    onLoginClick()
  }

  function start(e: MouseEvent<HTMLAnchorElement>) {
    if (!onStartClick) return
    e.preventDefault()
    onStartClick()
  }

  function askIntel(question: string) {
    const q = question.trim()
    if (!q || intelLive?.thinking) return
    const hit = matchDemo(q)
    setIntelDraft('')
    setIntelLive({ id: hit.id, q, a: '', meta: hit.meta, thinking: true })
    const idx = TALKS.findIndex((item) => item.id === hit.id)
    if (idx >= 0) setTalk(idx)
    later(() => {
      setIntelLive({ id: hit.id, q, a: hit.a, meta: hit.meta, thinking: false })
    })
  }

  function askChat() {
    const q = chatDraft.trim()
    if (!q || chatThinking) return
    const hit = matchDemo(q)
    setChatDraft('')
    setChatAsk(q)
    setChatThinking(true)
    later(() => {
      setChatAnswer(hit)
      setChatThinking(false)
    })
  }

  function askMotor() {
    const q = motorDraft.trim()
    if (!q || motorThinking) return
    const hit = matchDemo(q)
    setMotorDraft('')
    setMotorThinking(true)
    later(() => {
      setMotorAnswer(hit)
      setMotorThinking(false)
    })
  }

  function askAgenda() {
    const q = agendaDraft.trim()
    if (!q || agendaThinking) return
    const hit = matchDemo(q)
    setAgendaDraft('')
    setAgendaThinking(true)
    later(() => {
      if (hit.slots?.length) {
        setAgendaSlots(hit.slots)
        setAgendaTitle(hit.id === 'hoy' ? 'Hoy · 2 citas' : 'Mañana · 3 citas')
        setAgendaNote('')
      } else {
        setAgendaNote(hit.a)
        setAgendaTitle(hit.meta)
      }
      setAgendaThinking(false)
    })
  }

  const currentTalk = TALKS[talk] ?? TALKS[0]
  const selectedTalk = intelLive ? TALKS.findIndex((item) => item.id === intelLive.id) : talk
  const intelQ = intelLive?.q ?? currentTalk.q
  const intelA = intelLive ? intelLive.a : currentTalk.a
  const intelMeta = intelLive?.meta ?? currentTalk.meta
  const intelThinking = Boolean(intelLive?.thinking)

  return (
    <>
      <header className={scrolled ? 'vh-nav is-scrolled' : 'vh-nav'}>
        <div className="vh-wrap vh-nav__bar">
          <a
            className="vh-nav__brand"
            href="#/"
            aria-label={`${BRAND_NAME} inicio`}
            onClick={(e) => {
              e.preventDefault()
              go('top')
            }}
          >
            <BrandMark size="sm" />
          </a>
          <ul className="vh-nav__links">
            {NAV.map((item) => (
              <li key={item.id}>
                <button type="button" onClick={() => go(item.id)}>
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
          <div className="vh-nav__actions">
            <ThemeButton night={night} onToggle={onToggleTheme} />
            <a className="vh-btn vh-btn--ghost" href={loginUrl} onClick={login}>
              Entrar
            </a>
            <a className="vh-btn vh-btn--solid" href={startUrl} onClick={start}>
              Comenzar
            </a>
          </div>
          <ThemeButton night={night} onToggle={onToggleTheme} compact />
          <button
            type="button"
            className={open ? 'vh-nav__menu is-open' : 'vh-nav__menu'}
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <span />
            <span />
          </button>
        </div>
        <div className={open ? 'vh-wrap vh-drawer is-open' : 'vh-wrap vh-drawer'}>
          {NAV.map((item) => (
            <button key={item.id} type="button" onClick={() => go(item.id)}>
              {item.label}
            </button>
          ))}
          <button type="button" onClick={onToggleTheme}>
            {night ? 'Modo claro' : 'Modo nocturno'}
          </button>
          <a href={loginUrl} onClick={login}>
            Entrar
          </a>
          <a className="vh-btn vh-btn--solid" href={startUrl} onClick={start}>
            Comenzar
          </a>
        </div>
      </header>

      <main id="top">
        <section className="vh-hero" aria-labelledby="vh-hero-title">
          <div className="vh-wrap">
            <p className="vh-kicker">
              <span>VOS IA</span>
              <span>Infraestructura para empresas</span>
            </p>
            <div className="vh-hero__grid">
              <h1 id="vh-hero-title">
                Opera más lejos
                <br />
                con VOS.
              </h1>
              <p className="vh-hero__lead">
                <strong>IA para la operación.</strong> Pregunta sobre caja, inventario, agenda y
                finanzas. Responde con los datos de tu empresa.
              </p>
              <div className="vh-hero__cta">
                <a className="vh-btn vh-btn--solid" href={startUrl} onClick={start}>
                  Comenzar
                </a>
                <button className="vh-btn vh-btn--quiet" type="button" onClick={tryQuestion}>
                  Probar una pregunta
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="vh-section" id="productos" aria-labelledby="vh-products">
          <div className="vh-wrap">
            <SectionRule />
            <p className="vh-label" id="vh-products">
              Productos
            </p>
            <ul className="vh-cards">
              <li>
                <article className="vh-card">
                  <div className="vh-card__copy">
                    <h2>Consultas</h2>
                    <p>Pregunta en lenguaje natural y recibe la cifra exacta de la operación.</p>
                  </div>
                  <span className="vh-card__tag">VOS CHAT</span>
                  <div className="vh-mock vh-mock--chat">
                    <p className="vh-bubble">{chatAsk}</p>
                    <div className="vh-panel">
                      <header>
                        <span>VOS</span>
                        <em>{chatThinking ? 'Pensando…' : '2 fuentes'}</em>
                      </header>
                      <strong>{chatThinking ? '···' : chatAnswer.figure}</strong>
                      <span>{chatThinking ? 'Leyendo la operación.' : chatAnswer.hint}</span>
                      <div className="vh-split">
                        <i style={{ height: '62%' }} />
                        <i style={{ height: '38%' }} />
                      </div>
                    </div>
                    <AskComposer
                      value={chatDraft}
                      onChange={setChatDraft}
                      onSubmit={askChat}
                      placeholder="Pregunta sobre la operación"
                      busy={chatThinking}
                    />
                  </div>
                </article>
              </li>
              <li>
                <article className="vh-card">
                  <div className="vh-card__copy">
                    <h2>Módulos</h2>
                    <p>Ventas, inventario, agenda, clínica y obras en un mismo sistema.</p>
                  </div>
                  <span className="vh-card__tag">VOS OS</span>
                  <div className="vh-mock vh-mock--mods" aria-hidden>
                    {MODULES.slice(0, 6).map((item) => (
                      <div key={item.label} className="vh-row">
                        <i />
                        <span>{item.label}</span>
                        <em>Activo</em>
                      </div>
                    ))}
                  </div>
                </article>
              </li>
              <li>
                <article className="vh-card">
                  <div className="vh-card__copy">
                    <h2>Motor</h2>
                    <p>Lee los módulos, cruza los datos y responde con precisión.</p>
                  </div>
                  <span className="vh-card__tag">VOS IA</span>
                  <div className="vh-mock vh-mock--engine">
                    <div className="vh-panel">
                      <header>
                        <span>{motorThinking ? 'Pensando…' : 'Pensó 1s'}</span>
                      </header>
                      {motorThinking ? (
                        <p className="vh-engine__wait">Cruzando los módulos.</p>
                      ) : (
                        <>
                          <ol>
                            {motorAnswer.steps.map((step) => (
                              <li key={step}>{step}</li>
                            ))}
                          </ol>
                          <p className="vh-engine__answer">{motorAnswer.a}</p>
                        </>
                      )}
                    </div>
                    <AskComposer
                      value={motorDraft}
                      onChange={setMotorDraft}
                      onSubmit={askMotor}
                      placeholder="Pregunta sobre la operación"
                      busy={motorThinking}
                    />
                  </div>
                </article>
              </li>
              <li>
                <article className="vh-card">
                  <div className="vh-card__copy">
                    <h2>Agenda</h2>
                    <p>Citas, turnos y seguimiento, listos para consultar.</p>
                  </div>
                  <span className="vh-card__tag">VOS AGENDA</span>
                  <div className="vh-mock vh-mock--agenda">
                    <div className="vh-panel">
                      <header>
                        <span>{agendaThinking ? 'Pensando…' : agendaTitle}</span>
                      </header>
                      {agendaThinking ? (
                        <p className="vh-engine__wait">Leyendo la agenda.</p>
                      ) : agendaNote ? (
                        <p className="vh-engine__answer">{agendaNote}</p>
                      ) : (
                        agendaSlots.map((slot) => (
                          <div key={`${slot.time}-${slot.label}`} className="vh-slot">
                            <em>{slot.time}</em>
                            <span>{slot.label}</span>
                          </div>
                        ))
                      )}
                    </div>
                    <AskComposer
                      value={agendaDraft}
                      onChange={setAgendaDraft}
                      onSubmit={askAgenda}
                      placeholder="¿Qué hay mañana?"
                      busy={agendaThinking}
                    />
                  </div>
                </article>
              </li>
              <li className="vh-cards__wide">
                <article className="vh-card vh-card--wide">
                  <div className="vh-card__copy">
                    <h2>Operación</h2>
                    <p>Un registro vivo de lo que ocurre en la empresa, módulo por módulo.</p>
                  </div>
                  <span className="vh-card__tag">VOS LIVE</span>
                  <div className="vh-mock vh-mock--live" aria-hidden>
                    <div className="vh-panel">
                      <header>
                        <span>Consultas</span>
                        <em>
                          <i /> En vivo · empresa · producción
                        </em>
                      </header>
                      {LIVE.map((row) => (
                        <div key={row.time} className="vh-live">
                          <time>{row.time}</time>
                          <span>{row.path}</span>
                          <em>{row.module}</em>
                          <b>{row.status}</b>
                        </div>
                      ))}
                    </div>
                  </div>
                </article>
              </li>
            </ul>
          </div>
        </section>

        <section className="vh-section" id="inteligencia" aria-labelledby="vh-ai">
          <div className="vh-wrap">
            <SectionRule />
            <p className="vh-label">VOS</p>
            <div className="vh-section__head">
              <h2 id="vh-ai">Pregunta sobre la operación.</h2>
              <p>Empieza con una pregunta. Termina con la cifra.</p>
            </div>
            <div className="vh-tabs" role="tablist" aria-label="Consultas de la operación">
              {TALKS.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  id={`vh-tab-${item.id}`}
                  aria-selected={i === selectedTalk}
                  aria-controls="vh-talk-panel"
                  className={i === selectedTalk ? 'is-on' : undefined}
                  onClick={() => {
                    setTalk(i)
                    setIntelLive(null)
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div
              className="vh-window"
              role="tabpanel"
              id="vh-talk-panel"
              aria-labelledby={`vh-tab-${currentTalk.id}`}
            >
              <aside className="vh-window__side">
                <p>Consultas</p>
                {TALKS.map((item, i) => (
                  <button
                    key={item.id}
                    type="button"
                    className={i === selectedTalk ? 'is-on' : undefined}
                    onClick={() => askIntel(item.q)}
                  >
                    {item.q}
                  </button>
                ))}
              </aside>
              <div className="vh-window__main">
                <p className="vh-window__meta">{intelMeta}</p>
                <p className="vh-bubble">{intelQ}</p>
                <div className="vh-reply" aria-live="polite">
                  <p className="vh-reply__think">{intelThinking ? 'Pensando…' : 'Pensó 1s'}</p>
                  <p>{intelThinking ? 'Leyendo los módulos de la operación.' : intelA}</p>
                  <p className="vh-reply__src">{intelThinking ? 'VOS IA' : intelMeta}</p>
                </div>
                <AskComposer
                  value={intelDraft}
                  onChange={setIntelDraft}
                  onSubmit={() => askIntel(intelDraft)}
                  placeholder="Pregunta sobre la operación"
                  busy={intelThinking}
                  inputRef={intelInput}
                />
              </div>
            </div>
          </div>
        </section>

        <section className="vh-section" id="modulos" aria-labelledby="vh-modules">
          <div className="vh-wrap">
            <SectionRule />
            <p className="vh-label">Sistema</p>
            <div className="vh-section__head">
              <h2 id="vh-modules">Módulos que se activan según el negocio.</h2>
              <p>Cada empresa enciende lo que necesita. El motor lee todos por igual.</p>
            </div>
            <ul className="vh-mods">
              {MODULES.map((item) => {
                const Icon = item.icon
                return (
                  <li key={item.label}>
                    <span className="vh-mods__icon" aria-hidden>
                      <Icon size={16} strokeWidth={1.5} />
                    </span>
                    <strong>{item.label}</strong>
                    <span>{item.hint}</span>
                  </li>
                )
              })}
            </ul>
          </div>
        </section>

        <section className="vh-section" id="empresas" aria-labelledby="vh-business">
          <div className="vh-wrap">
            <SectionRule />
            <p className="vh-label">Cobertura</p>
            <div className="vh-section__head">
              <h2 id="vh-business">Hecho para distintos tipos de empresa.</h2>
              <p>La misma plataforma, con los módulos de cada operación.</p>
            </div>
            <ul className="vh-biz">
              {BUSINESSES.map((item) => (
                <li key={item.name}>
                  <em>{item.tag}</em>
                  <strong>{item.name}</strong>
                  <span>{item.hint}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="vh-close" aria-labelledby="vh-cta">
          <div className="vh-wrap">
            <div className="vh-close__card">
              <h2 id="vh-cta">¿Qué necesitas saber de tu empresa?</h2>
              <p>Entra, activa los módulos y pregunta sobre la operación.</p>
              <div className="vh-hero__cta">
                <a className="vh-btn vh-btn--solid" href={startUrl} onClick={start}>
                  Comenzar
                </a>
                <a className="vh-btn vh-btn--quiet" href={loginUrl} onClick={login}>
                  Entrar
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter tagline="Una plataforma." />
    </>
  )
}

function ThemeButton({
  night,
  onToggle,
  compact = false,
}: {
  night: boolean
  onToggle?: () => void
  compact?: boolean
}) {
  if (!onToggle) return null
  return (
    <button
      type="button"
      className={compact ? 'vh-theme vh-theme--compact' : 'vh-theme'}
      aria-label={night ? 'Cambiar a modo claro' : 'Cambiar a modo nocturno'}
      aria-pressed={night}
      onClick={onToggle}
    >
      {night ? (
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
          <circle cx="8" cy="8" r="3.1" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path
            d="M8 1.6v1.5M8 12.9v1.5M1.6 8h1.5M12.9 8h1.5M3.3 3.3l1.1 1.1M11.6 11.6l1.1 1.1M12.7 3.3l-1.1 1.1M4.4 11.6l-1.1 1.1"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
          <path
            d="M10.8 2.4A5.6 5.6 0 1 0 13.6 11 4.5 4.5 0 0 1 10.8 2.4Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </button>
  )
}
